// assets/js/security_form.js
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contact-form');
    const requestType = document.getElementById('request-type');
    const subjectField = document.getElementById('form-subject');
    const submitButton = document.getElementById('submit-btn');
    const statusBox = document.getElementById('form-status');

    if (!form || !submitButton || !statusBox) return;

    function syncSubject() {
        if (requestType && subjectField) {
            subjectField.value = `Retro-Mation: ${requestType.value}`;
        }
    }

    function showStatus(kind, message) {
        statusBox.className = `form-status ${kind}`;
        statusBox.textContent = message;
        statusBox.hidden = false;
    }

    if (requestType) {
        requestType.addEventListener('change', syncSubject);
        syncSubject();
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (!form.reportValidity()) {
            return;
        }

        syncSubject();
        submitButton.disabled = true;
        submitButton.textContent = 'Sending...';
        statusBox.hidden = true;

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (response.ok) {
                form.reset();
                syncSubject();
                showStatus(
                    'success',
                    "Thanks! Your message has been sent. We'll review it and follow up by email."
                );
            } else {
                let errorMessage = 'Sorry, something went wrong while sending your message. Please try again in a moment.';
                try {
                    const data = await response.json();
                    if (data && Array.isArray(data.errors) && data.errors.length > 0) {
                        const firstError = data.errors[0]?.message;
                        if (typeof firstError === 'string' && firstError.trim() !== '') {
                            errorMessage = firstError.trim();
                        }
                    }
                } catch {
                    // Keep the default friendly error message if response isn't JSON.
                }
                showStatus('error', errorMessage);
            }
        } catch {
            showStatus(
                'error',
                "We couldn't reach the form service right now. Please check your internet connection and try again."
            );
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'Send Message';
        }
    });
});
