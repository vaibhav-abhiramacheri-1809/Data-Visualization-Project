const SectionLandUse = {
    name: 'Land Use',

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = '';

        const container = document.createElement('div');
        container.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 2rem;
            padding: 2rem;
            height: 115%;
            overflow-y: auto;
            position: relative;
            margin-top: 150px;
        `;

        const landUseData = await dataLoader.loadCSV('land_use_comparison.csv');

        container.innerHTML = `
            <div style="flex: 1;">
                <h3 style="color: var(--for-green); margin-bottom: 1rem; margin-left: 140px">Land Use Comparison</h3>
                <p style="text-align: center; color: rgba(255,255,255,0.7); font-size: 0.9rem; margin-bottom: 1rem; margin-left: -300px">
                    Area required to generate 1000 MW (Circle area proportional to land area)
                </p>
                <div id="land-use-chart"></div>
            </div>
        `;

        vizContainer.appendChild(container);
        await new Promise(resolve => setTimeout(resolve, 0));

        this.createLandUseChart(landUseData);
    },

    createLandUseChart(data) {
        const container = document.getElementById('land-use-chart');
        if (!container) return;

        const width = Math.min(600, container.clientWidth);
        const height = Math.min(590, 590);
        const centerX = width / 2;
        const centerY = height / 2;

        const svg = d3.select('#land-use-chart')
            .append('svg')
            .attr('width', width)
            .attr('height', height);

        const tooltip = d3.select('#land-use-chart')
            .append('div')
            .style('position', 'absolute')
            .style('background', 'rgba(10, 15, 30, 0.95)')
            .style('border', '0.5px solid #fff')
            .style('color', '#fff')
            .style('padding', '8px 12px')
            .style('border-radius', '9px')
            .style('font-size', '11px')
            .style('pointer-events', 'none')
            .style('opacity', 0)
            .style('z-index', 100)
            .style('box-shadow', '0 0 12px rgba(0,0,0,0.5)');
        const allowedSources = ['Hydro', 'Wind', 'Solar PV', 'Nuclear'];
        const cleanData = data
            .map(d => ({
                energy_source: d.energy_source.trim(),
                land_area_km2: +d.land_area_km2,
                color: d.color || '#aaa'
            }))
            .filter(d => allowedSources.includes(d.energy_source) && !isNaN(d.land_area_km2));
        const hierarchyOrder = ['Hydro', 'Wind', 'Solar PV', 'Nuclear'];
        const sortedData = hierarchyOrder
            .map(key => cleanData.find(d => d.energy_source === key))
            .filter(d => d);

        const maxArea = d3.max(sortedData, d => d.land_area_km2);
        const maxRadius = Math.min(width, height) * 0.42;

        const radiusScale = d3.scaleSqrt()
            .domain([0, maxArea])
            .range([0, maxRadius]);

        const groups = svg.selectAll('.energy-group')
            .data(sortedData)
            .enter()
            .append('g')
            .attr('class', 'energy-group')
            .attr('transform', `translate(${centerX},${centerY})`)
            .style('cursor', 'pointer');
        groups.append('circle')
            .attr('r', 0)
            .attr('fill', d => d3.color(d.color).copy({ opacity: 0.35 }))
            .attr('stroke', 'white')
            .attr('stroke-width', 2)
            .transition()
            .duration(1200)
            .delay((d, i) => i * 350)
            .attr('r', d => radiusScale(d.land_area_km2));
        groups.each(function(d, i) {
            const r = radiusScale(d.land_area_km2);
            const textWidth = Math.min(120, r * 1.5);
            const startAngle = 180 - 30;
            const endAngle = 180 + 30;

            const namePath = `nameArc-${d.energy_source.replace(/\s+/g, '')}`;
            const group = d3.select(this);
            group.append('path')
                .attr('id', namePath)
                .attr('d', describeArc(0, 0, r + 24, startAngle, endAngle))
                .attr('fill', 'none')
                .attr('stroke', 'none');
            group.append('text')
                .append('textPath')
                .attr('href', `#${namePath}`)
                .attr('startOffset', '40%')
                .style('text-anchor', 'middle')
                .style('font-size', '15px')
                .style('font-weight', 'bold')
                .style('fill', d.color)
                .style('text-shadow', '0 0 6px black')
                .style('opacity', 0)
                .text(d.energy_source)
                .transition()
                .duration(800)
                .delay(i * 320 + 900)
                .style('opacity', 1);

            group.on('mouseenter', function(event) {
                tooltip.transition().duration(150).style('opacity', 1);
                tooltip.html(`<strong>${d.energy_source}</strong><br>${d.land_area_km2} km²`);
            }).on('mousemove', function(event) {
                const [mx, my] = d3.pointer(event, container);
                tooltip.style('left', (mx + 10) + 'px').style('top', (my + 10) + 'px');
            }).on('mouseleave', function() {
                tooltip.transition().duration(150).style('opacity', 0);
            });
        });
        svg.append('text')
            .attr('x', centerX)
            .attr('y', 15)
            .attr('text-anchor', 'middle')
            .attr('fill', 'rgba(255,255,255,0.8)')
            .style('font-size', '12px')
            .style('text-shadow', '0 0 4px black')
            .style('opacity', 0)
            .text('Values scale circle area—not radius—to match land requirements')
            .transition()
            .duration(800)
            .delay(1500)
            .style('opacity', 1);
        function describeArc(x, y, radius, startAngle, endAngle) {
            const start = polarToCartesian(x, y, radius, endAngle);
            const end = polarToCartesian(x, y, radius, startAngle);
            const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
            return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y}`;
        }

        function polarToCartesian(cx, cy, r, angleDeg) {
            const rad = (angleDeg - 90) * Math.PI / 180;
            return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
        }
    }
};

window.SectionLandUse = SectionLandUse;
