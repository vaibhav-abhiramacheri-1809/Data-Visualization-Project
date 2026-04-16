

const SectionCleanEnergy = {
    name: 'Clean Energy Champion',

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = '';

        const container = document.createElement('div');
        container.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 2rem;
            padding: 2rem;
            height: 100%;
            overflow-y: auto;
            margin-top: 11rem;
            margin-left: -20rem;
        `;

        const legendStyle = document.createElement("style");
        legendStyle.textContent = `
            #energy-mix-chart {
                position: relative;
                display: inline-block;
            }

            .energy-legend {
                position: absolute;
                right: 100px;
                top: -55px;
                background: rgba(15,23,42,0.9);
                border: 1px solid #1f2937;
                padding: 10px 16px;
                min-width: 170px;
                display: flex;
                flex-direction: column;
                gap: 15px;
                font-size: 14px;
                color: #e5e7eb;
                z-index: 10;
                margin-top: 110px;
            }

            .energy-legend-item {
                display: flex;
                align-items: center;
                gap: 6px;
            }

            .energy-legend-square {
                width: 16px;
                height: 16px;
            }
        `;
        document.head.appendChild(legendStyle);

        const energyMixRaw = await dataLoader.loadCSV('france_energy_mix.csv');

        const energyMixRows = energyMixRaw
            .map(d => {
                const vals = Object.values(d);
                const energy_source = vals[0] != null ? String(vals[0]).trim() : null;
                const value = vals[1] != null ? Number(vals[1]) : NaN;
                return { energy_source, value };
            })
            .filter(d => d.energy_source && !isNaN(d.value));

        const totalGeneration = d3.sum(energyMixRows, d => d.value);

        const colorScale = d3.scaleOrdinal()
            .domain(energyMixRows.map(d => d.energy_source))
            .range([
                '#4b5563', 
                '#6b7280', 
                '#9ca3af', 
                '#22c55e', 
                '#10b981', 
                '#a855f7', 
                '#38bdf8', 
                '#facc15', 
                '#0ea5e9', 
                '#6366f1', 
                '#14b8a6', 
                '#e5e7eb'  
            ]);

        const energyMixData = energyMixRows.map(d => ({
            energy_source: d.energy_source,
            value: d.value,
            percentage: (d.value / totalGeneration * 100).toFixed(2),
            color: colorScale(d.energy_source)
        }));

        container.innerHTML = `
            <div style="flex: 1; display: flex; flex-direction: column; align-items: center;">
                <h3 style="color: var(--for-green); margin-bottom: 1rem; text-align: center; width: 100%;">France's Energy Mix</h3>
                <div id="energy-mix-chart" style="position: relative; display: flex; justify-content: center; width: 100%; padding-right: -200px;"></div>
            </div>
        `;

        vizContainer.appendChild(container);

        await new Promise(resolve => setTimeout(resolve, 0));

        this.createEnergyMixPieChart(energyMixData);
    },

    createEnergyMixPieChart(data) {
        const container = document.getElementById('energy-mix-chart');
        if (!container) return;

        const width = Math.min(600, container.clientWidth);
        const height = width;
        const radius = Math.min(width, height) / 2 - 40;

        const svg = d3.select('#energy-mix-chart')
            .append('svg')
            .attr('width', width)
            .attr('height', height)
            .append('g')
            .attr('transform', `translate(${width / 2},${height / 2})`);

        const chartHost = d3.select('#energy-mix-chart');

        chartHost.selectAll('.energy-legend').remove();

        const legend = chartHost.append('div')
            .attr('class', 'energy-legend');

        const items = legend.selectAll('.energy-legend-item')
            .data(data)
            .enter()
            .append('div')
            .attr('class', 'energy-legend-item');

        items.append('span')
            .attr('class', 'energy-legend-square')
            .style('background', d => d.color);

        items.append('span')
            .text(d => d.energy_source);

        const pie = d3.pie()
            .value(d => d.value)
            .sort(null);

        const arc = d3.arc()
            .innerRadius(radius * 0.6)
            .outerRadius(radius);

        const arcHover = d3.arc()
            .innerRadius(radius * 0.6)
            .outerRadius(radius * 1.1);

        const labelThreshold = 5; 

        const arcs = svg.selectAll('arc')
            .data(pie(data))
            .enter()
            .append('g')
            .attr('class', 'arc');

        arcs.append('path')
            .attr('d', arc)
            .attr('fill', d => d.data.color)
            .attr('stroke', 'rgba(255,255,255,0.2)')
            .attr('stroke-width', 2)
            .style('opacity', 0.9)
            .style('cursor', 'pointer')
            .on('mouseover', function(event, d) {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr('d', arcHover)
                    .style('opacity', 1);

                const tooltip = d3.select('body')
                    .append('div')
                    .attr('class', 'chart-tooltip')
                    .style('position', 'absolute')
                    .style('z-index', '9999')
                    .style('background', 'rgba(0,0,0,0.9)')
                    .style('color', 'white')
                    .style('padding', '8px 10px')
                    .style('border-radius', '4px')
                    .style('pointer-events', 'none')
                    .style('font-size', '12px')
                    .html(`
                        <strong>${d.data.energy_source}</strong><br/>
                        ${d.data.percentage}% of generation
                    `)
                    .style('left', (event.pageX + 10) + 'px')
                    .style('top', (event.pageY - 10) + 'px');
            })
            .on('mousemove', function(event) {
                d3.selectAll('.chart-tooltip')
                    .style('left', (event.pageX + 10) + 'px')
                    .style('top', (event.pageY - 10) + 'px');
            })
            .on('mouseout', function() {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr('d', arc)
                    .style('opacity', 0.9);

                d3.selectAll('.chart-tooltip').remove();
            });

        arcs.filter(d => d.data.percentage >= labelThreshold)
            .append('text')
            .attr('transform', d => `translate(${arc.centroid(d)})`)
            .attr('text-anchor', 'middle')
            .attr('fill', 'white')
            .style('font-size', '14px')
            .style('font-weight', 'bold')
            .style('pointer-events', 'none')
            .each(function(d) {
                const el = d3.select(this);
                el.append('tspan')
                    .attr('x', 0)
                    .attr('dy', '-0.2em')
                    .text(d.data.energy_source);
                el.append('tspan')
                    .attr('x', 0)
                    .attr('dy', '1.2em')
                    .text(`${d.data.percentage}%`);
            });
    },

};

window.SectionCleanEnergy = SectionCleanEnergy;
