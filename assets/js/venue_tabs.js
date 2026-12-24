// assets/js/venue_tabs.js
document.addEventListener('DOMContentLoaded', () => {
    const tabButtons = Array.from(document.querySelectorAll('.venue-tab-button'));
    const contentSections = document.querySelectorAll('.venue-content-section');

    // --- Tab Functionality ---
    if (tabButtons.length > 0 && contentSections.length > 0) {
        function showContent(tabId, moveFocus = false) {
            contentSections.forEach(section => {
                const isSelected = section.id === `${tabId}-content`;
                section.classList.toggle('active', isSelected);
                section.style.display = isSelected ? 'block' : 'none';
                section.hidden = !isSelected;
            });

            tabButtons.forEach(button => {
                const isSelected = button.dataset.tab === tabId;
                button.classList.toggle('active', isSelected);
                button.setAttribute('aria-selected', String(isSelected));
                button.tabIndex = isSelected ? 0 : -1;
                if (isSelected && moveFocus) {
                    button.focus();
                }
            });
        }

        tabButtons.forEach((button, index) => {
            button.addEventListener('click', () => {
                showContent(button.dataset.tab);
            });

            button.addEventListener('keydown', (event) => {
                let nextIndex = null;
                if (event.key === 'ArrowRight') {
                    nextIndex = (index + 1) % tabButtons.length;
                } else if (event.key === 'ArrowLeft') {
                    nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
                } else if (event.key === 'Home') {
                    nextIndex = 0;
                } else if (event.key === 'End') {
                    nextIndex = tabButtons.length - 1;
                }
                if (nextIndex !== null) {
                    event.preventDefault();
                    showContent(tabButtons[nextIndex].dataset.tab, true);
                }
            });
        });

        const params = new URLSearchParams(window.location.search);
        const wantsFloorMap = window.location.hash === '#floor-map' || params.has('booth') || params.has('to') || params.has('from');
        const initialTab = wantsFloorMap
            ? document.querySelector('.venue-tab-button[data-tab="floor-map"]')
            : (document.querySelector('.venue-tab-button.active') || tabButtons[0]);
        if (initialTab) {
            showContent(initialTab.dataset.tab);
        }
    }

    // --- Floor Map Image Modal Functionality ---
    const floorMapImageElements = document.querySelectorAll('#floor-map-content .floor-map-image');
    const pageModal = document.getElementById('page-image-modal');
    const enlargedPageImage = document.getElementById('enlarged-page-image');
    const closePageModalButton = document.getElementById('close-page-image-modal');
    const prevPageImageButton = document.getElementById('prev-page-image');
    const nextPageImageButton = document.getElementById('next-page-image');

    const floorMapImages = [];
    const seenSources = new Set();
    let currentFloorMapImageIndex = 0;
    let lastFocusedElement = null;

    floorMapImageElements.forEach(imgElement => {
        const src = imgElement.dataset.src || imgElement.src;
        if (src && !seenSources.has(src)) {
            seenSources.add(src);
            floorMapImages.push({
                src,
                alt: imgElement.alt || 'Floor map poster',
            });
        }
    });

    if (pageModal && enlargedPageImage && closePageModalButton && prevPageImageButton && nextPageImageButton) {
        function updateModalImage(index) {
            if (floorMapImages.length === 0) return;
            currentFloorMapImageIndex = (index + floorMapImages.length) % floorMapImages.length;
            const current = floorMapImages[currentFloorMapImageIndex];
            enlargedPageImage.src = current.src;
            enlargedPageImage.alt = `${current.alt} (${currentFloorMapImageIndex + 1} of ${floorMapImages.length})`;
        }

        function getModalFocusable() {
            return Array.from(pageModal.querySelectorAll('button')).filter(
                (btn) => btn.style.display !== 'none' && !btn.disabled
            );
        }

        function openPageModal(index, triggerEl) {
            if (floorMapImages.length === 0) return;
            lastFocusedElement = triggerEl || document.activeElement;
            updateModalImage(index);
            pageModal.classList.add('visible');
            pageModal.setAttribute('aria-hidden', 'false');

            if (floorMapImages.length > 1) {
                prevPageImageButton.style.display = 'flex';
                nextPageImageButton.style.display = 'flex';
            } else {
                prevPageImageButton.style.display = 'none';
                nextPageImageButton.style.display = 'none';
            }
            closePageModalButton.focus();
        }

        function closePageModal() {
            pageModal.classList.remove('visible');
            pageModal.setAttribute('aria-hidden', 'true');
            enlargedPageImage.src = '';
            if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
                lastFocusedElement.focus();
            }
            lastFocusedElement = null;
        }

        function showPrevPageImage() {
            updateModalImage(currentFloorMapImageIndex - 1);
        }

        function showNextPageImage() {
            updateModalImage(currentFloorMapImageIndex + 1);
        }

        const openPostersBtn = document.getElementById('fm-open-posters-btn');
        if (openPostersBtn && floorMapImages.length > 0) {
            openPostersBtn.addEventListener('click', () => {
                openPageModal(0, openPostersBtn);
            });
        }

        document.querySelectorAll('#floor-map-content .floor-map-image-wrapper').forEach(wrapper => {
            wrapper.addEventListener('click', () => {
                const imgElement = wrapper.querySelector('.floor-map-image');
                const clickedSrc = imgElement ? (imgElement.dataset.src || imgElement.src) : '';
                const index = floorMapImages.findIndex((item) => item.src === clickedSrc);
                if (index !== -1) {
                    openPageModal(index, wrapper);
                }
            });
        });

        closePageModalButton.addEventListener('click', closePageModal);
        prevPageImageButton.addEventListener('click', showPrevPageImage);
        nextPageImageButton.addEventListener('click', showNextPageImage);

        pageModal.addEventListener('click', (event) => {
            if (event.target === pageModal) {
                closePageModal();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (!pageModal.classList.contains('visible')) return;

            if (event.key === 'Escape') {
                event.preventDefault();
                closePageModal();
            } else if (event.key === 'ArrowLeft' && floorMapImages.length > 1) {
                event.preventDefault();
                showPrevPageImage();
            } else if (event.key === 'ArrowRight' && floorMapImages.length > 1) {
                event.preventDefault();
                showNextPageImage();
            } else if (event.key === 'Tab') {
                const focusables = getModalFocusable();
                if (focusables.length === 0) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }
});