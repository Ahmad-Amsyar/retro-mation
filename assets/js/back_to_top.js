// assets/js/back_to_top.js
document.addEventListener('DOMContentLoaded', () => {
    const backToTopButton = document.getElementById('back-to-top');
    if (!backToTopButton) return;

    function updateVisibility() {
        const scrolled = window.scrollY || document.documentElement.scrollTop || 0;
        backToTopButton.classList.toggle('visible', scrolled > 200);
    }

    window.addEventListener('scroll', updateVisibility, { passive: true });
    updateVisibility();

    backToTopButton.addEventListener('click', () => {
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
    });
});