// assets/js/security_form.js
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contact-form');
    const requestType = document.getElementById('request-type');
    const subjectField = document.getElementById('form-subject');
    const submitButton = document.getElementById('submit-btn');
    const statusBox = document.getElementById('form-status');

    // Searchable page/student combobox elements
    const combobox = document.getElementById('page-combobox');
    const searchInput = document.getElementById('page-search-input');
    const clearBtn = document.getElementById('page-clear-btn');
    const toggleBtn = document.getElementById('page-toggle-btn');
    const listbox = document.getElementById('page-options-listbox');
    const pageUrlValue = document.getElementById('page-url-value');
    const pageNameValue = document.getElementById('page-name-value');
    const customUrlGroup = document.getElementById('custom-url-group');
    const customUrlInput = document.getElementById('custom-page-url');
    const optionsDataEl = document.getElementById('page-options-data');

    if (!form || !submitButton || !statusBox) return;

    let allOptions = [];
    if (optionsDataEl) {
        try {
            const parsed = JSON.parse(optionsDataEl.textContent);
            if (Array.isArray(parsed)) {
                allOptions = parsed.filter(
                    (item) => item && typeof item.label === 'string' && typeof item.url === 'string'
                );
            }
        } catch (error) {
            console.error('Failed to parse page-options-data JSON:', error);
        }
    }

    let selectedOption = null;
    let visibleOptions = [];
    let activeIndex = -1;
    let isOpen = false;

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

    function updateCustomUrlVisibility(show) {
        if (!customUrlGroup || !customUrlInput) return;
        customUrlGroup.hidden = !show;
        customUrlInput.required = show;
        if (!show) {
            customUrlInput.value = '';
        }
    }

    function syncPageFieldValues() {
        if (!pageUrlValue || !pageNameValue) return;
        if (!selectedOption) {
            pageUrlValue.value = '';
            pageNameValue.value = '';
            return;
        }
        if (selectedOption.url === '__other__') {
            pageNameValue.value = 'Other';
            pageUrlValue.value = customUrlInput ? customUrlInput.value.trim() : '';
        } else {
            pageNameValue.value = selectedOption.label;
            pageUrlValue.value = selectedOption.url;
        }
    }

    function setActiveOption(index) {
        if (!listbox || !searchInput) return;
        const optionNodes = listbox.querySelectorAll('li[role="option"]');
        optionNodes.forEach((node) => node.classList.remove('active'));

        if (index < 0 || index >= optionNodes.length) {
            activeIndex = -1;
            searchInput.removeAttribute('aria-activedescendant');
            return;
        }

        activeIndex = index;
        const activeNode = optionNodes[index];
        activeNode.classList.add('active');
        searchInput.setAttribute('aria-activedescendant', activeNode.id);
        activeNode.scrollIntoView({ block: 'nearest' });
    }

    function renderOptions(query) {
        if (!listbox) return;
        const q = (query || '').trim().toLowerCase();

        visibleOptions = allOptions.filter((opt) => {
            if (opt.url === '__other__') return true; // Always keep "Other" available
            if (!q) return true;
            return (
                opt.label.toLowerCase().includes(q) ||
                opt.url.toLowerCase().includes(q) ||
                (opt.group && opt.group.toLowerCase().includes(q))
            );
        });

        const fragment = document.createDocumentFragment();
        const nonOtherMatches = visibleOptions.filter((opt) => opt.url !== '__other__');

        if (q && nonOtherMatches.length === 0) {
            const emptyLi = document.createElement('li');
            emptyLi.className = 'retro-combobox-empty';
            emptyLi.textContent = 'No matching page or student found — choose "Other" below to enter a URL.';
            fragment.append(emptyLi);
        }

        let currentGroup = null;
        visibleOptions.forEach((opt, idx) => {
            if (opt.group && opt.group !== currentGroup) {
                currentGroup = opt.group;
                const groupLi = document.createElement('li');
                groupLi.className = 'retro-combobox-group';
                groupLi.setAttribute('role', 'presentation');
                groupLi.textContent = currentGroup;
                fragment.append(groupLi);
            }

            const li = document.createElement('li');
            li.id = `page-option-${idx}`;
            li.className = 'retro-combobox-option';
            li.setAttribute('role', 'option');
            const isSelected = selectedOption && selectedOption.url === opt.url && selectedOption.label === opt.label;
            li.setAttribute('aria-selected', isSelected ? 'true' : 'false');
            if (isSelected) {
                li.classList.add('selected');
            }
            li.textContent = opt.label;

            li.addEventListener('mousedown', (event) => {
                // Prevent input blur before click registers
                event.preventDefault();
            });
            li.addEventListener('click', () => {
                selectOption(opt);
            });

            fragment.append(li);
        });

        listbox.replaceChildren(fragment);
        setActiveOption(visibleOptions.length > 0 ? 0 : -1);
    }

    function openDropdown(filterQuery) {
        if (!listbox || !searchInput || !toggleBtn) return;
        renderOptions(filterQuery);
        listbox.hidden = false;
        isOpen = true;
        searchInput.setAttribute('aria-expanded', 'true');
        toggleBtn.setAttribute('aria-expanded', 'true');
    }

    function closeDropdown(restoreSelectedLabel = true) {
        if (!listbox || !searchInput || !toggleBtn) return;
        listbox.hidden = true;
        isOpen = false;
        activeIndex = -1;
        searchInput.setAttribute('aria-expanded', 'false');
        searchInput.removeAttribute('aria-activedescendant');
        toggleBtn.setAttribute('aria-expanded', 'false');

        if (restoreSelectedLabel) {
            searchInput.value = selectedOption ? selectedOption.label : '';
        }
    }

    function selectOption(opt) {
        selectedOption = opt;
        if (searchInput) {
            searchInput.value = opt.label;
        }
        if (clearBtn) {
            clearBtn.hidden = false;
        }
        const isOther = opt.url === '__other__';
        updateCustomUrlVisibility(isOther);
        syncPageFieldValues();
        closeDropdown(false);
        if (isOther && customUrlInput) {
            customUrlInput.focus();
        }
    }

    function clearSelection() {
        selectedOption = null;
        if (searchInput) {
            searchInput.value = '';
        }
        if (clearBtn) {
            clearBtn.hidden = true;
        }
        updateCustomUrlVisibility(false);
        syncPageFieldValues();
    }

    if (combobox && searchInput && listbox && toggleBtn) {
        searchInput.addEventListener('focus', () => {
            const query = selectedOption && searchInput.value === selectedOption.label ? '' : searchInput.value;
            openDropdown(query);
        });

        searchInput.addEventListener('input', () => {
            const val = searchInput.value;
            if (val.trim() === '') {
                clearSelection();
            } else if (selectedOption && val !== selectedOption.label) {
                selectedOption = null;
                updateCustomUrlVisibility(false);
                syncPageFieldValues();
                if (clearBtn) clearBtn.hidden = false;
            }
            openDropdown(val);
        });

        searchInput.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                if (!isOpen) {
                    const query = selectedOption && searchInput.value === selectedOption.label ? '' : searchInput.value;
                    openDropdown(query);
                } else if (visibleOptions.length > 0) {
                    setActiveOption((activeIndex + 1) % visibleOptions.length);
                }
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                if (isOpen && visibleOptions.length > 0) {
                    setActiveOption((activeIndex - 1 + visibleOptions.length) % visibleOptions.length);
                }
            } else if (event.key === 'Enter' && isOpen) {
                event.preventDefault();
                if (activeIndex >= 0 && activeIndex < visibleOptions.length) {
                    selectOption(visibleOptions[activeIndex]);
                }
            } else if (event.key === 'Escape' && isOpen) {
                event.preventDefault();
                closeDropdown(true);
            }
        });

        toggleBtn.addEventListener('click', () => {
            if (isOpen) {
                closeDropdown(true);
            } else {
                searchInput.focus();
                openDropdown('');
            }
        });

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                clearSelection();
                searchInput.focus();
                openDropdown('');
            });
        }

        document.addEventListener('click', (event) => {
            if (isOpen && !combobox.contains(event.target)) {
                closeDropdown(true);
            }
        });
    }

    if (customUrlInput) {
        customUrlInput.addEventListener('input', syncPageFieldValues);
    }

    if (requestType) {
        requestType.addEventListener('change', syncSubject);
        syncSubject();
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        closeDropdown(true);
        syncPageFieldValues();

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
                clearSelection();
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
