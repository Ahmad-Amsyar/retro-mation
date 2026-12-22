// assets/js/project_gallery.js
document.addEventListener('DOMContentLoaded', () => {
    const galleryContainer = document.getElementById('gallery-container');
    const galleryImageUrls = [];
    let currentGalleryImageIndex = 0;

    const imageModal = document.getElementById('image-modal');
    const enlargedImage = document.getElementById('enlarged-image');
    const prevButton = document.getElementById('prev-image');
    const nextButton = document.getElementById('next-image');
    const closeModalButton = document.getElementById('close-modal');

    if (galleryContainer) {
        const galleryImages = galleryContainer.querySelectorAll('img');
        galleryImages.forEach(img => {
            galleryImageUrls.push(img.src);
        });
    }

    function openModal(imageUrl, index) {
        enlargedImage.src = imageUrl;
        currentGalleryImageIndex = index;
        imageModal.classList.add('visible');
    }

    function closeModal() {
        imageModal.classList.remove('visible');
        enlargedImage.src = '';
    }

    function showPrevImage() {
        if (galleryImageUrls.length === 0) return;
        currentGalleryImageIndex = (currentGalleryImageIndex - 1 + galleryImageUrls.length) % galleryImageUrls.length;
        enlargedImage.src = galleryImageUrls[currentGalleryImageIndex];
    }

    function showNextImage() {
        if (galleryImageUrls.length === 0) return;
        currentGalleryImageIndex = (currentGalleryImageIndex + 1) % galleryImageUrls.length;
        enlargedImage.src = galleryImageUrls[currentGalleryImageIndex];
    }

    if (galleryContainer) {
        galleryContainer.addEventListener('click', (event) => {
            if (event.target.tagName === 'IMG') {
                const clickedImage = event.target;
                const imageUrl = clickedImage.src;
                const index = galleryImageUrls.indexOf(imageUrl);
                if (index !== -1) {
                    openModal(imageUrl, index);
                }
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
        if (imageModal && imageModal.classList.contains('visible')) {
            if (event.key === 'ArrowLeft') {
                showPrevImage();
            } else if (event.key === 'ArrowRight') {
                showNextImage();
            } else if (event.key === 'Escape') {
                closeModal();
            }
        }
    });
});
