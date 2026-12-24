document.addEventListener('DOMContentLoaded', () => {
    const dayButtons = Array.from(document.querySelectorAll('.day-button'));
    const scheduleContainers = document.querySelectorAll('.schedule-table-container');

    function showSchedule(day, moveFocus = false) {
        scheduleContainers.forEach(container => {
            const isSelected = container.id === `${day}-schedule`;
            container.classList.toggle('active', isSelected);
            container.hidden = !isSelected;
        });

        dayButtons.forEach(button => {
            const isSelected = button.dataset.day === day;
            button.classList.toggle('active', isSelected);
            button.setAttribute('aria-selected', String(isSelected));
            button.tabIndex = isSelected ? 0 : -1;
            if (isSelected && moveFocus) {
                button.focus();
            }
        });
    }

    dayButtons.forEach((button, index) => {
        button.addEventListener('click', () => {
            showSchedule(button.dataset.day);
        });

        button.addEventListener('keydown', (event) => {
            let nextIndex = null;
            if (event.key === 'ArrowRight') {
                nextIndex = (index + 1) % dayButtons.length;
            } else if (event.key === 'ArrowLeft') {
                nextIndex = (index - 1 + dayButtons.length) % dayButtons.length;
            } else if (event.key === 'Home') {
                nextIndex = 0;
            } else if (event.key === 'End') {
                nextIndex = dayButtons.length - 1;
            }
            if (nextIndex !== null) {
                event.preventDefault();
                showSchedule(dayButtons[nextIndex].dataset.day, true);
            }
        });
    });

    // Initially show the first day's schedule if buttons exist
    if (dayButtons.length > 0) {
        showSchedule(dayButtons[0].dataset.day);
    }
});