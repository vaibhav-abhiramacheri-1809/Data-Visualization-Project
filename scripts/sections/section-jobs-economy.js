const SectionJobsEconomy = {
    name: "Economic Powerhouse (ROI Ladder)",

    async render(vizContainer, globe, dataLoader) {

        vizContainer.innerHTML = "";
        vizContainer.style.pointerEvents = "auto"; 
        
        if (globe.stopIdleRotation) globe.stopIdleRotation();
        globe.clearOverlay();
        globe.clearHighlights();

        const wrapper = document.createElement("div");
        wrapper.style.cssText = `
            width: 100%; 
            height: 100%; 
            display: flex;
            flex-direction: column;
            justify-content: flex-start;
            justify-content: center; 
            align-items: center;
            background: rgba(0, 0, 0, 0.5);
            border-radius: 12px;
            position: relative;
            backdrop-filter: blur(10px);
            box-shadow: 0 10px 40px rgba(0,0,0,0.5);
            border: 1px solid rgba(255,255,255,0.1);
            padding: 20px 12px;
            margin-top: 100px;
        `;
        vizContainer.appendChild(wrapper);

        const rect = wrapper.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
             wrapper.style.width = "500px";
             wrapper.style.height = "500px";
        }

        const tooltip = d3.select(wrapper).append("div")
            .style("position", "absolute")
            .style("background", "rgba(10, 14, 30, 0.95)")
            .style("border", "1px solid #4ade80")
            .style("color", "#fff")
            .style("padding", "8px 12px")
            .style("border-radius", "4px")
            .style("font-size", "12px")
            .style("pointer-events", "none")
            .style("opacity", 0)
            .style("z-index", 100)
            .style("transition", "opacity 0.15s");

        const formulaBox = document.createElement("div");
        formulaBox.id = "roi-formula";

        wrapper.appendChild(formulaBox);

        formulaBox.innerHTML = `
            <div style="font-size:16px; color:#fff; margin-top:28px; text-align:center; line-height:1.4;">

                <strong>Value Index</strong>
                <span style="margin:0 10px;">=</span>

                <span style="display:inline-block; vertical-align:middle;">

                    <span style="display:block; padding:2px 6px; border-bottom:1px solid #666;">
                        Capacity Factor × Lifetime (years)
                    </span>

                    <span style="display:block; padding:2px 6px; margin-top:3px; font-size:16px;">
                        Levelized Cost of Energy (USD/MWh)
                    </span>
                </span>

            </div>
        `;

        try {

            const raw = await dataLoader.loadCSV("nuclear_expensive_worth-it.csv");

            const data = raw.map(d => ({
                technology: d.technology,
                valueIndex: parseFloat(d.value_index),
                lcoe: parseFloat(d.lcoe_usd_per_mwh),
                capacityFactor: parseFloat(d.capacity_factor_percent),
                lifetime: parseFloat(d.lifetime_years),
                label: d.technology
            })).sort((a, b) => a.valueIndex - b.valueIndex);

            if (data.length === 0) throw new Error("No valid data found");

            const margin = { top: 40, right: 140, bottom: 40, left: 60 };
            const width = Math.min(700, wrapper.clientWidth) - margin.left - margin.right;
            const height = Math.min(500, wrapper.clientHeight) - margin.top - margin.bottom;
            const vizOffsetX = -10;

            const svg = d3.select(wrapper).append("svg")
                .attr("width", width + margin.left + margin.right)
                .attr("height", height + margin.top + margin.bottom);

            const g = svg.append("g")
                .attr("transform", `translate(${margin.left + vizOffsetX}, ${margin.top})`);

            const colorScale = d3.scaleOrdinal()
                .domain(["Solar PV (utility)", "Onshore wind", "Natural gas (CC)", "Coal", "Hydro", "Nuclear"])
                .range(["#ffd93d", "#63e6be", "#fc7d74ff", "#ff974dff", "#4dabf7", "#00ff88"]); 

            const maxValue = d3.max(data, d => d.valueIndex);
            const yScale = d3.scaleLinear()
                .domain([0, maxValue * 1.1]) 
                .range([height, 0]);

            const yPos = (d) => {
                let y = yScale(d.valueIndex);
                if (d.technology === "Hydro") y += 12; 
                if (d.technology === "Nuclear") y -= 5;
                return y;
            };

            g.append("g")
                .attr("class", "grid")
                .call(d3.axisLeft(yScale).ticks(5).tickSize(-width).tickFormat(""))
                .style("stroke-opacity", 0.1)
                .style("stroke", "#fff");

            g.append("g")
                .call(d3.axisLeft(yScale).ticks(5))
                .style("color", "#ccc")
                .style("font-size", "11px")
                .select(".domain").remove();

            g.append("text")
                .attr("transform", "rotate(-90)")
                .attr("x", -height / 2)
                .attr("y", -40)
                .attr("text-anchor", "middle")
                .attr("fill", "#ccc")
                .style("font-size", "11px")
                .text("Value Index (ROI)");

            const spineX = width / 2;
            const rungRightX = width; 

            g.append("line")
                .attr("x1", spineX).attr("x2", spineX)
                .attr("y1", yScale(0)).attr("y2", yScale(maxValue * 1.1))
                .attr("stroke", "#666").attr("stroke-width", 4).attr("opacity", 1);

            g.append("line")
                .attr("x1", rungRightX).attr("x2", rungRightX)
                .attr("y1", yScale(0)).attr("y2", yScale(maxValue * 1.1))
                .attr("stroke", "#666").attr("stroke-width", 4).attr("opacity", 1);

            const groups = g.selectAll(".rung-group")
                .data(data)
                .enter().append("g")
                .attr("class", "rung-group")
                .style("cursor", "pointer");

            const rungs = groups.append("line")
                .attr("x1", spineX)
                .attr("y1", d => yPos(d))
                .attr("x2", rungRightX)
                .attr("y2", d => yPos(d))
                .attr("stroke", "#555")
                .attr("stroke-width", 3)
                .attr("stroke-linecap", "round")
                .attr("opacity", 0.5); 

            const markers = groups.append("circle")
                .attr("cx", rungRightX)
                .attr("cy", d => yPos(d))
                .attr("r", 5)
                .attr("fill", "#777");

            const labels = groups.append("text")
                .attr("x", rungRightX + 15)
                .attr("y", d => yPos(d) + 4)
                .text(d => `${d.technology} (${d.valueIndex.toFixed(1)})`)
                .attr("fill", "#aaa")
                .style("font-size", "12px")
                .style("font-weight", "bold")
                .attr("opacity", 1);

            setTimeout(() => {
                const t = d3.transition().duration(600).ease(d3.easeCubicOut);

                rungs.transition(t)
                    .attr("stroke", d => colorScale(d.technology))
                    .attr("opacity", 1);

                markers.transition(t)
                    .attr("fill", d => colorScale(d.technology))
                    .attr("r", 6);

                labels.transition(t)
                    .attr("fill", "#fff");

                const t2 = d3.transition().delay(1200).duration(600);
                
                const isNuc = d => d.technology === "Nuclear";

                rungs.transition(t2)
                    .attr("opacity", d => isNuc(d) ? 1 : 0.3);

                markers.transition(t2)
                    .attr("fill-opacity", d => isNuc(d) ? 1 : 0.3)
                    .attr("r", d => isNuc(d) ? 10 : 5);

                labels.transition(t2)
                    .attr("opacity", d => isNuc(d) ? 1 : 0.4)
                    .attr("fill", d => isNuc(d) ? "#4ade80" : "#aaa")
                    .style("font-size", d => isNuc(d) ? "16px" : "12px"); 

            }, 500); 

            groups.on("mouseenter", function(event, d) {
                d3.select(this).select("line").attr("opacity", 1).attr("stroke-width", 5);
                d3.select(this).select("circle").attr("r", 10).attr("fill-opacity", 1);
                d3.select(this).select("text").attr("opacity", 1).attr("fill", "#fff");

                tooltip.style("opacity", 1).html(`
                    <strong style="color:${colorScale(d.technology)}">${d.technology}</strong><br>
                    Value Index: <strong>${d.valueIndex.toFixed(2)}</strong><br>
                    LCOE: $${d.lcoe}/MWh<br>
                    Lifetime: ${d.lifetime} years<br>
                    Capacity Factor: ${d.capacityFactor}%
                `);
            }).on("mousemove", (event) => {
                const [mx, my] = d3.pointer(event, wrapper);
                tooltip.style("left", (mx + 15) + "px").style("top", (my - 15) + "px");
            }).on("mouseleave", function(event, d) {

                const isNuc = d.technology === "Nuclear";
                d3.select(this).select("line").attr("opacity", isNuc ? 1 : 0.3).attr("stroke-width", 3);
                d3.select(this).select("circle").attr("r", isNuc ? 10 : 5).attr("fill-opacity", isNuc ? 1 : 0.3);
                d3.select(this).select("text").attr("opacity", isNuc ? 1 : 0.4).attr("fill", isNuc ? "#4ade80" : "#aaa");
                tooltip.style("opacity", 0);
            });

        } catch (err) {
            console.error("Error loading ROI data:", err);
            wrapper.innerHTML = `<p style="color:red">Error loading data: ${err.message}</p>`;
        }

        vizContainer.cleanup = () => {};
    }
};

window.SectionJobsEconomy = SectionJobsEconomy;