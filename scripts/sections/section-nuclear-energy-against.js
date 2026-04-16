const SectionEnergyAgainst = {
    name: "Nuclear vs Non-Nuclear — AGAINST",

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = "";

        const wrapper = document.createElement("div");
        wrapper.style.cssText = `
            width: 100%;
            height: 100%;
            padding: 2rem;
            position: relative;
        `;

        const chartDiv = document.createElement("div");
        chartDiv.id = "NuclearGenComp";
        chartDiv.style.position = "relative";
    chartDiv.style.transform = "translateX(-100px)";
        wrapper.appendChild(chartDiv);
        vizContainer.appendChild(wrapper);

        const tooltip = d3.select(chartDiv)
            .append("div")
            .attr("class", "energy-tooltip")
            .style("position", "absolute")
            .style("background", "rgba(10, 10, 15, 0.95)")
            .style("color", "#fff")
            .style("padding", "16px 20px")
            .style("border-radius", "12px")
            .style("border", "1px solid rgba(0, 230, 118, 0.3)")
            .style("pointer-events", "none")
            .style("opacity", 0)
            .style("font-size", "14px")
            .style("max-width", "260px")
            .style("box-shadow", "0 20px 60px rgba(0, 0, 0, 0.5)")
            .style("z-index", 1000)
            .style("backdrop-filter", "blur(10px)")
            .style("transition", "opacity 0.2s ease");

        const raw = await d3.csv("data/Country_Energy.csv");

        const data = raw.map(d => {
            for (let key in d) if (key !== "Region") d[key] = +d[key] || 0;

            d.TotalNonNuclear = 
                d.Oil + d["Natural Gas"] + d.Coal + d.Hydro + d.Renewables;

            return d;
        })
        .filter(d => !String(d.Region).toLowerCase().includes("total"));

        drawDivergingChart(chartDiv, tooltip, data);
    }
};

window.SectionEnergyAgainst = SectionEnergyAgainst;


function drawDivergingChart(container, tooltip, data) {

    const width = 1000;
    const height = 900;
    const margin = { 
        top: 60, 
        right: 180,
        bottom: 100, 
        left: 200
    };

    const energyColors = {
        "Nuclear": "#4f9c8c",
        "Oil": "#a67c52",
        "Natural Gas": "#4f6d9c",
        "Coal": "#9c4f4f",
        "Hydro": "#4f7d4f",
        "Renewables": "#a69a4f"
    };

    const nonNuclearKeys = ["Oil", "Natural Gas", "Coal", "Hydro", "Renewables"];

    const svg = d3.select(container)
        .append("svg")
        .attr("width", width)
        .attr("height", height);

    const g = svg.append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const y = d3.scaleBand()
        .domain(data.map(d => d.Region))
        .range([0, height - margin.top - margin.bottom])
        .padding(0.2);

    const maxLeft = d3.max(data, d => d.Nuclear);
    const maxRight = d3.max(data, d => d.TotalNonNuclear);

    const x = d3.scaleLinear()
        .domain([-maxLeft, maxRight])
        .range([0, width - margin.left - margin.right]);

    g.append("g").call(d3.axisLeft(y).tickSize(0));
    g.append("g").call(d3.axisTop(x));

    const rows = g.selectAll(".row")
        .data(data)
        .join("g")
        .attr("transform", d => `translate(0, ${y(d.Region)})`);

  
    rows.append("rect")
        .attr("height", y.bandwidth())
        .attr("fill", energyColors.Nuclear)
        .attr("x", x(0))
        .attr("width", 0)
        .on("mousemove", (event, d) => showFullTooltip(event, d))
        .on("mouseleave", hideTooltip)
        .transition().duration(600)
        .attr("x", d => x(-d.Nuclear))
        .attr("width", d => x(0) - x(-d.Nuclear));

    rows.each(function (d) {
        let start = 0;
        const group = d3.select(this);

        nonNuclearKeys.forEach(key => {
            const val = d[key];
            if (!val) return;

            const xStart = x(start);
            const xEnd = x(start + val);

            group.append("rect")
                .attr("height", y.bandwidth())
                .attr("y", 0)
                .attr("x", x(0))
                .attr("width", 0)
                .attr("fill", energyColors[key])
                .on("mousemove", (event) => showFullTooltip(event, d))
                .on("mouseleave", hideTooltip)
                .transition().duration(600)
                .attr("x", xStart)
                .attr("width", xEnd - xStart);

            start += val;
        });
    });

    const legendRight = svg.append("g")
        .attr("transform", `translate(${width - 160}, 120)`)
        .style("pointer-events", "none");

    ["Nuclear", ...nonNuclearKeys].forEach((k, i) => {
        const row = legendRight.append("g")
            .attr("transform", `translate(0, ${i * 22})`);

        row.append("rect")
            .attr("width", 14)
            .attr("height", 14)
            .attr("fill", energyColors[k]);

        row.append("text")
            .attr("x", 20)
            .attr("y", 12)
            .style("fill", "white")
            .style("font-size", "13px")
            .text(k);
    });

    function showFullTooltip(event, d) {
        const bounds = container.getBoundingClientRect();

        tooltip.style("opacity", 1)
            .style("left", (event.clientX - bounds.left + 15) + "px")
            .style("top",  (event.clientY - bounds.top + 15) + "px")
            .html(`
                <strong>${d.Region}</strong><br><br>

                <strong>Nuclear:</strong> ${d.Nuclear} MW<br>

                <strong>Oil:</strong> ${d.Oil} MW<br>
                <strong>Natural Gas:</strong> ${d["Natural Gas"]} MW<br>
                <strong>Coal:</strong> ${d.Coal} MW<br>
                <strong>Hydro:</strong> ${d.Hydro} MW<br>
                <strong>Renewables:</strong> ${d.Renewables} MW<br><br>

                <strong>Total Non-Nuclear:</strong> ${d.TotalNonNuclear} MW
            `);
    }

    function hideTooltip() {
        tooltip.style("opacity", 0);
    }
}