async function loadSections() {
    try {
        const configResponse = await fetch('scripts/sectionsConfig.json');
        if (!configResponse.ok) {
            return;
        }
        const config = await configResponse.json();

        const storyContainer = document.getElementById('story-container');

        for (const [index, section] of config.sections.entries()) {
            try {
                const response = await fetch(`sections/${section.htmlFile}`);
                if (!response.ok) {
                    continue;
                }
                const html = await response.text();

                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = html;

                const sectionEl = tempDiv.querySelector('.story-section');
                if (sectionEl) {
                    sectionEl.setAttribute('data-section', index);

                    sectionEl.setAttribute('data-section-id', section.id);

                    const vizElements = sectionEl.querySelectorAll('.viz');
                    vizElements.forEach((vizEl, vizIndex) => {
                        if (vizIndex === 0) {
                            vizEl.id = `viz-${index}`;
                        } else {
                            vizEl.id = `viz-${index}-${vizIndex}`;
                        }
                    });

                    storyContainer.appendChild(sectionEl);
                } else {
                    storyContainer.innerHTML += html;
                }

            } catch (error) {
                void error;
            }
        }
    } catch (error) {
        void error;
    }
}
