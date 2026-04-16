class ScrollytellingEngine {
    constructor(sections, globe, dataLoader) {
        this.sections = Array.from(sections);
        this.globe = globe;
        this.dataLoader = dataLoader;
        this.observer = null;
        this.currentSection = -1;
        this.pendingSection = null;
        this.isTransitioning = false;
        this.visualizers = new Map();
        this.sectionsConfig = null;

        this.sectionRenderState = new Map();
        this.renderPromises = new Map();
    }

    async loadConfig() {
        try {
            const response = await fetch('scripts/sectionsConfig.json');
            const config = await response.json();
            this.sectionsConfig = config.sections;
        } catch {
            this.sectionsConfig = this.sections.map((section, index) => ({
                id: `section-${index}`,
                name: `Section ${index}`,
                highlightCountry: null,
                managesOwnHighlights: false,
                loadingMessage: 'Loading...',
                themeColor: '#888'
            }));
        }
    }

    setupObservers() {
        this.observer = new IntersectionObserver(
            (entries) => this.handleIntersection(entries),
            {
                rootMargin: '-45% 0px -45% 0px',
                threshold: 0
            }
        );

        this.sections.forEach(section => {
            this.observer.observe(section);
        });
    }

    handleIntersection(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const sectionIndex = parseInt(entry.target.dataset.section);
                if (sectionIndex !== this.currentSection) {
                    this.pendingSection = sectionIndex;
                    if (!this.isTransitioning) {
                        this.transitionToSection(sectionIndex);
                    }
                }
            }
        });
    }

    async transitionToSection(index) {
        if (this.isTransitioning) {
            return;
        }

        this.isTransitioning = true;
        this.globe.stopIdleRotation();
        try {
            const sectionConfig = this.sectionsConfig[index];
            const location = sectionConfig.globePosition || {};

            this.sections.forEach((_, idx) => {
                const vizContainer = document.getElementById(`viz-${idx}`);
                if (vizContainer && idx !== index) {
                    const sectionModule = window.SECTIONS_REGISTRY?.[idx];
                    const visualizer = this.visualizers.get(idx);
                    if (sectionModule && typeof sectionModule.cleanup === 'function') {
                        sectionModule.cleanup();
                    }
                    if (visualizer && typeof visualizer.cleanup === 'function') {
                        visualizer.cleanup();
                        this.visualizers.delete(idx);
                    }
                    this.sectionRenderState.delete(idx);
                    vizContainer.classList.remove('active');
                    vizContainer.style.display = 'none';
                    vizContainer.style.visibility = 'hidden';
                    vizContainer.style.opacity = '0';
                }
            });

            if (location.lat !== undefined && location.lon !== undefined) {
                this.globe.animateGlobeTo({
                    lat: location.lat,
                    lon: location.lon,
                    scale: location.scale || CONFIG.globeRadius
                }).catch(() => {});
            }

            this.globe.clearSvgOverlay();

            if (!sectionConfig.managesOwnHighlights) {
                this.globe.clearHighlights();

                if (sectionConfig.highlightCountry) {
                    this.globe.addHighlight(sectionConfig.highlightCountry, {
                        stroke: '#fff',
                        fill: 'rgba(255,255,255,0.15)',
                        lineWidth: 3
                    });

                    if (location.lat === undefined || location.lon === undefined) {
                        this.globe.focusCountry(sectionConfig.highlightCountry, {
                            scale: 500,
                            duration: 1500
                        }).catch(() => {});
                    }

                    this.globe.stopIdleRotation();
                } else if (location.lat === undefined && location.lon === undefined) {
                    const MIN_SCALE = 0.5;
                    const MAX_SCALE = 1.5;
                    const MIN_LAT = -60;
                    const MAX_LAT = 60;
                    const MIN_LON = -180;
                    const MAX_LON = 180;
                    const randomInRange = (min, max) => Math.random() * (max - min) + min;

                    this.globe.animateGlobeTo({
                        lat: randomInRange(MIN_LAT, MAX_LAT),
                        lon: randomInRange(MIN_LON, MAX_LON),
                        scale: CONFIG.globeRadius * randomInRange(MIN_SCALE, MAX_SCALE)
                    }, 1500).catch(() => {});
                }
            }

            await this.ensureVisualizationRendered(index);

            const vizContainer = document.getElementById(`viz-${index}`);
            if (vizContainer) {
                vizContainer.style.display = 'block';
                vizContainer.style.visibility = 'visible';
                vizContainer.style.opacity = '1';
                vizContainer.classList.add('active');

                await this.verifyVisualizationVisible(vizContainer, index, 3);
            } else {
                this.sectionRenderState.set(index, 'error');
            }

            this.currentSection = index;

        } catch (error) {
            void error;
        } finally {
            this.isTransitioning = false;

            if (this.pendingSection !== null && this.pendingSection !== this.currentSection) {
                const nextSection = this.pendingSection;
                this.pendingSection = null;
                this.transitionToSection(nextSection);
            } else {
                if (!CONFIG.reducedMotion && !this.globe.shouldStopRotation()) {
                    const sectionConfig = this.sectionsConfig[this.currentSection];
                    if (!sectionConfig?.highlightCountry && !sectionConfig?.managesOwnHighlights) {
                        this.globe.startIdleRotation();
                    }
                }
            }
        }
    }

    async ensureVisualizationRendered(index) {
        const vizContainer = document.getElementById(`viz-${index}`);
        if (!vizContainer) {
            return;
        }

        const currentState = this.sectionRenderState.get(index);
        const sectionConfig = this.sectionsConfig[index];
        const hasContent = vizContainer.children.length > 0;

        if (currentState === 'loaded' && !hasContent) {
            this.sectionRenderState.delete(index);
        }

        if (this.sectionRenderState.get(index) === 'loaded' && hasContent) {
            return;
        }

        if (currentState === 'loading' && this.renderPromises.has(index)) {
            try {
                await this.renderPromises.get(index);
                return;
            } catch {
            }
        }

        this.sectionRenderState.set(index, 'loading');

        const renderPromise = this.performRender(index, vizContainer, sectionConfig);
        this.renderPromises.set(index, renderPromise);

        try {
            await renderPromise;
        } finally {
            this.renderPromises.delete(index);
        }
    }

    async performRender(index, vizContainer, sectionConfig) {
        d3.select(vizContainer).selectAll('*').interrupt();

        vizContainer.style.display = 'block';
        vizContainer.style.visibility = 'visible';
        vizContainer.style.opacity = '1';
        vizContainer.style.minHeight = '400px';
        vizContainer.classList.add('active');

        vizContainer.offsetHeight;

        if (window.VizLoader) {
            VizLoader.showLoading(
                vizContainer,
                sectionConfig.loadingMessage || 'Loading...',
                sectionConfig.themeColor || '#888'
            );
        }

        await new Promise(resolve => setTimeout(resolve, 100));

        try {
            const sectionModule = window.SECTIONS_REGISTRY[index];

            if (!sectionModule) {
                throw new Error(`Section module not found in registry for index ${index}`);
            }

            if (!sectionModule.render || typeof sectionModule.render !== 'function') {
                throw new Error(`Section module for index ${index} does not have a render function`);
            }

            const visualizer = await sectionModule.render(vizContainer, this.globe, this.dataLoader);

            if (visualizer) {
                this.visualizers.set(index, visualizer);
            }

            await new Promise(resolve => setTimeout(resolve, 200));

            vizContainer.style.display = 'block';
            vizContainer.style.visibility = 'visible';
            vizContainer.style.opacity = '1';
            vizContainer.style.minHeight = '';
            vizContainer.classList.add('active');

            vizContainer.offsetHeight;

            this.sectionRenderState.set(index, 'loaded');

        } catch (error) {
            this.sectionRenderState.set(index, 'error');

            vizContainer.innerHTML = '';
            const errorElement = document.createElement('div');
            errorElement.style.cssText = `
                padding: 2rem;
                color: #ff6b6b;
                text-align: center;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                height: 100%;
                gap: 0.5rem;
            `;
            errorElement.innerHTML = `
                <div style="font-size: 2rem;">⚠️</div>
                <div style="font-weight: bold;">Failed to load visualization</div>
                <div style="font-size: 0.85rem; opacity: 0.8;">${error.message}</div>
                <button onclick="location.reload()" style="margin-top: 1rem; padding: 0.5rem 1rem; background: #ff6b6b; color: white; border: none; border-radius: 4px; cursor: pointer;">Reload Page</button>
            `;
            vizContainer.appendChild(errorElement);

            throw error;
        }
    }

    async verifyVisualizationVisible(container, index, maxRetries = 5) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            await new Promise(resolve => setTimeout(resolve, 150 * attempt));

            container.style.display = 'block';
            container.style.visibility = 'visible';
            container.style.opacity = '1';
            container.classList.add('active');

            container.offsetHeight;
            container.offsetWidth;

            await new Promise(resolve => setTimeout(resolve, 50));

            const computed = window.getComputedStyle(container);
            const rect = container.getBoundingClientRect();

            const hasContent = container.children.length > 0;

            const isVisible =
                computed.display !== 'none' &&
                computed.visibility !== 'hidden' &&
                parseFloat(computed.opacity) > 0 &&
                rect.width > 0 &&
                rect.height > 0 &&
                hasContent;

            if (isVisible) {
                return true;
            }
        }

        return false;
    }
    getCurrentSection() {
        return this.currentSection;
    }

    getSectionConfig(index) {
        return this.sectionsConfig[index] || null;
    }
}
