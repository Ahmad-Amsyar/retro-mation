// assets/js/bigshowcase_search.js

// Helper function to convert a string to Title Case, handling leading symbols
function toTitleCase(str) {
    if (!str) return '';
    return str.toLowerCase().split(' ').map(function(word) {
        if (word.length === 0) return '';
        
        let firstCharIndex = 0;
        // Find the first alphabetic character
        for (let i = 0; i < word.length; i++) {
            if (word[i].match(/[a-z]/i)) { // Check if it's a letter (case-insensitive)
                firstCharIndex = i;
                break;
            }
             // If no letter found, it means the word is all symbols, return as is (after toLowerCase)
            if (i === word.length -1) return word;
        }
        
        const prefix = word.substring(0, firstCharIndex);
        const charToCap = word.charAt(firstCharIndex);
        const restOfWord = word.substring(firstCharIndex + 1);
        
        return prefix + charToCap.toUpperCase() + restOfWord;
    }).join(' ');
}

function isSafeUrl(url) {
    if (typeof url !== 'string' || url.trim() === '') return false;
    try {
        const parsed = new URL(url, window.location.origin);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const dataEl = document.getElementById('projects-data');
    if (!dataEl) {
        console.error("projects-data element not found. Make sure it's included in bigshowcase.html");
        return;
    }

    let projects;
    try {
        projects = JSON.parse(dataEl.textContent);
    } catch (error) {
        console.error('Failed to parse projects-data JSON:', error);
        return;
    }

    if (!Array.isArray(projects)) {
        console.error('projects-data JSON must be an array.');
        return;
    }

    const projectListContainer = document.getElementById('project-list');
    const searchInput = document.getElementById('search-input');
    const searchStatus = document.getElementById('search-status');

    function displayProjects(query = '') {
        if (!projectListContainer) return;

        const lowerCaseQuery = query.toLowerCase();

        const filteredProjects = projects.filter(project => {
            return (project.title?.toLowerCase() || '').includes(lowerCaseQuery) ||
                   (project.student?.toLowerCase() || '').includes(lowerCaseQuery) ||
                   (project.category?.toLowerCase() || '').includes(lowerCaseQuery) ||
                   (project.description?.toLowerCase() || '').includes(lowerCaseQuery);
        });

        if (searchStatus) {
            const count = filteredProjects.length;
            if (query.trim() === '') {
                searchStatus.textContent = `Showing all ${count} projects.`;
            } else {
                searchStatus.textContent = `${count} project${count === 1 ? '' : 's'} matching "${query.trim()}".`;
            }
        }

        if (filteredProjects.length === 0) {
            const emptyMsg = document.createElement('p');
            emptyMsg.className = 'col-span-full';
            emptyMsg.style.textAlign = 'center';
            emptyMsg.style.fontSize = '1.5rem';
            emptyMsg.style.color = 'var(--retro-text)';
            emptyMsg.textContent = 'No projects found matching your search.';
            projectListContainer.replaceChildren(emptyMsg);
            return;
        }

        const fragment = document.createDocumentFragment();

        filteredProjects.forEach(project => {
            let borderColorVar = '--retro-neon-cyan'; // Default
            if (project.category === 'animation') borderColorVar = '--retro-accent';
            else if (project.category === 'film') borderColorVar = '--retro-neon-cyan';
            else if (project.category === 'game') borderColorVar = '--retro-neon-yellow';

            const titleCasedStudentName = toTitleCase(project.student);
            const titleCasedProjectTitle = toTitleCase(project.title);
            const rawDescription = project.description || '';
            const truncatedDescription = rawDescription.substring(0, 100) + (rawDescription.length > 100 ? '...' : '');

            const card = document.createElement('div');
            card.className = 'project-card text-center rounded-lg';
            card.style.borderColor = `var(${borderColorVar})`;

            const img = document.createElement('img');
            if (isSafeUrl(project.imageUrl)) {
                img.src = project.imageUrl;
            }
            img.alt = `${titleCasedProjectTitle} Preview`;
            img.className = 'object-cover mb-4';
            img.style.borderBottomColor = `var(${borderColorVar})`;
            img.style.height = '200px';
            img.style.width = '100%';

            const cardContent = document.createElement('div');
            cardContent.className = 'card-content';

            const textWrapper = document.createElement('div');

            const heading = document.createElement('h3');
            heading.className = 'mb-0.5';
            heading.textContent = `${titleCasedStudentName} - ${titleCasedProjectTitle}`;

            const description = document.createElement('p');
            description.className = 'text-sm mb-4 project-card-description-gallery';
            description.textContent = truncatedDescription;

            textWrapper.append(heading, description);

            const link = document.createElement('a');
            link.href = isSafeUrl(project.pageUrl) ? project.pageUrl : '#';
            link.className = 'view-project-button';
            link.textContent = 'View';
            link.setAttribute('aria-label', `View ${titleCasedProjectTitle} by ${titleCasedStudentName}`);

            cardContent.append(textWrapper, link);
            card.append(img, cardContent);
            fragment.append(card);
        });

        projectListContainer.replaceChildren(fragment);
    }

    if (searchInput) {
        searchInput.addEventListener('input', (event) => {
            const query = event.target.value;
            displayProjects(query);
        });
    }

    displayProjects();
});