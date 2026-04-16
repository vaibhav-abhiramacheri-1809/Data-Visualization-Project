const SectionRiskThermometer = {
    name: "Risk Thermometer",

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = "";
        vizContainer.style.pointerEvents = "auto"; 
        
        if (globe.stopIdleRotation) globe.stopIdleRotation();
        globe.clearOverlay();
        globe.clearHighlights();

        const wrapper = document.createElement("div");
        wrapper.style.cssText = `
            width: 95%; 
            max-width: 620px;
            height: 92%;
            max-height: 760px;
            margin: 0 auto;   
            display: flex; 
            justify-content: center; 
            align-items: center;
            border-radius: 12px;
            position: relative;
            top: 50%;
            transform: translateY(-35%);
        `;
        vizContainer.appendChild(wrapper);

        const style = document.createElement("style");
        style.textContent = `
            .risk-legend {
                position: absolute;
                top: 320px;
                right: 500px;
                transform: none;
                background: rgba(15, 23, 42, 0.9);
                border-radius: 999px;
                border: 1px solid rgba(148, 163, 184, 0.4);
                padding: 6px 14px;
                display: flex;
                gap: 20px;
                align-items: center;
                font-size: 14px;
                color: #e5e7eb;
                z-index: 20;
            }
            .risk-legend-item {
                display: flex;
                align-items: center;
                gap: 6px;
                white-space: nowrap;
            }
            .risk-legend-square {
                width: 16px;
                height: 16px;
            }
        `;
        document.head.appendChild(style);

        const legend = document.createElement("div");
        legend.className = "risk-legend";
        legend.innerHTML = `
            <div class="risk-legend-item">
                <span class="risk-legend-square" style="background:#ff4757;"></span>
                Fossil
            </div>
            <div class="risk-legend-item">
                <span class="risk-legend-square" style="background:#00d2d3;"></span>
                Renewable
            </div>
            <div class="risk-legend-item">
                <span class="risk-legend-square" style="background:#4ade80;"></span>
                Nuclear
            </div>
        `;
        wrapper.appendChild(legend);

        const rect = wrapper.getBoundingClientRect();
        if (rect.width === 0) { 
            wrapper.style.width = "500px"; 
            wrapper.style.height = "600px"; 
        }

        const tooltip = d3.select(wrapper).append("div")
            .style("position", "absolute")
            .style("background", "rgba(10, 15, 30, 0.95)")
            .style("border", "1px solid #fff")
            .style("color", "#fff")
            .style("padding", "10px 14px")
            .style("border-radius", "6px")
            .style("font-size", "13px")
            .style("pointer-events", "none")
            .style("opacity", 0)
            .style("z-index", 100)
            .style("box-shadow", "0 0 15px rgba(0,0,0,0.5)")
            .style("transition", "opacity 0.15s");

        try {
            const raw = await dataLoader.loadCSV("deaths_per_twh.csv");
            
            const data = raw.map(d => ({
                energy_source: d.energy_source ? d.energy_source.trim() : "Unknown",
                deaths: +d.deaths_per_twh,
                category: d.category ? d.category.trim() : "Other"
            })).sort((a, b) => b.deaths - a.deaths);

            const margin = { top: 40, right: 100, bottom: 60, left: 80 };
            const width  = wrapper.clientWidth  - margin.left - margin.right;
            const height = wrapper.clientHeight - margin.top  - margin.bottom;

            const svg = d3.select(wrapper).append("svg")
                .attr("width",  width + margin.left + margin.right)
                .attr("height", height + margin.top + margin.bottom)
                .style("overflow", "visible");

            const g = svg.append("g")
                .attr("transform", `translate(${margin.left}, ${margin.top})`);

            const yScale = d3.scaleLog()
                .domain([0.01, 100]) 
                .range([height, 0]);

            const colorScale = d3.scaleOrdinal()
                .domain(["Fossil", "Renewable", "Nuclear"])
                .range(["#ff4757", "#00d2d3", "#4ade80"]); 

            const defs = svg.append("defs");
            const gradient = defs.append("linearGradient")
                .attr("id", "thermo-gradient")
                .attr("x1", "0%").attr("y1", "0%")
                .attr("x2", "0%").attr("y2", "100%");

            gradient.append("stop")
                .attr("offset", "0%")
                .attr("stop-color", "#ef4444");
            gradient.append("stop")
                .attr("offset", "45%")
                .attr("stop-color", "#facc15");
            gradient.append("stop")
                .attr("offset", "100%")
                .attr("stop-color", "#22c55e");

            const thermoX    = width / 2;
            const tubeWidth  = 22;
            const tubeRadius = tubeWidth / 2;

            const stemTop    = 0;
            const stemBottom = height + 30;
            const tubeHeight = stemBottom - stemTop;

            g.append("rect")
                .attr("x", thermoX - tubeWidth / 2)
                .attr("y", stemTop)
                .attr("width", tubeWidth)
                .attr("height", tubeHeight)
                .attr("rx", tubeRadius)
                .attr("fill", "url(#thermo-gradient)")
                .attr("stroke", "#1f2933")
                .attr("stroke-width", 2);

            const bulbRadius = 26;
            const bulbCY     = stemBottom + bulbRadius * 0.35;

            g.append("circle")
                .attr("cx", thermoX)
                .attr("cy", bulbCY - 8)
                .attr("r", bulbRadius)
                .attr("fill", "#010810ff")
                .attr("stroke", "#1f2933")
                .attr("stroke-width", 2)
                .attr("opacity", 1.0);

            const axis = d3.axisLeft(yScale)
                .tickValues([0.01, 0.1, 1, 10, 100])
                .tickFormat(d => d === 100 ? "100 deaths/TWh" : d);

            g.append("g")
                .call(axis)
                .attr("transform", `translate(${thermoX - tubeWidth / 2 - 40}, 0)`)
                .style("color", "#aaa")
                .style("font-size", "12px")
                .select(".domain").remove();

            g.selectAll(".tick line")
                .attr("stroke", "#666")
                .attr("stroke-dasharray", "2 2")
                .attr("x2", 80); 

            const nodes = g.selectAll(".node")
                .data(data)
                .enter()
                .append("g")
                .attr("class", "node")
                .attr("transform", d => `translate(${thermoX}, ${yScale(Math.max(d.deaths, 0.01))})`)
                .style("cursor", "pointer")
                .attr("opacity", 0); 

            nodes.append("circle")
                .attr("r", 10)
                .attr("fill", d => colorScale(d.category)) 
                .attr("stroke", "#fff")
                .attr("stroke-width", 2);

            nodes.append("text")
                .text(d => d.energy_source)
                .attr("x", 30)
                .attr("dy", "0.35em")
                .attr("fill", d => colorScale(d.category))
                .style("font-size", "14px")
                .style("font-weight", "bold")
                .style("text-shadow", "0 2px 4px rgba(0,0,0,1)");

            nodes.on("mouseenter", function(event, d) {
                d3.select(this).raise(); 
                
                d3.select(this).select("circle")
                    .transition().duration(200)
                    .attr("r", 16)
                    .attr("stroke-width", 4);
                
                tooltip.style("opacity", 1).html(`
                    <strong style="color:${colorScale(d.category)}">${d.energy_source}</strong><br>
                    <span style="font-size:1.4em; font-weight:bold;">${d.deaths}</span> deaths / TWh<br>
                    <span style="color:#ccc; font-size:0.9em">${d.category}</span>
                `);
            }).on("mousemove", (event) => {
                const [mx, my] = d3.pointer(event, wrapper);
                tooltip.style("left", (mx + 20) + "px").style("top", (my - 20) + "px");
            }).on("mouseleave", function(event, d) {
                d3.select(this).select("circle")
                    .transition().duration(200)
                    .attr("r", d.energy_source === "Nuclear" ? 16 : 10)
                    .attr("stroke-width", 2);
                tooltip.style("opacity", 0);
            });

            setTimeout(() => {
                const t = d3.transition().duration(800).ease(d3.easeBackOut);

                nodes.filter(d => d.category === "Fossil")
                    .transition(t).delay(200)
                    .attr("opacity", 1);

                nodes.filter(d => d.category === "Renewable")
                    .transition(t).delay(1000)
                    .attr("opacity", 1);

                const nuclearNode = nodes.filter(d => d.category === "Nuclear");
                
                nuclearNode
                    .transition(t).delay(1800)
                    .attr("opacity", 1)
                    .on("end", function() {
                        d3.select(this).select("circle")
                            .transition().duration(500)
                            .attr("r", 20)
                            .attr("stroke", "#fff")
                            .attr("stroke-width", 4)
                            .transition().duration(500)
                            .attr("r", 16);
                    });

            }, 500);

            vizContainer.cleanup = () => {};

        } catch (err) {
            wrapper.innerHTML = `<p style="color:red">Error loading data: ${err.message}</p>`;
        }
    }
};

window.SectionRiskThermometer = SectionRiskThermometer;