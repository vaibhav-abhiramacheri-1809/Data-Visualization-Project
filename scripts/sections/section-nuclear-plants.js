const SectionNuclearPlant = {
    name: "Nuclear Plants mapping",

    async render(vizContainer, globe, dataLoader) {

        vizContainer.innerHTML = "";

        const chartDiv = document.createElement("div");
        chartDiv.id = "NuclearPlantMap";
        chartDiv.style.cssText = `
            width: 100%;
            max-width: 900px;
            margin: 0 auto;
            position: relative;
            background: #000;
            border-radius: 12px;
            padding: 24px 32px;
            transform: translate(50px, 60px);
        `;
        vizContainer.appendChild(chartDiv);

        const tooltip = d3.select(chartDiv)
            .append("div")
            .attr("class", "energy-tooltip")
            .style("position", "absolute")
            .style("background", "rgba(10, 10, 15, 0.95)")
            .style("color", "#fff")
            .style("padding", "12px 15px")
            .style("border-radius", "8px")
            .style("border", "1px solid rgba(0, 230, 118, 0.3)")
            .style("pointer-events", "none")
            .style("opacity", 0);

        const raw = await dataLoader.loadCSV("Nuclear_Plants.csv");

        const data = raw
            .filter(d => d.Latitude && d.Longitude)
            .map(d => {
                const lat = +d.Latitude;
                const lon = +d.Longitude;
                const status = String(d.Status || "").trim().toLowerCase();


                return {
                    ...d,
                    latitude: lat,
                    longitude: lon,
                    group: status === "operating" ? "Operational" : "Non-Operational"
                };
            })
            .filter(d => !isNaN(d.latitude) && !isNaN(d.longitude));

        const width = chartDiv.clientWidth;
        const height = width * 0.55;

        const svg = d3.select(chartDiv)
            .append("svg")
            .attr("width", width)
            .attr("height", height);

        const projection = d3.geoNaturalEarth1()
            .scale(width / 6.3)
            .translate([width / 2, height / 1.8]);

        const path = d3.geoPath(projection);

        const world = await d3.json("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json");
        const countries = topojson.feature(world, world.objects.countries);

        svg.selectAll("path.country")
            .data(countries.features)
            .join("path")
            .attr("d", path)
            .attr("fill", "#2c2c2c")
            .attr("stroke", "#4f4f4f")
            .attr("stroke-width", 0.4);

        const statusColors = {
            "Operational": "#00e676",
            "Non-Operational": "#ff1744"
        };

        svg.append("g")
            .selectAll("circle")
            .data(data)
            .join("circle")
            .attr("cx", d => projection([d.longitude, d.latitude])[0])
            .attr("cy", d => projection([d.longitude, d.latitude])[1])
            .attr("r", 4)
            .attr("fill", d => statusColors[d.group])
            .attr("opacity", 0.85)
            .style("cursor", "pointer")
            .on("mousemove", function (event, d) {
                const bounds = chartDiv.getBoundingClientRect();
                tooltip.style("opacity", 1)
                    .style("left", `${event.clientX - bounds.left + 15}px`)
                    .style("top", `${event.clientY - bounds.top + 15}px`)
                    .html(`
                        <strong>${d["Project Name"]}</strong><br>
                        <strong>Country:</strong> ${d["Country/Area"]}<br>
                        <strong>Status:</strong> ${d.group}<br>
                        <strong>Thermal:</strong> ${d["Thermal Capacity (MWt)"] || "N/A"} MWt<br>
                        <strong>Electrical:</strong> ${d["Capacity (MW)"] || "N/A"} MWe
                    `);
            })
            .on("mouseleave", () => tooltip.style("opacity", 0));

        const legend = d3.select(chartDiv)
            .append("div")
            .style("margin-top", "20px")
            .style("display", "flex")
            .style("gap", "20px")
            .style("justify-content", "center")
            .style("width", "100%")
            .style("transform", "translateX(40px)");

        ["Operational", "Non-Operational"].forEach(key => {
            const item = legend.append("div")
                .style("display", "flex")
                .style("align-items", "center");

            item.append("div")
                .style("width", "12px")
                .style("height", "12px")
                .style("background", statusColors[key])
                .style("border-radius", "50%");

            item.append("span")
                .style("color", "#fff")
                .text(key);
        });

    }
};

window.SectionNuclearPlant = SectionNuclearPlant;
