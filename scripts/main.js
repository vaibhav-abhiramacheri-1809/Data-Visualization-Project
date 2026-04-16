async function init() {
    try {
        if (window.smoothScroll && !CONFIG.reducedMotion) {
            smoothScroll.init();
        }

        const particlesBackground = new ParticlesBackground({
            quantity: 600,
            staticity: 30,
            ease: 50,
            size: 0.4,
            color: "#ffffff",
            vx: 0,
            vy: 0
        });
        particlesBackground.init('globe-container');

        await loadSectionScripts();

        await loadSections();

        dataLoader = new DataLoader();

        const worldData = await dataLoader.loadWorldData(CONFIG.mapUrl);

        const canvas = document.getElementById('globe-canvas');
        const overlay = document.getElementById('globe-overlay');
        globeComponent = new GlobeComponent(canvas, overlay, CONFIG);
        await globeComponent.initGlobe(worldData);

        window.globeComponent = globeComponent;

        globeComponent.enableDragInteraction();

        const sections = document.querySelectorAll('.story-section');
        scrollytellingEngine = new ScrollytellingEngine(sections, globeComponent, dataLoader);

        await scrollytellingEngine.loadConfig();

        scrollytellingEngine.setupObservers();

        if (!CONFIG.reducedMotion) {
            globeComponent.startIdleRotation();
        }

        initScrollToTopButton();

        if (window.gsapAnimations && !CONFIG.reducedMotion) {
            gsapAnimations.initializeAllAnimations();
        }

        document.body.classList.add('content-loaded');

    } catch (error) {
        showError('Failed to initialize the application. Please refresh the page.');
    }
}

function initScrollToTopButton() {
    const scrollToTopBtn = document.getElementById('scroll-to-top');
    if (!scrollToTopBtn) return;

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY || window.pageYOffset;

        if (scrollY > 300) {
            scrollToTopBtn.classList.add('visible');
        } else {
            scrollToTopBtn.classList.remove('visible');
        }
    });

    scrollToTopBtn.addEventListener('click', () => {
        if (window.smoothScroll && smoothScroll.getInstance()) {
            smoothScroll.scrollTo(0, { duration: 1.5 });
        } else {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    });
}

document.addEventListener('DOMContentLoaded', init);

window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    CONFIG.reducedMotion = e.matches;
    if (globeComponent) {
        if (CONFIG.reducedMotion) {
            globeComponent.stopIdleRotation();
        } else if (!isTransitioning) {
            if (!globeComponent.shouldStopRotation()) {
                globeComponent.startIdleRotation();
            }
        }
    }
});

let resizeTimer;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        if (window.ScrollTrigger) {
            ScrollTrigger.refresh();
        }
    }, 250);
});
