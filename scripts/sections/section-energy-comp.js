const SectionEnergyComp = {
    name: "Nuclear Energy Gen Comparision",

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = "";

        const wrapper = document.createElement("div");
        wrapper.style.cssText = `
            width: 100%;
            min-height: 100vh;
            position: relative;
            overflow: visible;
            display: flex;
            justify-content: center;
            align-items: center;
        `;


        const chartDiv = document.createElement("div");
        chartDiv.id = "ShowNuclearGenVsOther";
        chartDiv.style.position = "relative";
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
        const data = raw
            .map(d => {
                for (let key in d) if (key !== "Region") d[key] = +d[key] || 0;
                d.Total = d.Oil + d["Natural Gas"] + d.Coal + d.Nuclear + d.Hydro + d.Renewables;
                return d;
            })
            .filter(d => !String(d.Region).toLowerCase().includes("total"));

        drawBubbleChart(chartDiv, tooltip, data);

    }
};

window.SectionEnergyComp = SectionEnergyComp;

function drawBubbleChart(container, tooltip, data) {

    const width = 1200, height = 900;

    const energyColors = {
        "Oil": "#a67c52",
        "Natural Gas": "#4f6d9c",
        "Coal": "#9c4f4f",
        "Nuclear": "#4f9c8c",
        "Hydro": "#4f7d4f",
        "Renewables": "#a69a4f"
    };

    const innerKeys = ["Oil", "Natural Gas", "Coal", "Hydro", "Renewables"];

    const svg = d3.select(container)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "transparent");

    const g = svg.append("g");
    const zoom = d3.zoom().scaleExtent([0.5, 3])
        .on("zoom", (event) => {
            g.attr("transform", event.transform);
        });

svg.call(
    zoom.filter(event => event.type !== "wheel")
);

svg.call(
    zoom.transform,
    d3.zoomIdentity
        .translate(width / 2 + 50, height / 2 + 80)
        .scale(1.6)
        .translate(-width / 2, -height / 2)
);




    svg.on("mousedown.zoom", null);

    const nodes = data.map(d => ({
        ...d,
        radius: Math.max(12, Math.sqrt(d.Nuclear) * 12 + 10)
    }));

    const sim = d3.forceSimulation(nodes)
        .force("x", d3.forceX(width / 2).strength(0.06))
        .force("y", d3.forceY(height / 2).strength(0.06))
        .force("collide", d3.forceCollide(d => d.radius + 8))
        .on("tick", () => {
    nodes.forEach(d => {
        d.x = Math.max(d.radius, Math.min(width - d.radius, d.x));
        d.y = Math.max(d.radius, Math.min(height - d.radius, d.y));
    });

    country.attr("transform", d => `translate(${d.x},${d.y})`);
});

    const drag = d3.drag()
        .on("start", (event, d) => {
            if (!event.active) sim.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
        })
        .on("drag", (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
        })
        .on("end", (event, d) => {
            if (!event.active) sim.alphaTarget(0);
            d.fx = null;
            d.fy = null;
        });


    const country = g.selectAll("g.country")
        .data(nodes)
        .join("g")
        .attr("class", "country")
        .call(drag);
    country.append("circle")
        .attr("class", "main")
        .attr("r", 0)
        .attr("fill", energyColors.Nuclear)
        .on("mousemove", (event, d) => showFullTooltip(event, d))
        .on("mouseleave", hideTooltip)
        .transition().duration(900)
        .attr("r", d => d.radius);

    country.each(function (d) {

        const group = d3.select(this);

        const radiusScale = d3.scaleSqrt()
            .domain([0, d3.max(innerKeys.map(k => d[k])) || 1])
            .range([3, d.radius * 0.42]);

        const angleStep = (2 * Math.PI) / innerKeys.length;

        innerKeys.forEach((key, i) => {

            const value = d[key];
            if (!value) return;

            const r = radiusScale(value);
            const angle = i * angleStep;

            const cx = (d.radius / 2) * Math.cos(angle);
            const cy = (d.radius / 2) * Math.sin(angle);

            group.append("circle")
                .attr("class", "inner")
                .attr("cx", cx)
                .attr("cy", cy)
                .attr("r", 0)
                .attr("fill", energyColors[key])
                .attr("stroke", "#fff")
                .attr("stroke-width", 0.6)
                .on("mousemove", (event) => {
                    tooltip.style("opacity", 1)
                        .style("left", event.clientX + 12 + "px")
                        .style("top", event.clientY + 12 + "px")
                        .html(`
                            <strong>${d.Region}</strong><br><br>
                            <strong>${key}:</strong> ${value} MW (${pct(value, d.Total)}%)
                        `);
                })
                .on("mouseleave", hideTooltip)
                .transition().duration(600)
                .attr("r", r);
        });

        group.append("text")
            .attr("text-anchor", "middle")
            .attr("dy", "0.35em")
            .style("fill", "#fff")
            .style("font-size", Math.min(12, d.radius / 3.2))
            .text(d.Region);
    });


    country.on("mousemove", (event, d) => showFullTooltip(event, d))
        .on("mouseleave", hideTooltip);


    sim.on("tick", () => {
        country.attr("transform", d => `translate(${d.x},${d.y})`);
    });

    const legendLeft = svg.append("g")
        .attr("transform", `translate(0, 440)`)
        .style("pointer-events", "none");

    ["Nuclear", ...innerKeys].forEach((k, i) => {
        const row = legendLeft.append("g")
            .attr("transform", `translate(0, ${i * 22})`);

        row.append("rect")
            .attr("width", 12)
            .attr("height", 12)
            .attr("fill", energyColors[k]);

        row.append("text")
            .attr("x", 18)
            .attr("y", 10)
            .style("fill", "white")
            .style("font-size", "12px")
            .text(k);
    });



    function showFullTooltip(event, d) {
        const bounds = container.getBoundingClientRect();
        tooltip.style("opacity", 1)
            .style("left", (event.clientX - bounds.left + 15) + "px")
            .style("top", (event.clientY - bounds.top + 15) + "px")
            .html(`
                <strong>${d.Region}</strong><br><br>
                Nuclear: ${d.Nuclear} MW (${pct(d.Nuclear, d.Total)}%)<br>
                Oil: ${d.Oil} MW (${pct(d.Oil, d.Total)}%)<br>
                Natural Gas: ${d["Natural Gas"]} MW (${pct(d["Natural Gas"], d.Total)}%)<br>
                Coal: ${d.Coal} MW (${pct(d.Coal, d.Total)}%)<br>
                Hydro: ${d.Hydro} MW (${pct(d.Hydro, d.Total)}%)<br>
                Renewables: ${d.Renewables} MW (${pct(d.Renewables, d.Total)}%)<br><br>
                <strong>Total:</strong> ${d.Total} MW
            `);
    }

    function hideTooltip() {
        tooltip.style("opacity", 0);
    }

    function pct(v, total) {
        return total ? ((v / total) * 100).toFixed(1) : "0.0";
    }
}

