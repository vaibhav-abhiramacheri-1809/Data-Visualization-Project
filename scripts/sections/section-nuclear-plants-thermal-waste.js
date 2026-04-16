const SectionNuclearPlantThermalWaste = {
    name: "Nuclear Plants Thermal Waste",

    async render(vizContainer, globe, dataLoader) {

        vizContainer.innerHTML = "";

        const wrapper = document.createElement("div");
        wrapper.style.cssText = `
            width: 100%;
            height: auto;
            padding: 2rem;
            position: relative;
        `;

        const chartDiv = document.createElement("div");
        chartDiv.id = "NuclearPlantThermalWaste";
        chartDiv.style.position = "relative";
        chartDiv.style.width = "100%";
        chartDiv.style.overflow = "hidden";
        chartDiv.style.transform = "translateX(70px)";

        wrapper.appendChild(chartDiv);
        vizContainer.appendChild(wrapper);

        const tooltip = d3.select(chartDiv)
            .append("div")
            .style("position", "absolute")
            .style("background", "rgba(15,15,25,0.95)")
            .style("color", "#fff")
            .style("padding", "16px 20px")
            .style("border-radius", "12px")
            .style("border", "1px solid rgba(0,230,118,0.3)")
            .style("pointer-events", "none")
            .style("opacity", 0)
            .style("font-size", "14px")
            .style("max-width", "260px")
            .style("box-shadow", "0 20px 60px rgba(0,0,0,0.4)")
            .style("backdrop-filter", "blur(10px)")
            .style("transition", "opacity 0.2s ease");

        const raw = await dataLoader.loadCSV("Nuclear_Plants.csv");

        const filtered = raw
            .filter(d => String(d.Status || "").trim().toLowerCase() === "operating")
            .map(d => ({
                name: d["Project Name"] || d["Unit Name"] || "Unnamed Plant",
                electrical: +d["Reference Net Capacity (MW)"] || 0,
                thermal: +d["Thermal Capacity (MWt)"] || 0
            }))
            .filter(d => d.thermal > 0)
            .sort((a, b) => b.thermal - a.thermal)
            .slice(0, 40);

        await new Promise(resolve => requestAnimationFrame(resolve));

        const margin = { top: 80, right: 40, bottom: 40, left: 240 };
        const minWidth = margin.left + margin.right + 100;
        let width = Math.max(chartDiv.clientWidth, minWidth);

        if (width < minWidth) {
            width = 800;
        }

        const barHeight = 20;
        const height = filtered.length * barHeight + margin.top + margin.bottom;

        const svg = d3.select(chartDiv)
            .append("svg")
            .attr("width", "100%")
            .attr("height", height);

        const maxValue = d3.max(filtered, d => d.thermal);

        const x = d3.scaleLinear()
            .domain([0, maxValue])
            .range([0, width - margin.left - margin.right]);

        const y = d3.scaleBand()
            .domain(filtered.map(d => d.name))
            .range([margin.top, height - margin.bottom])
            .padding(0.22);

        const g = svg.append("g")
            .attr("transform", `translate(${margin.left},0)`);

        g.append("g")
            .attr("class", "grid")
            .call(
                d3.axisBottom(x)
                    .tickSize(height - margin.top - margin.bottom)
                    .tickFormat("")
            )
            .attr("transform", `translate(0,${margin.top})`)
            .selectAll("line")
            .attr("stroke", "rgba(255,255,255,0.04)");
        g.selectAll(".thermal")
            .data(filtered)
            .join("rect")
            .attr("class", "thermal")
            .attr("x", 0)
            .attr("y", d => y(d.name))
            .attr("height", y.bandwidth())
            .attr("rx", 5)
            .attr("width", d => x(d.thermal))
            .style("fill", "rgba(255,60,60,0.8)")
            .style("filter", "drop-shadow(0 0 8px rgba(255,60,60,0.35))")
            .on("mousemove", (event, d) => showTooltip(event, d))
            .on("mouseleave", () => tooltip.style("opacity", 0));
        g.selectAll(".electrical")
            .data(filtered)
            .join("rect")
            .attr("class", "electrical")
            .attr("x", 0)
            .attr("y", d => y(d.name))
            .attr("height", y.bandwidth())
            .attr("rx", 5)
            .attr("width", d => x(d.electrical))
            .style("fill", "rgba(47,128,237,0.85)")
            .style("filter", "drop-shadow(0 0 8px rgba(47,128,237,0.35))")
            .on("mousemove", (event, d) => showTooltip(event, d))
            .on("mouseleave", () => tooltip.style("opacity", 0));

        g.append("g")
            .call(d3.axisLeft(y).tickSize(0).tickPadding(6))
            .attr("class", "y-axis")
            .selectAll("text")
            .attr("fill", "#EEE")
            .style("font-size", "13px");

        const legend = svg.append("g")
            .attr("transform", `translate(${margin.left}, 20)`);

        const legendItems = [
            { color: "rgba(255,60,60,0.9)", label: "Thermal Waste (MWt)" },
            { color: "rgba(47,128,237,0.9)", label: "Electric Output (MWe)" }
        ];

        const legendGroup = legend.selectAll(".legendItem")
            .data(legendItems)
            .enter()
            .append("g")
            .attr("class", "legendItem")
            .attr("transform", (d, i) => `translate(${i * 220}, 0)`);

        legendGroup.append("rect")
            .attr("width", 26)
            .attr("height", 10)
            .attr("rx", 3)
            .attr("fill", d => d.color);

        legendGroup.append("text")
            .attr("x", 36)
            .attr("y", 9)
            .attr("fill", "#fff")
            .style("font-size", "14px")
            .text(d => d.label);

        function showTooltip(event, d) {
            const bounds = chartDiv.getBoundingClientRect();
            tooltip
                .style("opacity", 1)
                .style("left", (event.clientX - bounds.left + 20) + "px")
                .style("top", (event.clientY - bounds.top + 20) + "px")
                .html(`
                    <strong>${d.name}</strong><br><br>
                    <strong>Thermal Waste:</strong> ${d.thermal} MWt<br>
                    <strong>Electric Output:</strong> ${d.electrical} MWe<br>
                    <strong>Ratio:</strong> ${(d.thermal / d.electrical).toFixed(2)}×<br>
                `);
        }
    }
};

window.SectionNuclearPlantThermalWaste = SectionNuclearPlantThermalWaste;
