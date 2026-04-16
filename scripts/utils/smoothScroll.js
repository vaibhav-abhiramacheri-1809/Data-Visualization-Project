class SmoothScrollManager {
    constructor() {
        this.lenis = null;
    }

    init() {
        if (this.lenis) {
            return;
        }

        this.lenis = new Lenis({
            duration: 1.5,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            orientation: 'vertical',
            gestureOrientation: 'vertical',
            smoothWheel: true,
            wheelMultiplier: 0.6,
            smoothTouch: false,
            touchMultiplier: 1.5,
            touchInertiaMultiplier: 20,
            infinite: false,
            autoResize: true,
            syncTouch: false,
        });

        this.integrateWithGSAP();
    }

    integrateWithGSAP() {
        if (!window.ScrollTrigger) {
            return;
        }

        this.lenis.on('scroll', ScrollTrigger.update);

        gsap.ticker.add((time) => {
            this.lenis.raf(time * 1000);
        });

        gsap.ticker.lagSmoothing(0);
    }

    destroy() {
        if (this.lenis) {
            this.lenis.destroy();
            this.lenis = null;
        }

        gsap.ticker.lagSmoothing(250, 16);
    }

    scrollTo(target, options = {}) {
        if (!this.lenis) {
            return;
        }

        this.lenis.scrollTo(target, {
            offset: options.offset || 0,
            duration: options.duration || 1.2,
            easing: options.easing || ((t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))),
            immediate: options.immediate || false,
            ...options
        });
    }

    stop() {
        if (this.lenis) {
            this.lenis.stop();
        }
    }

    start() {
        if (this.lenis) {
            this.lenis.start();
        }
    }

    getInstance() {
        return this.lenis;
    }
}

const smoothScroll = new SmoothScrollManager();
window.smoothScroll = smoothScroll;
