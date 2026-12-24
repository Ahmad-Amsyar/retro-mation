// assets/js/homepage_scroller.js
document.addEventListener('DOMContentLoaded', () => {
    const highlightsContainer = document.getElementById('highlights-container');
    if (!highlightsContainer) {
        console.error('Highlights container not found!');
        return;
    }

    const cards = highlightsContainer.querySelectorAll('.project-card');
    if (cards.length === 0) {
        return;
    }

    const cardsToDuplicate = parseInt(document.body.dataset.cardsToDuplicateScroller || '5', 10);
    const originalCount = Math.max(1, cards.length - (cardsToDuplicate * 2));
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pauseBtn = document.getElementById('carousel-pause-btn');

    let rafId = null;
    let lastTimestamp = null;
    let resumeTimeout = null;
    let isCardHovered = false;
    let isFocusWithin = false;
    let isInteracting = false;
    let isManuallyPaused = prefersReducedMotion;
    let highlightedCard = null;
    const autoScrollPxPerSec = 50; // Matches previous ~1px per 20ms pace
    const resumeDelayMs = 6000;

    function syncPauseButton() {
        if (!pauseBtn) return;
        pauseBtn.setAttribute('aria-pressed', String(isManuallyPaused));
        pauseBtn.textContent = isManuallyPaused ? 'Play Auto-Scroll' : 'Pause Auto-Scroll';
    }

    function setHighlightedCard(card) {
        if (highlightedCard && highlightedCard !== card) {
            highlightedCard.classList.remove('active-highlight');
        }
        highlightedCard = card || null;
        if (highlightedCard) {
            highlightedCard.classList.add('active-highlight');
        }
    }

    function clearHighlightedCard() {
        setHighlightedCard(null);
    }

    function getCardStep() {
        if (cards.length >= 2) {
            const step = cards[1].offsetLeft - cards[0].offsetLeft;
            if (step > 0) return step;
        }
        const firstCard = cards[0];
        const style = window.getComputedStyle(firstCard);
        return firstCard.offsetWidth + (parseFloat(style.marginRight) || 0);
    }

    function normalizeLoopPosition() {
        const step = getCardStep();
        if (step <= 0 || cards.length <= cardsToDuplicate * 2) return;

        const loopSpan = originalCount * step;
        const minScroll = step;
        const maxScroll = (cardsToDuplicate + originalCount) * step;

        if (highlightsContainer.scrollLeft >= maxScroll) {
            highlightsContainer.scrollLeft -= loopSpan;
        } else if (highlightsContainer.scrollLeft < minScroll) {
            highlightsContainer.scrollLeft += loopSpan;
        }
    }

    function stopAutoScroll() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        lastTimestamp = null;
    }

    function cancelScheduledResume() {
        if (resumeTimeout !== null) {
            clearTimeout(resumeTimeout);
            resumeTimeout = null;
        }
    }

    function scheduleAutoScrollResume() {
        if (isManuallyPaused) return;
        cancelScheduledResume();
        resumeTimeout = setTimeout(() => {
            resumeTimeout = null;
            if (!isCardHovered && !isFocusWithin && !isInteracting && !isManuallyPaused) {
                clearHighlightedCard();
                startAutoScroll();
            }
        }, resumeDelayMs);
    }

    function stepAutoScroll(timestamp) {
        if (isCardHovered || isFocusWithin || isInteracting || isManuallyPaused) {
            stopAutoScroll();
            return;
        }

        if (lastTimestamp !== null) {
            const dtSec = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
            highlightsContainer.scrollLeft += autoScrollPxPerSec * dtSec;
            normalizeLoopPosition();
        }

        lastTimestamp = timestamp;
        rafId = requestAnimationFrame(stepAutoScroll);
    }

    function startAutoScroll() {
        if (isManuallyPaused || isCardHovered || isFocusWithin || isInteracting) return;
        cancelScheduledResume();
        if (rafId !== null) return;
        lastTimestamp = null;
        rafId = requestAnimationFrame(stepAutoScroll);
    }

    function manualScroll(direction) {
        stopAutoScroll();
        cancelScheduledResume();

        const step = getCardStep();
        if (step <= 0) return;

        normalizeLoopPosition();

        const currentPosition = highlightsContainer.scrollLeft / step;
        const rawTargetIndex = direction > 0
            ? Math.floor(currentPosition + 0.05) + 1
            : Math.ceil(currentPosition - 0.05) - 1;
        const targetIndex = Math.max(0, Math.min(cards.length - 1, rawTargetIndex));

        setHighlightedCard(cards[targetIndex]);

        highlightsContainer.scrollTo({
            left: targetIndex * step,
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });

        scheduleAutoScrollResume();
    }

    // Set initial position once after prepended duplicate cards
    const initialStep = getCardStep();
    if (initialStep > 0 && cards.length > cardsToDuplicate * 2) {
        highlightsContainer.scrollLeft = cardsToDuplicate * initialStep;
    }

    if (pauseBtn) {
        syncPauseButton();
        pauseBtn.addEventListener('click', () => {
            isManuallyPaused = !isManuallyPaused;
            syncPauseButton();
            if (isManuallyPaused) {
                stopAutoScroll();
                cancelScheduledResume();
            } else {
                startAutoScroll();
            }
        });
    }

    const scrollWrapper = document.querySelector('.scroll-wrapper');
    if (scrollWrapper) {
        scrollWrapper.querySelectorAll('.scroll-button[data-scroll-direction]').forEach((btn) => {
            btn.addEventListener('click', () => {
                isCardHovered = false;
                const direction = parseInt(btn.dataset.scrollDirection, 10);
                if (!Number.isNaN(direction)) {
                    manualScroll(direction);
                }
            });
        });
    }

    // Pause on keyboard focus inside carousel
    highlightsContainer.addEventListener('focusin', () => {
        isFocusWithin = true;
        stopAutoScroll();
        cancelScheduledResume();
    });

    highlightsContainer.addEventListener('focusout', (event) => {
        if (!highlightsContainer.contains(event.relatedTarget)) {
            isFocusWithin = false;
            if (!isCardHovered && !isInteracting && !isManuallyPaused) {
                scheduleAutoScrollResume();
            }
        }
    });

    // Pause on desktop mouse hover over cards only (not arrow buttons, and not synthetic mobile touch hover)
    highlightsContainer.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') {
            isCardHovered = true;
            stopAutoScroll();
            cancelScheduledResume();
        }
    });

    highlightsContainer.addEventListener('pointerleave', (event) => {
        if (event.pointerType === 'mouse') {
            isCardHovered = false;
            if (!isInteracting && !isFocusWithin) {
                scheduleAutoScrollResume();
            }
        }
    });

    // Immediately yield control on touch, pointer drag, or horizontal wheel
    highlightsContainer.addEventListener('touchstart', () => {
        isInteracting = true;
        clearHighlightedCard();
        stopAutoScroll();
        cancelScheduledResume();
    }, { passive: true });

    highlightsContainer.addEventListener('touchend', () => {
        isInteracting = false;
        scheduleAutoScrollResume();
    }, { passive: true });

    highlightsContainer.addEventListener('touchcancel', () => {
        isInteracting = false;
        scheduleAutoScrollResume();
    }, { passive: true });

    highlightsContainer.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'touch' || event.pointerType === 'pen') {
            isInteracting = true;
            clearHighlightedCard();
            stopAutoScroll();
            cancelScheduledResume();
        }
    }, { passive: true });

    highlightsContainer.addEventListener('pointerup', () => {
        if (isInteracting) {
            isInteracting = false;
            scheduleAutoScrollResume();
        }
    }, { passive: true });

    highlightsContainer.addEventListener('wheel', () => {
        clearHighlightedCard();
        stopAutoScroll();
        scheduleAutoScrollResume();
    }, { passive: true });

    if (!isManuallyPaused) {
        startAutoScroll();
    }
});