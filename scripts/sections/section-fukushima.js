const SectionFukushima = {
    name: "Fukushima Meltdown",

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = "";
        vizContainer.style.pointerEvents = "auto"; 
        
        if (globe.stopIdleRotation) globe.stopIdleRotation();
        globe.clearSvgOverlay();

        const wrapper = document.createElement("div");
        wrapper.style.cssText = `
            width: 90%; 
            height: 80%; 
            margin: auto;
            display: flex; 
            justify-content: center; 
            align-items: center;
            background: rgba(10, 15, 20, 0);
            border-radius: 12px;
            position: relative;
            top: 50%;
            transform: translateY(-50%);
            backdrop-filter: blur(12px);
            box-shadow: 0 10px 40px rgba(0,0,0,0.6);
            border: 1px solid rgba(255, 71, 87, 0.3);
        `;
        vizContainer.appendChild(wrapper);

        const rect = wrapper.getBoundingClientRect();
        if (rect.width === 0) { wrapper.style.width = "600px"; wrapper.style.height = "500px"; }

        const tooltip = d3.select(wrapper).append("div")
            .style("position", "absolute")
            .style("background", "rgba(10, 10, 10, 0.95)")
            .style("border", "1px solid #ff4757")
            .style("color", "#fff")
            .style("padding", "8px 12px")
            .style("border-radius", "4px")
            .style("font-size", "12px")
            .style("pointer-events", "none")
            .style("opacity", 0)
            .style("z-index", 1000)
            .style("transition", "opacity 0.1s");

        try {
            const raw = await dataLoader.loadCSV("FieldSampleSoilResults_2.csv");

            const cleanData = raw.map(d => ({
                dist: parseFloat(d["Distance(miles)"]),
                val: parseFloat(d.Result),
                nuclide: d.Nuclide
            })).filter(d => !isNaN(d.dist) && !isNaN(d.val) && d.val > 0);

            const bins = d3.rollup(cleanData, 
                v => d3.max(v, d => d.val), 
                d => Math.round(d.dist)
            );

            const lineData = Array.from(bins, ([dist, val]) => ({ dist, val }))
                .sort((a, b) => a.dist - b.dist)
                .filter(d => d.dist <= 50); 

            const margin = { top: 50, right: 50, bottom: 60, left: 80 };
            const width = wrapper.clientWidth - margin.left - margin.right;
            const height = wrapper.clientHeight - margin.top - margin.bottom;

            const svg = d3.select(wrapper).append("svg")
                .attr("width", width + margin.left + margin.right)
                .attr("height", height + margin.top + margin.bottom)
                .style("overflow", "visible");

            const g = svg.append("g")
                .attr("transform", `translate(${margin.left}, ${margin.top})`);

            const xScale = d3.scaleLinear()
                .domain(d3.extent(lineData, d => d.dist))
                .range([0, width]);

            const yScale = d3.scaleLog()
                .domain([d3.min(lineData, d => d.val), d3.max(lineData, d => d.val)])
                .range([height, 0]);

            g.append("g")
                .attr("transform", `translate(0,${height})`)
                .call(d3.axisBottom(xScale).ticks(10))
                .style("color", "#aaa")
                .style("font-size", "12px");

            g.append("text")
                .attr("x", width / 2)
                .attr("y", height + 40)
                .attr("fill", "#ccc")
                .attr("text-anchor", "middle")
                .text("Distance from Fukushima Daiichi (Miles)");

            g.append("g")
                .call(d3.axisLeft(yScale).ticks(5, ".1e"))
                .style("color", "#aaa")
                .style("font-size", "12px");

            g.append("text")
                .attr("transform", "rotate(-90)")
                .attr("x", -height / 2)
                .attr("y", -60)
                .attr("fill", "#ff4757")
                .attr("text-anchor", "middle")
                .text("Radiation Intensity (uCi/g)");

            g.selectAll(".grid-line")
                .data(yScale.ticks(5))
                .enter().append("line")
                .attr("x1", 0).attr("x2", width)
                .attr("y1", d => yScale(d)).attr("y2", d => yScale(d))
                .attr("stroke", "#444").attr("stroke-dasharray", "3 3").attr("opacity", 0.3);

            const line = d3.line()
                .x(d => xScale(d.dist))
                .y(d => yScale(d.val))
                .curve(d3.curveMonotoneX);

            const path = g.append("path")
                .datum(lineData)
                .attr("fill", "none")
                .attr("stroke", "#ff4757")
                .attr("stroke-width", 3)
                .attr("d", line)
                .attr("filter", "drop-shadow(0 0 8px rgba(255, 71, 87, 0.6))");

            const totalLength = path.node().getTotalLength();
            path.attr("stroke-dasharray", totalLength + " " + totalLength)
                .attr("stroke-dashoffset", totalLength)
                .transition().duration(2000).ease(d3.easeCubicOut)
                .attr("stroke-dashoffset", 0);
            g.selectAll(".dot")
                .data(lineData)
                .enter().append("circle")
                .attr("cx", d => xScale(d.dist))
                .attr("cy", d => yScale(d.val))
                .attr("r", 0)
                .attr("fill", "#1a1a1a")
                .attr("stroke", "#ff4757")
                .attr("stroke-width", 2)
                .style("cursor", "pointer")
                .on("mouseenter", function(event, d) {
                    d3.select(this)
                        .transition().duration(100)
                        .attr("r", 8).attr("fill", "#ff4757").attr("stroke", "#fff");
                    
                    tooltip.style("opacity", 1).html(`
                        <strong>Distance:</strong> ${d.dist} miles<br>
                        <strong>Max Rad:</strong> ${d.val.toExponential(2)} uCi/g
                    `);
                })
                .on("mousemove", (event) => {
                    const [mx, my] = d3.pointer(event, wrapper);
                    tooltip.style("left", (mx + 15) + "px").style("top", (my - 15) + "px");
                })
                .on("mouseleave", function() {
                    d3.select(this)
                        .transition().duration(100)
                        .attr("r", 4).attr("fill", "#1a1a1a").attr("stroke", "#ff4757");
                    tooltip.style("opacity", 0);
                })
                .transition().delay((d, i) => i * 50).duration(500)
                .attr("r", 4);

        } catch (err) {
            wrapper.innerHTML = `<p style="color:red; text-align:center;">Error loading data: ${err.message}</p>`;
        }
    }
};

window.SectionFukushima = SectionFukushima;