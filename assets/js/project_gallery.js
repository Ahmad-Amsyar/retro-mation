// assets/js/project_gallery.js
document.addEventListener('DOMContentLoaded', () => {
    const galleryContainer = document.getElementById('gallery-container');
    const galleryImages = [];
    let currentGalleryImageIndex = 0;
    let lastFocusedElement = null;

    const imageModal = document.getElementById('image-modal');
    const enlargedImage = document.getElementById('enlarged-image');
    const prevButton = document.getElementById('prev-image');
    const nextButton = document.getElementById('next-image');
    const closeModalButton = document.getElementById('close-modal');

    if (galleryContainer) {
        const imgs = galleryContainer.querySelectorAll('img');
        imgs.forEach(img => {
            galleryImages.push({
                src: img.src,
                alt: img.alt || 'Enlarged Project Image',
            });
        });
    }

    function updateModalImage(index) {
        if (galleryImages.length === 0 || !enlargedImage) return;
        currentGalleryImageIndex = (index + galleryImages.length) % galleryImages.length;
        const current = galleryImages[currentGalleryImageIndex];
        enlargedImage.src = current.src;
        enlargedImage.alt = current.alt;
    }

    function getModalFocusable() {
        if (!imageModal) return [];
        return Array.from(imageModal.querySelectorAll('button')).filter(
            (btn) => btn.style.display !== 'none' && !btn.disabled
        );
    }

    function openModal(index, triggerEl) {
        if (!imageModal || galleryImages.length === 0) return;
        lastFocusedElement = triggerEl || document.activeElement;
        updateModalImage(index);
        imageModal.classList.add('visible');
        imageModal.setAttribute('aria-hidden', 'false');

        if (prevButton && nextButton) {
            const showNav = galleryImages.length > 1;
            prevButton.style.display = showNav ? 'flex' : 'none';
            nextButton.style.display = showNav ? 'flex' : 'none';
        }
        if (closeModalButton) {
            closeModalButton.focus();
        }
    }

    function closeModal() {
        if (!imageModal) return;
        imageModal.classList.remove('visible');
        imageModal.setAttribute('aria-hidden', 'true');
        if (enlargedImage) enlargedImage.src = '';
        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            lastFocusedElement.focus();
        }
        lastFocusedElement = null;
    }

    function showPrevImage() {
        updateModalImage(currentGalleryImageIndex - 1);
    }

    function showNextImage() {
        updateModalImage(currentGalleryImageIndex + 1);
    }

    if (galleryContainer) {
        galleryContainer.addEventListener('click', (event) => {
            const btn = event.target.closest('.gallery-thumb-btn');
            const clickedImg = btn ? btn.querySelector('img') : (event.target.tagName === 'IMG' ? event.target : null);
            if (!clickedImg) return;

            const index = galleryImages.findIndex((item) => item.src === clickedImg.src);
            if (index !== -1) {
                openModal(index, btn || clickedImg);
            }
        });
    }

    if (closeModalButton) closeModalButton.addEventListener('click', closeModal);
    if (imageModal) {
        imageModal.addEventListener('click', (event) => {
            if (event.target === imageModal) {
                closeModal();
            }
        });
    }
    if (prevButton) prevButton.addEventListener('click', showPrevImage);
    if (nextButton) nextButton.addEventListener('click', showNextImage);

    document.addEventListener('keydown', (event) => {
        if (!imageModal || !imageModal.classList.contains('visible')) return;

        if (event.key === 'ArrowLeft' && galleryImages.length > 1) {
            event.preventDefault();
            showPrevImage();
        } else if (event.key === 'ArrowRight' && galleryImages.length > 1) {
            event.preventDefault();
            showNextImage();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            closeModal();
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
});
