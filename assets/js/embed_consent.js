// assets/js/embed_consent.js
// Handles click-to-load third-party embeds (YouTube Privacy-Enhanced & Google Maps)
// and disables Vimeo hero autoplay when prefers-reduced-motion is enabled.

document.addEventListener('DOMContentLoaded', () => {
    const ALLOWED_PREFIXES = [
        'https://www.youtube-nocookie.com/embed/',
        'https://www.google.com/maps/embed',
    ];

    function isAllowedEmbedUrl(url) {
        if (typeof url !== 'string') return false;
        const trimmed = url.trim();
        return ALLOWED_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
    }

    // Respect prefers-reduced-motion on the homepage Vimeo hero iframe
    const vimeoIframe = document.getElementById('homepage-vimeo-player');
    if (vimeoIframe && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const currentSrc = vimeoIframe.getAttribute('src') || '';
        if (currentSrc.includes('autoplay=1')) {
            vimeoIframe.setAttribute('src', currentSrc.replace('autoplay=1', 'autoplay=0'));
        }
    }

    // Click-to-load facades for YouTube and Google Maps
    document.querySelectorAll('.embed-facade[data-embed-src]').forEach((facade) => {
        const loadButton = facade.querySelector('.embed-load-btn');
        if (!loadButton) return;

        loadButton.addEventListener('click', () => {
            const rawSrc = (facade.dataset.embedSrc || '').trim();
            if (!isAllowedEmbedUrl(rawSrc)) return;

            const embedType = facade.dataset.embedType || '';
            let finalSrc = rawSrc;
            if (embedType === 'youtube') {
                const separator = finalSrc.includes('?') ? '&' : '?';
                finalSrc = `${finalSrc}${separator}autoplay=1`;
            }

            const iframe = document.createElement('iframe');
            iframe.src = finalSrc;
            iframe.title = facade.dataset.embedTitle || 'Embedded content';
            iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
            iframe.setAttribute('allowfullscreen', '');

            if (embedType === 'youtube') {
                iframe.width = '560';
                iframe.height = '315';
                iframe.setAttribute('frameborder', '0');
                iframe.setAttribute('allow', 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture');
            } else if (embedType === 'maps') {
                iframe.width = '600';
                iframe.height = '450';
                iframe.style.border = '0';
                iframe.loading = 'lazy';
            }

            const container = facade.parentElement;
            if (container) {
                container.replaceChildren(iframe);
                iframe.focus();
            }
        });
    });
});
