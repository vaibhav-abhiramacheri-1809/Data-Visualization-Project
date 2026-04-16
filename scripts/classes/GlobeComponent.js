class GlobeComponent {
    constructor(canvasElement, svgOverlay, config) {
        this.canvas = canvasElement;
        this.svg = d3.select(svgOverlay);
        this.config = config;
        this.context = null;
        this.projection = null;
        this.path = null;
        this.pathSvg = null;
        this.countries = null;
        this.countryLookup = null;
        this.rotationTimer = null;
        this.focusedCountry = null;
        this.isRotating = false;

        this.countryHighlights = new Map();
        this.hideHighlightsWhileRotating = true;

        this.oceanColor = null;
        this.defaultOceanColor = '#0f1419';

        this.setupCanvas();
        this.setupProjection();
    }

    setupCanvas() { // set up the main area 
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;

        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';

        this.context = this.canvas.getContext('2d');
        this.context.scale(dpr, dpr);

        window.addEventListener('resize', () => this.handleResize());
    }

    setupProjection() {
        const rect = this.canvas.getBoundingClientRect();

        this.projection = d3.geoOrthographic()
            .scale(this.config.globeRadius)
            .translate([rect.width / 2, rect.height / 2])
            .clipAngle(90);

        this.path = d3.geoPath(this.projection).context(this.context);
        this.pathSvg = d3.geoPath(this.projection);
    }

    async initGlobe(worldData) {
        this.countries = worldData.countries;
        this.countryLookup = worldData.countryLookup;

        this.render();
    }

    ensureSvgGlowFilter() {
        if (this.svg.select('#glow').empty()) {
            const defs = this.svg.append('defs');
            const filter = defs.append('filter')
                .attr('id', 'glow')
                .attr('x', '-50%')
                .attr('y', '-50%')
                .attr('width', '200%')
                .attr('height', '200%');

            filter.append('feGaussianBlur')
                .attr('stdDeviation', '4')
                .attr('result', 'coloredBlur');

            const feMerge = filter.append('feMerge');
            feMerge.append('feMergeNode').attr('in', 'coloredBlur');
            feMerge.append('feMergeNode').attr('in', 'SourceGraphic');
        }
    }

    render() {
        const rect = this.canvas.getBoundingClientRect();
        const ctx = this.context;
        ctx.clearRect(0, 0, rect.width, rect.height);

        ctx.beginPath();
        this.path({ type: "Sphere" });
        ctx.fillStyle = this.oceanColor || getComputedStyle(document.documentElement)
            .getPropertyValue('--ocean').trim();
        ctx.fill();

        const graticule = d3.geoGraticule();
        ctx.beginPath();
        this.path(graticule());
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 0.5;
        ctx.stroke();

        ctx.beginPath();
        this.path(this.countries);
        ctx.fillStyle = getComputedStyle(document.documentElement)
            .getPropertyValue('--land').trim();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 0.5;
        ctx.stroke();

        if (!(this.isRotating && this.hideHighlightsWhileRotating) && this.countryHighlights.size) {
            for (const [countryName, style] of this.countryHighlights.entries()) {
                const feature = this.findCountryFeature(countryName);
                if (!feature) continue;

                ctx.save();
                ctx.beginPath();
                this.path(feature);
                ctx.fillStyle = style.fill ?? 'rgba(255,255,255,0.15)';
                ctx.fill();
                ctx.lineWidth = style.lineWidth ?? 2.5;
                ctx.strokeStyle = style.stroke ?? '#fff';
                ctx.globalAlpha = style.opacity ?? 0.95;
                ctx.stroke();
                ctx.restore();
            }
        }

        this.svg.selectAll('path.reproject').attr('d', this.pathSvg);
    }

    startIdleRotation() {
        if (this.rotationTimer) return;

        this.isRotating = true;
        this.render();

        this.rotationTimer = d3.timer(() => {
            if (!isTransitioning) {
                const rotate = this.projection.rotate();
                this.projection.rotate([rotate[0] + this.config.rotationSpeed, rotate[1]]);
                this.render();
            }
        });
    }

    stopIdleRotation() { // stops rotation for transitions
        if (this.rotationTimer) {
            this.rotationTimer.stop();
            this.rotationTimer = null;
        }
        this.isRotating = false;
        this.render();
    }

    async animateGlobeTo({ lat, lon, scale, duration = 1500, ease = d3.easeCubicInOut }) { //transition from one country to next
        return new Promise((resolve) => {
            const currentRotate = this.projection.rotate();
            const currentScale = this.projection.scale();

            const targetRotate = [-lon, -lat];

            const rotateInterpolator = d3.interpolate(currentRotate, targetRotate);
            const scaleInterpolator = d3.interpolate(currentScale, scale || this.config.globeRadius);

            d3.select({})
                .transition()
                .duration(duration)
                .ease(ease)
                .tween('globe', () => {
                    return (t) => {
                        this.projection.rotate(rotateInterpolator(t));
                        this.projection.scale(scaleInterpolator(t));
                        this.render();
                    };
                })
                .on('end', resolve);
        });
    }

    async focusCountry(countryName, options = {}) { // focus on particular area
        const feature = this.findCountryFeature(countryName);
        if (!feature) {
            return;
        }

        const centroid = d3.geoCentroid(feature);
        await this.animateGlobeTo({
            lat: centroid[1],
            lon: centroid[0],
            scale: options.scale || 700,
            duration: options.duration || this.config.transitionDuration
        });

        this.focusedCountry = countryName;
    }

    findCountryFeature(countryName) {
        let feature = this.countryLookup.get(countryName);
        if (feature) return feature;

        const alternativeNames = {
            'United States of America': ['USA', 'United States', 'US'],
            'France': ['FRA', 'French Republic'],
            'Japan': ['JPN', 'Nippon'],
            'Ukraine': ['UKR'],
            'Russia': ['RUS', 'Russian Federation'],
            'China': ['CHN', 'People\'s Republic of China'],
            'United Kingdom': ['UK', 'GBR', 'Britain'],
            'Germany': ['DEU', 'Deutschland'],
            'India': ['IND']
        };

        for (const [mainName, alternatives] of Object.entries(alternativeNames)) {
            if (alternatives.includes(countryName)) {
                feature = this.countryLookup.get(mainName);
                if (feature) return feature;
            }
        }

        for (const feat of this.countryLookup.values()) {
            if (feat.properties && feat.properties.name &&
                feat.properties.name.toLowerCase().includes(countryName.toLowerCase())) {
                return feat;
            }
        }

        return null;
    }

    async highlightCountriesSequentially(countries, interval = 1000) {
        for (const countryName of countries) {
            const feature = this.findCountryFeature(countryName);
            if (!feature) continue;

            const centroid = d3.geoCentroid(feature);
            await this.animateGlobeTo({
                lat: centroid[1],
                lon: centroid[0],
                scale: 700,
                duration: 800
            });

            this.addHighlight(countryName, {
                stroke: '#fff',
                fill: 'rgba(255,255,255,0.15)',
                lineWidth: 2.5
            });

            await new Promise(resolve => setTimeout(resolve, interval));
        }
    }

    addHighlight(countryName, style = {}) { // add highlight to selected country
        if (!this.findCountryFeature(countryName)) return;
        this.countryHighlights.set(countryName, style);
        this.render();
    }

    addMarker(lat, lon, options = {}) {
        const {
            color = '#ff4757',
            radius = 8,
            pulse = true,
            pulseDuration = 2000,
            pulseScale = 1.5,
            id = `marker-${Date.now()}`
        } = options;

        if (!this.markerGroup) {
            this.markerGroup = this.svg.append('g').attr('class', 'globe-markers');
        }

        const [x, y] = this.projection([lon, lat]);
        if (isNaN(x) || isNaN(y)) return null;

        const marker = this.markerGroup.append('circle')
            .attr('class', 'globe-marker')
            .attr('cx', x)
            .attr('cy', y)
            .attr('r', radius)
            .attr('fill', color)
            .attr('stroke', 'white')
            .attr('stroke-width', 1.5)
            .attr('data-id', id);

        if (pulse) {
            const pulseCircle = this.markerGroup.insert('circle', ':first-child')
                .attr('class', 'pulse-circle')
                .attr('cx', x)
                .attr('cy', y)
                .attr('r', radius)
                .attr('fill', color)
                .attr('opacity', 0.6);

            pulseCircle.transition()
                .duration(pulseDuration)
                .ease(d3.easeSinInOut)
                .attr('r', radius * pulseScale)
                .attr('opacity', 0)
                .remove();
        }

        marker.node().__data__ = { lat, lon };
        
        return {
            id,
            remove: () => {
                marker.remove();
                if (this.markerGroup && this.markerGroup.selectAll('.globe-marker').empty()) {
                    this.markerGroup.remove();
                    this.markerGroup = null;
                }
            }
        };
    }

    clearMarkers() {
        if (this.markerGroup) {
            this.markerGroup.remove();
            this.markerGroup = null;
        }
    }

    updateMarkerPositions() {
        if (!this.markerGroup) return;
        
        this.markerGroup.selectAll('.globe-marker, .pulse-circle').each(function() {
            const d = d3.select(this).datum();
            if (d) {
                const [x, y] = this.parentNode.ownerSVGElement.__projection([d.lon, d.lat]);
                d3.select(this).attr('cx', x).attr('cy', y);
            }
        });
    }

    setHighlights(countries, style = {}) {
        this.countryHighlights.clear();
        countries.forEach(c => this.addHighlight(c, style));
        this.render();
    }

    clearHighlights() {
        this.countryHighlights.clear();
        this.render();
    }

    clearSvgOverlay() {
        this.svg.selectAll('.reproject, .arc, .country-highlight, .country-glow, .country-highlight-multiple').remove();
    }

    clearOverlay() {
        this.clearSvgOverlay();
        this.clearHighlights();
    }

    shouldStopRotation() {
        return this.countryHighlights.size > 0;
    }

    drawArc(fromLonLat, toLonLat, options = {}) {
        const {
            duration = 3000,
            color = '#ffd93d',
            width = 2,
            glow = true
        } = options;

        if (glow) this.ensureSvgGlowFilter();

        const interpolator = d3.geoInterpolate(fromLonLat, toLonLat);
        const points = d3.range(0, 1.01, 0.03).map(interpolator);

        const lineString = {
            type: 'LineString',
            coordinates: points
        };

        const path = this.svg.append('path')
            .datum(lineString)
            .attr('class', 'arc reproject')
            .attr('d', this.pathSvg)
            .attr('fill', 'none')
            .attr('stroke', color)
            .attr('stroke-width', width)
            .attr('opacity', 0.8);

        if (glow) {
            path.attr('filter', 'url(#glow)');
        }

        const totalLength = path.node().getTotalLength();
        path.attr('stroke-dasharray', totalLength + ' ' + totalLength)
            .attr('stroke-dashoffset', totalLength)
            .transition()
            .duration(duration)
            .ease(d3.easeLinear)
            .attr('stroke-dashoffset', 0);

        return path;
    }

    handleResize() {
        this.setupCanvas();
        this.setupProjection();
        this.render();
        this.svg.selectAll('path.reproject').attr('d', this.pathSvg);
    }

    enableDragInteraction() {
        let isDragging = false;
        let lastMouseX = 0;
        let lastMouseY = 0;
        let velocity = { x: 0, y: 0 };
        let lastTime = Date.now();

        const handleMouseDown = (e) => {
            isDragging = true;
            lastMouseX = e.clientX || e.touches?.[0]?.clientX || 0;
            lastMouseY = e.clientY || e.touches?.[0]?.clientY || 0;
            lastTime = Date.now();
            velocity = { x: 0, y: 0 };

            this.stopIdleRotation();
            this.canvas.style.cursor = 'grabbing';
        };

        const handleMouseMove = (e) => {
            if (!isDragging) return;

            e.preventDefault();
            const currentX = e.clientX || e.touches?.[0]?.clientX || 0;
            const currentY = e.clientY || e.touches?.[0]?.clientY || 0;

            const deltaX = currentX - lastMouseX;
            const deltaY = currentY - lastMouseY;
            const currentTime = Date.now();
            const deltaTime = currentTime - lastTime;

            if (deltaTime > 0) {
                velocity.x = deltaX / deltaTime * 16;
                velocity.y = deltaY / deltaTime * 16;
            }

            const rotate = this.projection.rotate();
            const k = 75 / this.projection.scale();
            this.projection.rotate([
                rotate[0] + deltaX * k,
                Math.max(-90, Math.min(90, rotate[1] - deltaY * k))
            ]);

            this.render();

            lastMouseX = currentX;
            lastMouseY = currentY;
            lastTime = currentTime;
        };

        const handleMouseUp = () => {
            if (!isDragging) return;
            isDragging = false;
            this.canvas.style.cursor = 'grab';

            const applyMomentum = () => {
                if (Math.abs(velocity.x) < 0.1 && Math.abs(velocity.y) < 0.1) {
                    if (!CONFIG.reducedMotion && !this.shouldStopRotation()) {
                        this.startIdleRotation();
                    }
                    return;
                }

                const rotate = this.projection.rotate();
                const k = 75 / this.projection.scale();
                this.projection.rotate([
                    rotate[0] + velocity.x * k,
                    Math.max(-90, Math.min(90, rotate[1] - velocity.y * k))
                ]);

                this.render();

                velocity.x *= 0.95;
                velocity.y *= 0.95;

                requestAnimationFrame(applyMomentum);
            };

            if (Math.abs(velocity.x) > 0.1 || Math.abs(velocity.y) > 0.1) {
                applyMomentum();
            } else if (!CONFIG.reducedMotion && !this.shouldStopRotation()) {
                this.startIdleRotation();
            }
        };

        this.canvas.addEventListener('mousedown', handleMouseDown);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);

        this.canvas.addEventListener('touchstart', handleMouseDown, { passive: false });
        window.addEventListener('touchmove', handleMouseMove, { passive: false });
        window.addEventListener('touchend', handleMouseUp);

        this.canvas.style.cursor = 'grab';
    }

    setOceanColor(color) {
        this.oceanColor = color;
        this.render();
    }

    resetOceanColor() {
        this.oceanColor = null;
        this.render();
    }

    animateOceanPollution(progress) { // for showing the radiation-related pollution
        const cleanColor = { r: 15, g: 20, b: 25 };
        const pollutedColor = { r: 40, g: 60, b: 50 };

        const r = Math.round(cleanColor.r + (pollutedColor.r - cleanColor.r) * progress);
        const g = Math.round(cleanColor.g + (pollutedColor.g - cleanColor.g) * progress);
        const b = Math.round(cleanColor.b + (pollutedColor.b - cleanColor.b) * progress);

        this.oceanColor = `rgb(${r}, ${g}, ${b})`;
        this.render();
    }

    animateNuclearPollution(progress) {
        const cleanColor = { r: 15, g: 20, b: 25 };
        const nuclearColor = { r: 20, g: 50, b: 30 };

        const r = Math.round(cleanColor.r + (nuclearColor.r - cleanColor.r) * progress);
        const g = Math.round(cleanColor.g + (nuclearColor.g - cleanColor.g) * progress);
        const b = Math.round(cleanColor.b + (nuclearColor.b - cleanColor.b) * progress);

        this.oceanColor = `rgb(${r}, ${g}, ${b})`;
        this.render();
    }
}
