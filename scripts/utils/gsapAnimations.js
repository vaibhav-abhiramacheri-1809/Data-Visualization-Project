gsap.registerPlugin(ScrollTrigger);

class GSAPAnimationManager {
    constructor() {
        this.animations = [];
        this.initialized = false;
    }

    init() {
        if (this.initialized) {
            return;
        }

        ScrollTrigger.defaults({
            toggleActions: "play none none reverse",
            markers: false,
            start: "top 80%",
            end: "bottom 20%",
        });

        ScrollTrigger.config({
            autoRefreshEvents: "visibilitychange,DOMContentLoaded,load"
        });

        this.initialized = true;
    }

    animateSections() {
        const sections = gsap.utils.toArray('.story-section');

        sections.forEach((section) => {
            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: section,
                    start: "top 85%",
                    end: "top 50%",
                    toggleActions: "play none none reverse",
                }
            });

            tl.from(section, {
                opacity: 0,
                y: 50,
                duration: 0.8,
                ease: "power2.out"
            });
        });
    }

    animateContent() {
        gsap.utils.toArray('.story-section h2').forEach(heading => {
            gsap.from(heading, {
                scrollTrigger: {
                    trigger: heading,
                    start: "top 90%",
                    toggleActions: "play none none reverse",
                },
                opacity: 0,
                y: 30,
                duration: 0.6,
                ease: "power2.out"
            });
        });

        gsap.utils.toArray('.story-section p').forEach((p) => {
            gsap.from(p, {
                scrollTrigger: {
                    trigger: p,
                    start: "top 92%",
                    toggleActions: "play none none reverse",
                },
                opacity: 0,
                y: 20,
                duration: 0.5,
                delay: 0.1,
                ease: "power1.out"
            });
        });

        gsap.utils.toArray('.data-point, .stat').forEach(stat => {
            gsap.from(stat, {
                scrollTrigger: {
                    trigger: stat,
                    start: "top 90%",
                    toggleActions: "play none none reverse",
                },
                opacity: 0,
                scale: 0.8,
                duration: 0.5,
                ease: "back.out(1.7)"
            });
        });
    }

    animateVisualizations() {
        gsap.utils.toArray('.viz').forEach(viz => {
            gsap.from(viz, {
                scrollTrigger: {
                    trigger: viz,
                    start: "top 85%",
                    toggleActions: "play none none reverse",
                },
                opacity: 0,
                scale: 0.95,
                duration: 0.2,
                ease: "power2.out"
            });
        });
    }

    parallaxTitle() {
        const titleOverlay = document.getElementById('title-overlay');
        if (!titleOverlay) {
            return;
        }

        const subtitle = titleOverlay.querySelector('.title-subtitle');
        const scrollHint = titleOverlay.querySelector('.title-scroll-hint');

        gsap.set(titleOverlay, {
            transformOrigin: "center center"
        });

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: titleOverlay,
                start: "top top",
                end: "+=1500",
                scrub: 1.5,
                markers: false,
                toggleActions: "play none none reverse",
                onLeaveBack: () => {
                    if (subtitle && scrollHint) {
                        gsap.set([subtitle, scrollHint], { opacity: 1 });
                    }

                    if (window.globeComponent) {
                        window.globeComponent.clearHighlights();
                        window.globeComponent.clearSvgOverlay();
                        if (!CONFIG.reducedMotion) {
                            window.globeComponent.startIdleRotation();
                        }
                    }
                },
                onUpdate: (self) => {
                    if (self.progress < 0.05 && window.globeComponent) {
                        window.globeComponent.clearHighlights();
                        window.globeComponent.clearSvgOverlay();
                    }
                }
            }
        });

        if (subtitle && scrollHint) {
            tl.to([subtitle, scrollHint], {
                opacity: 0,
                duration: 0.2,
                ease: "power1.out"
            }, 0);
        }

        tl.to(titleOverlay, {
            scale: 1.5,
            opacity: 1,
            duration: 0.3,
            ease: "power1.in"
        }).to(titleOverlay, {
            scale: 3,
            opacity: 0.95,
            duration: 0.3,
            ease: "power1.inOut"
        }).to(titleOverlay, {
            scale: 15,
            opacity: 0,
            duration: 0.4,
            ease: "power2.in"
        });
    }

    createCustomAnimation(selector, animation) {
        const element = document.querySelector(selector);
        if (!element) {
            return null;
        }

        const tween = gsap.to(element, {
            scrollTrigger: {
                trigger: element,
                start: "top 80%",
                end: "bottom 20%",
                toggleActions: "play none none reverse",
                ...animation.scrollTrigger
            },
            ...animation.props
        });

        this.animations.push(tween);
        return tween;
    }

    addScrubAnimation(selector, props) {
        const elements = gsap.utils.toArray(selector);

        elements.forEach(element => {
            gsap.to(element, {
                scrollTrigger: {
                    trigger: element,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: 1,
                },
                ...props
            });
        });
    }

    refresh() {
        ScrollTrigger.refresh();
    }

    destroy() {
        this.animations.forEach(anim => anim.kill());
        this.animations = [];
        ScrollTrigger.getAll().forEach(trigger => trigger.kill());
        this.initialized = false;
    }

    setupOceanPollutionAnimation(sectionSelector, pollutionType = 'marine') {
        const section = document.querySelector(sectionSelector);
        if (!section) {
            return;
        }

        if (!window.globeComponent) {
            return;
        }

        gsap.to({}, {
            scrollTrigger: {
                trigger: section,
                start: "top center",
                end: "bottom center",
                scrub: 1,
                markers: false,
                onUpdate: (self) => {
                    if (pollutionType === 'nuclear') {
                        window.globeComponent.animateNuclearPollution(self.progress);
                    } else {
                        window.globeComponent.animateOceanPollution(self.progress);
                    }
                },
                onLeave: () => {
                    window.globeComponent.resetOceanColor();
                },
                onLeaveBack: () => {
                    window.globeComponent.resetOceanColor();
                }
            }
        });
    }

    initializeAllAnimations() {
        this.init();

        setTimeout(() => {
            this.parallaxTitle();
            this.animateSections();
            this.animateContent();
            this.animateVisualizations();

            this.setupOceanPollutionAnimation('[data-section-id="nuclear-waste"]', 'nuclear');

            setTimeout(() => {
                this.refresh();
            }, 100);
        }, 100);
    }
}

const gsapAnimations = new GSAPAnimationManager();

window.gsapAnimations = gsapAnimations;
