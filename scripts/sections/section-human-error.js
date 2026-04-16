const SectionHumanError = {
    name: "Human Error Donut",
    globe: null,
    isActive: false,

    async render(vizContainer, globe, dataLoader) {
        this.globe = globe;
        this.isActive = true;

        vizContainer.innerHTML = "";
        const root = document.createElement("div");
        root.id = "pie-wrapper";
        root.innerHTML = `
            <div id="pie-container">
                <div id="pie-inner">
                    <svg id="pie-viz"></svg>
                </div>
            </div>
        `;
        vizContainer.appendChild(root);
        const style = document.createElement("style");
        style.textContent = `
            #pie-wrapper {
                width: 100%;
                display: flex;
                justify-content: center;
                margin-top: 250px;
                transform: translateX(-180px);
            }

            #pie-container {
                position: relative;
                width: 100%;
                display: flex;
                justify-content: center;
                align-items: center;
                padding: 10px 0;
            }

            #pie-inner {
                position: relative;
                display: inline-block;
            }

            .legend {
                position: absolute;
                right: 160px;
                top: -20px;
                background: rgba(15,23,42,0.9);
                border: 1px solid #1f2937;
                border-radius: 999px;
                padding: 6px 10px;
                display: flex;
                gap: 25px;
                font-size: 14px;
                color: #e5e7eb;
            }

            .legend-item {
                display: flex;
                align-items: center;
                gap: 4px;
            }

            .legend-square {
                width: 16px;
                height: 16px;
            }

            .he-tooltip {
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

            #pie-viz { max-width: 100%; height: auto; display: block; }
        `;
        document.head.appendChild(style);

        const legend = document.createElement("div");
        legend.className = "legend";
        legend.innerHTML = `
            <div class="legend-item"><span class="legend-square" style="background:#fb923c"></span> Human</div>
            <div class="legend-item"><span class="legend-square" style="background:#22c55e"></span> Technical</div>
            <div class="legend-item"><span class="legend-square" style="background:#38bdf8"></span> External</div>
        `;
        root.querySelector("#pie-inner").appendChild(legend);

        let bodyTooltip = document.querySelector(".he-tooltip");
        if (!bodyTooltip) {
            bodyTooltip = document.createElement("div");
            bodyTooltip.className = "he-tooltip";
            document.body.appendChild(bodyTooltip);
        }
        const tooltip = d3.select(bodyTooltip);
        const width = 650;
        const height = 550;
        const radius = 220;
        const innerRadius = 130;

        const svg = d3.select("#pie-viz")
            .attr("width", width)
            .attr("height", height);

        svg.selectAll("*").remove();

        const g = svg.append("g")
            .attr("transform", `translate(${width / 2}, ${height / 2})`);

        const color = d3.scaleOrdinal()
            .domain(["Human", "Technical", "External"])
            .range(["#fb923c", "#22c55e", "#38bdf8"]);

        function groupCategory(rawCause = "") {
            const t = String(rawCause).toLowerCase();
            if (t === "natural disaster + management failure") return "External";
            if (t.includes("human") || t.includes("operator")) return "Human";
            if (t.includes("design") || t.includes("management")) return "Technical";
            return "Technical";
        }

        const raw = await dataLoader.loadCSV("nuclear_accident_causes.csv");

        const rows = raw.map(r => ({
            name: r.plant,
            year: r.year,
            country: r.country,
            ines_level: r.ines_level,
            primary_cause: r.primary_cause,
            umbrella: groupCategory(r.primary_cause),
            deaths_short_term: r.deaths_short_term || "0",
            deaths_long_term_est: r.deaths_long_term_est || "0",
            notes: r.notes || "",
            value: 1
        }));

        const centerMain = g.append("text")
            .attr("text-anchor", "middle")
            .attr("y", -10)
            .attr("font-size", "16px")
            .attr("fill", "#e5e7eb")
            .style("font-weight", "600")
            .text("Major Nuclear Incidents");

        const centerSub = g.append("text")
            .attr("text-anchor", "middle")
            .attr("y", 12)
            .attr("font-size", "12px")
            .attr("fill", "#9ca3af")
            .text("Grouped by root cause");

        const pie = d3.pie()
            .value(d => d.value)
            .sort(null);

        const arcs = pie(rows);

        const arc = d3.arc()
            .innerRadius(innerRadius)
            .outerRadius(radius);

        const arcExplode = d3.arc()
            .innerRadius(innerRadius)
            .outerRadius(radius + 20);

        const groups = g.selectAll(".slice")
            .data(arcs)
            .enter()
            .append("g")
            .attr("class", "slice")
            .style("cursor", "pointer");

        groups.append("path")
            .attr("d", arc)
            .attr("class", "wedge")
            .attr("fill", d => color(d.data.umbrella))
            .attr("stroke", "#020617")
            .attr("stroke-width", 1.5);

        const labelArc = d3.arc()
            .innerRadius(radius + 12)
            .outerRadius(radius + 12);

        groups.append("text")
            .attr("transform", d => `translate(${labelArc.centroid(d)})`)
            .attr("text-anchor", d => labelArc.centroid(d)[0] >= 0 ? "start" : "end")
            .attr("dy", "0.35em")
            .attr("font-size", "12px")
            .attr("fill", "#e5e7eb")
            .text(d => d.data.name);

        function dimOthers(thisGroup, dimOpacity = 0.18) {
            groups.selectAll("path.wedge")
                .transition().duration(120)
                .style("opacity", d => (d3.select(thisGroup).node() === d3.select(thisGroup).node() ? 1 : dimOpacity));
        }

        const self = this;

        groups.each(function(d, i) {
            const groupNode = this;
            d3.select(groupNode)
                .on("mouseover", function (event, d) {

                    d3.select(groupNode).select("path.wedge")
                        .transition().duration(150)
                        .attr("d", arcExplode);

                    groups.selectAll("path.wedge")
                        .transition().duration(120)
                        .style("opacity", dd => dd.index === d.index ? 1 : 0.18);

                    if (d.data.country && self.globe && self.isActive) {
                        const categoryColor = color(d.data.umbrella);

                        self.globe.clearHighlights();
                        self.globe.addHighlight(d.data.country, {
                            stroke: categoryColor,
                            fill: categoryColor.replace(')', ', 0.25)').replace('rgb', 'rgba'),
                            lineWidth: 3
                        });

                        self.globe.focusCountry(d.data.country, {
                            scale: 500,
                            duration: 800
                        });
                    }

                    const html = `
                        <strong>${d.data.name}${d.data.year ? ` (${d.data.year})` : ""}</strong><br>
                        Country: ${d.data.country || "—"}<br>
                        INES: ${d.data.ines_level || "—"}<br>
                        Cause: ${d.data.primary_cause || "—"}<br>
                        Category: <strong>${d.data.umbrella}</strong><br>
                        Short-term deaths: ${d.data.deaths_short_term}<br>
                        Long-term est: ${d.data.deaths_long_term_est}
                    `;

                    tooltip.html(html).style("opacity", 1);
                })
                .on("mousemove", function(event, d) { 
                    const pad = 12;
                    let left = event.pageX + pad;
                    let top = event.pageY - pad;

                    const ttRect = bodyTooltip.getBoundingClientRect();
                    if (left + ttRect.width > window.pageXOffset + window.innerWidth) {
                        left = event.pageX - pad - ttRect.width;
                    }
                    if (top < window.pageYOffset) {
                        top = event.pageY + pad;
                    }

                    tooltip.style("left", left + "px")
                           .style("top", top + "px");
                })
                .on("mouseout", function(event, d) {
                    d3.select(groupNode).select("path.wedge")
                        .transition().duration(150)
                        .attr("d", arc);

                    groups.selectAll("path.wedge")
                        .transition().duration(120)
                        .style("opacity", 1);

                    if (self.globe && self.isActive) {
                        self.globe.clearHighlights();
                    }

                    tooltip.style("opacity", 0);
                });
        });

        centerMain.text("Major Nuclear Incidents");
        centerSub.text("Grouped by root cause");
    },

    cleanup() {
        this.isActive = false;
        
        if (this.globe) {
            this.globe.clearHighlights();
        }

        const tooltip = document.querySelector('.he-tooltip');
        if (tooltip) {
            tooltip.style.opacity = '0';
        }
        
        this.globe = null;
    }
};

window.SectionHumanError = SectionHumanError;
