const SectionCost = {
    name: "Financial Ribbon Wave",

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = "";
        const root = document.createElement("div");
        root.id = "cost-wrapper";
        root.style.cssText = `
            margin-top: 240px;
            margin-left: -120px;
        `;
        root.innerHTML = `
            <div id="cost-container">
                <div id="cost-inner">
                    <svg id="cost-viz"></svg>
                </div>
                <div id="cost-legend"></div>
            </div>
        `;
        vizContainer.appendChild(root);
        const style = document.createElement("style");
        style.textContent = `
            #cost-container {
                width: 100%;
                display: flex;
                flex-direction: column;
                align-items: center;
                padding: 20px 0;
            }

            #cost-inner {
                width: 100%;
                max-width: 980px;
                position: relative;
            }

            #cost-viz {
                width: 100%;
                height: 420px;
                display: block;
            }

            #cost-legend {
                margin-top: 14px;
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                gap: 12px;
            }

            .legend-item {
                display: flex;
                align-items: center;
                gap: 6px;
                background: rgba(15,23,42,0.85);
                padding: 6px 10px;
                border-radius: 999px;
                font-size: 12px;
                color: #e5e7eb;
                border: 1px solid #1f2937;
            }

            .legend-color {
                width: 12px;
                height: 12px;
                border-radius: 2px;
            }

            .cost-tooltip {
                position: absolute;
                pointer-events: none;
                background: #020617;
                border: 1px solid #4b5563;
                border-radius: 8px;
                padding: 8px 10px;
                font-size: 12px;
                color: #e5e7eb;
                white-space: nowrap;
                opacity: 0;
                transition: opacity 0.12s ease-out;
                z-index: 99999;
            }
        `;
        document.head.appendChild(style);

        let bodyTooltip = document.querySelector(".cost-tooltip");
        if (!bodyTooltip) {
            bodyTooltip = document.createElement("div");
            bodyTooltip.className = "cost-tooltip";
            document.body.appendChild(bodyTooltip);
        }
        const tooltip = d3.select(bodyTooltip);
        const rows = await dataLoader.loadCSV("funding.csv");
        const years = Object.keys(rows[0]).filter(k => k !== "Country");

        const data = rows.map(r => ({
            name: r.Country.trim(),
            values: years.map(y => +r[y])
        }));

        const color = d3.scaleOrdinal()
            .domain(data.map(d => d.name))
            .range(d3.schemeTableau10);

        const legendEl = d3.select("#cost-legend");
        legendEl.html("");

        data.forEach(d => {
            const item = legendEl.append("div").attr("class", "legend-item");
            item.append("div")
                .attr("class", "legend-color")
                .style("background", color(d.name));
            item.append("span").text(d.name);
        });
        const container = d3.select("#cost-viz");
        const width = container.node().clientWidth;
        const height = container.node().clientHeight;

        const svg = container
            .attr("width", width)
            .attr("height", height);

        svg.selectAll("*").remove();

        const x = d3.scalePoint()
            .domain(years)
            .range([50, width - 50]);

        const y = d3.scaleLinear()
            .domain([0, d3.max(data, r => d3.max(r.values))])
            .range([height - 40, 40]);

        const baseArea = d3.area()
            .x((d, i) => x(years[i]))
            .y0(y(0))
            .y1(d => y(d))
            .curve(d3.curveCatmullRom.alpha(0.55));

        const defs = svg.append("defs");

        const sortedData = data.slice().sort(
            (a, b) => d3.sum(b.values) - d3.sum(a.values)
        );

        const ribbons = [];
        sortedData.forEach((r, idx) => {
            const finalD = baseArea(r.values);

            const path = svg.append("path")
                .datum(r.values)
                .attr("fill", color(r.name))
                .attr("opacity", 0.5)
                .attr("stroke", "none")
                .attr("d", finalD);

            const clipId = `clip-cost-${idx}`;
            defs.append("clipPath")
                .attr("id", clipId)
                .append("path")
                .attr("d", finalD);

            ribbons.push({
                name: r.name,
                values: r.values,
                path,
                clipId,
                idx
            });
        });

        svg.append("g")
            .attr("transform", `translate(0,${height - 40})`)
            .call(d3.axisBottom(x));

        ribbons.forEach(rp => {
            svg.append("path")
                .datum(rp.values)
                .attr("d", baseArea)
                .attr("fill", "transparent")
                .style("cursor", "pointer")
                .on("mousemove", (event) => {

                    const [mx] = d3.pointer(event);
                    const step = (width - 100) / (years.length - 1);
                    const idx = Math.round((mx - 50) / step);

                    const i = Math.max(0, Math.min(years.length - 1, idx));

                    tooltip.html(
                        `<b>${rp.name}</b>
                        <br>Year:${years[i]} <br>
                        Values:${rp.values[i]}`
                    ).style("opacity", 1);

                    const rect = bodyTooltip.getBoundingClientRect();

                    let left = event.pageX + 12;
                    let top = event.pageY - 12;

                    if (left + rect.width > window.innerWidth)
                        left -= rect.width + 24;

                    tooltip.style("left", left + "px")
                        .style("top", top + "px");
                })
                .on("mouseleave", () => tooltip.style("opacity", 0));
        });

        let t = 0;
        const amp = 8;
        const speed = 0.015;
        const freq = 0.9;

        const xPos = years.map(y => x(y));

        function animateWave() {
            t += speed;

            ribbons.forEach((rp, i) => {
                const yvals = rp.values.map((v, xi) => {
                    const base = y(v);
                    const offset = Math.sin(xi * freq + t + i * 0.4) * amp;
                    return base + offset;
                });

                const area = d3.area()
                    .x((_, idx) => xPos[idx])
                    .y0(y(0))
                    .y1((_, idx) => yvals[idx])
                    .curve(d3.curveCatmullRom.alpha(0.55));

                const dStr = area(rp.values);

                rp.path.attr("d", dStr);
                svg.select(`#${rp.clipId} path`).attr("d", dStr);
            });

            requestAnimationFrame(animateWave);
        }
        const particlesGroup = svg.append("g");

        const particles = [];
        const particlesPerLayer = 14;

        ribbons.forEach((rp) => {
            const layerGroup = particlesGroup.append("g")
                .attr("clip-path", `url(#${rp.clipId})`);

            const layerParticles = d3.range(particlesPerLayer).map(() => ({
                x: 50 + Math.random() * (width - 100),
                y: height - 50 - Math.random() * 160,
                r: 0.8 + Math.random() * 2.2,
                vx: (Math.random() - 0.5) * 0.25,
                vy: -0.2 - Math.random() * 0.45
            }));

            layerGroup.selectAll("circle")
                .data(layerParticles)
                .enter()
                .append("circle")
                .attr("cx", d => d.x)
                .attr("cy", d => d.y)
                .attr("r", d => d.r)
                .attr("fill", "#ffffff")
                .attr("opacity", 0.2);

            particles.push({ layerParticles, layerGroup });
        });

        function animateParticles() {
            particles.forEach(layer => {
                layer.layerParticles.forEach(p => {
                    p.x += p.vx;
                    p.y += p.vy;

                    if (p.y < 20) {
                        p.y = height - 40;
                        p.x = 50 + Math.random() * (width - 100);
                    }
                });

                layer.layerGroup
                    .selectAll("circle")
                    .data(layer.layerParticles)
                    .attr("cx", d => d.x)
                    .attr("cy", d => d.y);
            });

            requestAnimationFrame(animateParticles);
        }

        animateWave();
        animateParticles();
    }
};

window.SectionCost = SectionCost;
