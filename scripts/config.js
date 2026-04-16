const CONFIG = {
    globeRadius: 400,
    transitionDuration: 1500,
    rotationSpeed: 0.1,
    mapUrl: 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json',
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches
};
let globeComponent = null;
let scrollytellingEngine = null;
let dataLoader = null;
let currentSection = -1;
let isTransitioning = false;
