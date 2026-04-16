const SectionNuclearPlantWorstReactors = {
    name: "Nuclear Plants Worst Reactors",
    globe: null,
    animationId: null,
    isActive: false,

    async render(vizContainer, globe, dataLoader) {
        this.globe = globe;
        this.isActive = true;
        const self = this;

        vizContainer.innerHTML = "";
        globe.clearOverlay();

        const containerRect = vizContainer.getBoundingClientRect();
        if (containerRect.width <= 0 || containerRect.height <= 0) {
            return;
        }

        const outer = document.createElement("div");
        outer.style.cssText = `
            width: 100%;
            height: 100%;
            position: relative;
            pointer-events: none;
        `;
        vizContainer.appendChild(outer);

        const titleOverlay = document.createElement("div");
        titleOverlay.style.cssText = `
            width: 100%;
            text-align: center;
            padding-top: 20px;
            position: relative;
            z-index: 20;
            pointer-events: auto;
            text-shadow: 0 2px 10px rgba(0,0,0,0.8);
        `;
        titleOverlay.innerHTML = `
            <h3 style="color: #ff4757; font-size: 2.5rem; margin: 0; letter-spacing: 2px; text-transform: uppercase;">
                Radioactive Mutations
            </h3>
            <p style="color: #4ade80; margin-top: 5px; font-weight: bold;">
                Top Thermal Capacity Reactors • Hover to Locate
            </p>
        `;
        outer.appendChild(titleOverlay);

        const wrapper = document.createElement("div");
        wrapper.id = "blob-container";
        wrapper.style.cssText = `
            width: 100%;
            height: calc(100% - 100px);
            position: relative;
            z-index: 10;
        `;
        wrapper.style.position = "relative";
        wrapper.style.overflow = "visible";

        outer.appendChild(wrapper);

        try {
            const raw = await dataLoader.loadCSV("Nuclear_Plants.csv");

            const parseNum = (str) => {
                if (typeof str === 'number') return str;
                if (!str) return 0;
                return parseFloat(str.toString().replace(/,/g, ''));
            };

            const blobsData = raw
                .filter(d => parseNum(d["Thermal Capacity (MWt)"]) > 0)
                .sort((a, b) => parseNum(b["Thermal Capacity (MWt)"]) - parseNum(a["Thermal Capacity (MWt)"]))
                    .slice(0, 30)
                .map(d => ({
                    name: d["Project Name"],
                    unit: d["Unit Name"],
                    country: d["Country/Area"],
                    status: d["Status"]?.toLowerCase() || "unknown",
                    waste: parseNum(d["Thermal Capacity (MWt)"]),
                    lat: parseNum(d["Latitude"]),
                    lon: parseNum(d["Longitude"])
                }));

            const width = wrapper.clientWidth;
            const height = wrapper.clientHeight;

            if (width <= 0 || height <= 0) return;

            const svg = d3.select(wrapper)
                .append("svg")
                .attr("width", "100%")
                .attr("height", "100%")
                .attr("viewBox", `0 0 ${width} ${height}`)
                .style("overflow", "visible")
                .style("pointer-events", "auto");

            const defs = svg.append("defs");
            const filter = defs.append("filter").attr("id", "glow");
            filter.append("feGaussianBlur").attr("stdDeviation", "4").attr("result", "coloredBlur");
            const feMerge = filter.append("feMerge");
            feMerge.append("feMergeNode").attr("in", "coloredBlur");
            feMerge.append("feMergeNode").attr("in", "SourceGraphic");
            const line = d3.line().curve(d3.curveCardinalClosed);

            const color = d3.scaleOrdinal()
                .domain(["operating", "shutdown", "retired"])
                .range(["#4ade80", "#ffaa00", "#ff4757"]);

            const radiusScale = d3.scaleSqrt()
                .domain([0, d3.max(blobsData, d => d.waste)])
                .range([25, 60]);

            const tooltip = d3.select("body")
                .append("div")
                .style("position", "absolute")
                .style("padding", "12px")
                .style("background", "rgba(10, 10, 10, 0.95)")
                .style("border", "1px solid #4ade80")
                .style("box-shadow", "0 0 15px rgba(74, 222, 128, 0.3)")
                .style("color", "#fff")
                .style("border-radius", "8px")
                .style("pointer-events", "none")
                .style("opacity", 0)
                .style("z-index", 100)
                .style("font-size", "0.9rem");

            let blobs = blobsData.map(d => {
                const baseR = radiusScale(d.waste);
                const numPoints = 20 + Math.floor(Math.random() * 10);

                return {
                    ...d,
                    x: Math.random() * width * 0.8 + width * 0.1,
                    y: Math.random() * height * 0.8 + height * 0.1,
                    vx: (Math.random() - 0.5) * 1.5,
                    vy: (Math.random() - 0.5) * 1.5,
                    baseR: baseR,
                    r: baseR,
                    numPoints: numPoints,
                    noiseSeed: Math.random() * 1000,
                    twitchSpeed: 0.05 + Math.random() * 0.05,
                    collisionPulse: 0,
                    isHovered: false,
                    points: [],
                    path: null
                };
            });

            blobs.forEach(b => {
                b.points = d3.range(b.numPoints).map(i => {
                    const angle = (i / b.numPoints) * Math.PI * 2;
                    return [b.x + b.r * Math.cos(angle), b.y + b.r * Math.sin(angle)];
                });

                b.path = svg.append("path")
                    .attr("class", "blob-creature")
                    .attr("d", line(b.points))
                    .attr("fill", color(b.status))
                    .attr("stroke", "#fff")
                    .attr("stroke-width", 1.5)
                    .attr("fill-opacity", 0.6)
                    .attr("filter", "url(#glow)")
                    .style("cursor", "crosshair")
                    .on("mouseenter", (event) => {
                        tooltip.style("opacity", 1)
                            .html(`
                                <strong style="font-size:1.1em; color:${color(b.status)}">${b.name}</strong><br/>
                                <span style="color:#aaa">${b.country}</span><br/>
                                Unit: ${b.unit}<br/>
                                <strong>${b.waste.toLocaleString()} MWt</strong>
                            `);

                        b.path.attr("stroke-width", 4).attr("fill-opacity", 0.9);
                        b.collisionPulse = 15;
                        blobs.forEach(blob => blob.isHovered = false);
                        b.isHovered = true;
                        const startX = b.x;
                        const startY = b.y;
                        if (globe.stopIdleRotation) {
                            globe.stopIdleRotation();
                        }
                        if (!isNaN(b.lat) && !isNaN(b.lon)) {
                            globe.clearHighlights();
                            globe.animateGlobeTo({
                                lat: b.lat,
                                lon: b.lon,
                                scale: 1200,
                                duration: 1200
                            });
                            if (b.country) {
                                globe.addHighlight(b.country, { 
                                    stroke: '#4ade80', 
                                    fill: 'rgba(74, 222, 128, 0.2)' 
                                });
                            }

                            b.x = startX;
                            b.y = startY;
                            b.vx = 0;
                            b.vy = 0;
                        }
                    })
                    .on("mousemove", (event) => {
                        tooltip
                            .style("left", (event.pageX + 20) + "px")
                            .style("top", (event.pageY - 20) + "px");
                    })
                    .on("mouseleave", () => {
                        tooltip.style("opacity", 0);
                        b.path.attr("stroke-width", 1.5).attr("fill-opacity", 0.6);
                        globe.clearHighlights();
                        b.isHovered = false;
                        b.vx = (Math.random() - 0.5) * 1.5;
                        b.vy = (Math.random() - 0.5) * 1.5;
                        if (!window.CONFIG?.reducedMotion && globe.startIdleRotation) {
                            globe.startIdleRotation();
                        }
                    });
            });

            let mouse = { x: -9999, y: -9999 };
            wrapper.addEventListener("mousemove", (e) => {
                const rect = wrapper.getBoundingClientRect();
                mouse.x = e.clientX - rect.left;
                mouse.y = e.clientY - rect.top;
            });

            function smoothNoise(t) {
                return (Math.sin(t) + Math.sin(t * 1.5) + Math.sin(t * 0.3)) / 3;
            }

            function update() {
                for (let i = 0; i < blobs.length; i++) {
                    for (let j = i + 1; j < blobs.length; j++) {
                        const A = blobs[i];
                        const B = blobs[j];

                        const dx = B.x - A.x;
                        const dy = B.y - A.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        const minD = A.r + B.r;

                        if (dist < minD) {
                            const angle = Math.atan2(dy, dx);
                            const force = 0.5;
                            const targetX = A.x + Math.cos(angle) * minD;
                            const targetY = A.y + Math.sin(angle) * minD;

                            const ax = (targetX - B.x) * 0.05;
                            const ay = (targetY - B.y) * 0.05;

                            A.vx -= ax;
                            A.vy -= ay;
                            B.vx += ax;
                            B.vy += ay;

                            A.collisionPulse = 30;
                            B.collisionPulse = 30;
                        }
                    }
                }

                blobs.forEach(b => {
                    if (b.isHovered) {
                        b.vx = 0;
                        b.vy = 0;
                        return;
                    }

                    if (b.x < b.r) b.vx = Math.abs(b.vx);
                    if (b.x > width - b.r) b.vx = -Math.abs(b.vx);
                    if (b.y < b.r) b.vy = Math.abs(b.vy);
                    if (b.y > height - b.r) b.vy = -Math.abs(b.vy);

                    const hoveredBlob = blobs.find(blob => blob.isHovered);
                    if (!hoveredBlob) {
                        const dx = b.x - mouse.x;
                        const dy = b.y - mouse.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < b.r * 3) {
                            const force = (b.r * 3 - dist) / (b.r * 3);
                            b.vx += (dx / dist) * force * 0.5;
                            b.vy += (dy / dist) * force * 0.5;
                        }
                    }

                    b.x += b.vx;
                    b.y += b.vy;
                    b.vx *= 0.98;
                    b.vy *= 0.98;

                    b.collisionPulse *= 0.92;

                    b.noiseSeed += b.twitchSpeed;

                    b.points = d3.range(b.numPoints).map(i => {
                        const angle = (i / b.numPoints) * Math.PI * 2;

                        let offset = smoothNoise(b.noiseSeed + i * 0.5) * (b.r * 0.2);

                        const spike = Math.sin(i * 1.5 + b.noiseSeed * 5) * b.collisionPulse;

                        const r = b.baseR + offset + spike;

                        return [
                            b.x + r * Math.cos(angle),
                            b.y + r * Math.sin(angle)
                        ];
                    });

                    b.path.attr("d", line(b.points));
                });

                if (self.isActive) {
                    self.animationId = requestAnimationFrame(update);
                }
            }

            update();

        } catch {
        }
    },

    cleanup() {
        this.isActive = false;
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
        if (this.globe) {
            this.globe.clearHighlights();
        }
        
        this.globe = null;
    }
};

window.SectionNuclearPlantWorstReactors = SectionNuclearPlantWorstReactors;