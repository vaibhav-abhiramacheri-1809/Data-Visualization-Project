window.SECTIONS_REGISTRY = [];

async function loadSectionScripts() {
    try {
        const configResponse = await fetch('scripts/sectionsConfig.json');
        if (!configResponse.ok) {
            return Promise.reject('Failed to load configuration');
        }
        const config = await configResponse.json();

        window.SECTIONS_CONFIG = config;

        const scriptPromises = config.sections.map((section, index) => {
            return new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = `scripts/sections/${section.jsFile}`;
                script.onload = () => {
                    const moduleObject = window[section.moduleName];
                    if (moduleObject) {
                        window.SECTIONS_REGISTRY[index] = moduleObject;
                        resolve();
                    } else {
                        reject(new Error(`Module ${section.moduleName} not found`));
                    }
                };
                script.onerror = () => {
                    reject(new Error(`Failed to load ${section.jsFile}`));
                };
                document.body.appendChild(script);
            });
        });

        await Promise.all(scriptPromises);
    } catch (error) {
        throw error;
    }
}
