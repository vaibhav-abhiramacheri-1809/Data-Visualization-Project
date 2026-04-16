const SectionBaseload = {
    name: 'Baseload Reliability',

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
            margin-top: 220px;
        `;
        const rawData = await dataLoader.loadCSV('capacity_factors.csv');
        const sources = [
            { key: 'Nuclear', color: '#22c55e' },
            { key: 'Geothermal', color: '#6366f1' },
            { key: 'Other Fossil Gas', color: '#a855f7' },
            { key: 'Other Biomass', color: '#10b981' },
            { key: 'Wood', color: '#8b5cf6' },
            { key: 'Hydroelectric', color: '#3b82f6' },
            { key: 'Wind', color: '#06b6d4' },
            { key: 'Solar Thermal', color: '#f59e0b' },
            { key: 'Solar PV', color: '#fbbf24' }
        ];
        const capacityData = sources.map(source => {
            const values = rawData.map(row => parseFloat(row[source.key])).filter(v => !isNaN(v));
            const avg = d3.mean(values) || 0;
            return {
                name: source.key,
                value: +avg.toFixed(1),
                hours_per_day: (avg * 24 / 100).toFixed(1),
                color: source.color
            };
        }).sort((a,b)=>b.value - a.value);
        container.innerHTML = `
            <div style="flex: 1;">
                <h3 style="color: var(--for-green); margin-bottom: 1rem; text-align: center;">
                    Capacity Factor Comparison (2015-2024 Average)
                </h3>
                <p style="text-align: center; color: rgba(255,255,255,0.7); font-size: 0.9rem; margin-bottom: 1rem;">
                    Hours per day of equivalent full power operation
                </p>
                <div id="treemap-container" style="position: relative; width: 100%; height: 400px; transform: (40px, 30px);"></div>
            </div>
        `;

        vizContainer.appendChild(container);
        await new Promise(resolve => setTimeout(resolve, 0));
        this.createTreemap(capacityData);
    },

    createTreemap(data) {
        const container = d3.select('#treemap-container');
        const width = container.node().clientWidth;
        const height = container.node().clientHeight;

        const tooltip = d3.select('.tooltip');

        const root = d3.hierarchy({children: data})
            .sum(d => d.value);

        d3.treemap()
            .size([width, height])
            .padding(4)
            .tile(d3.treemapSquarify)(root);

        const nodes = container.selectAll('.node')
            .data(root.leaves(), d => d.data.name);

        nodes.join(
            enter => enter.append('div')
                .attr('class','node')
                .style('position','absolute')
                .style('left', d => d.x0 + 'px')
                .style('top', d => d.y0 + 'px')
                .style('width', d => (d.x1 - d.x0) + 'px')
                .style('height', d => (d.y1 - d.y0) + 'px')
                .style('background', d => d3.color(d.data.color).copy({opacity:0.68}))
                .style('border','1px solid rgba(255,255,255,0.2)')
                .style('border-radius','4px')
                .style('color','white')
                .style('display','flex')
                .style('flex-direction','column')
                .style('align-items','center')
                .style('justify-content','center')
                .style('text-align','center')
                .style('font-size','14px')
                .style('cursor','default')
                .html(d => `<div style="font-weight:bold; font-size:14px;">${d.data.name}</div>
                            <div style="font-size:12px; opacity:0.8;">${d.data.hours_per_day}h/day</div>`)
                .on('mouseover', (event,d)=>{
                    tooltip.style('opacity',1)
                        .html(`<strong>${d.data.name}</strong><br/>Avg: ${d.data.value}%<br/>${d.data.hours_per_day}h/day`)
                        .style('left', (event.pageX+10)+'px')
                        .style('top', (event.pageY+10)+'px');
                })
                .on('mousemove', (event)=>{
                    tooltip.style('left',(event.pageX+10)+'px')
                        .style('top',(event.pageY+10)+'px');
                })
                .on('mouseout', ()=>{
                    tooltip.style('opacity',0);
                }),
            update => update.transition().duration(800)
                .style('left', d => d.x0 + 'px')
                .style('top', d => d.y0 + 'px')
                .style('width', d => (d.x1 - d.x0) + 'px')
                .style('height', d => (d.y1 - d.y0) + 'px')
        );
    }
};

window.SectionBaseload = SectionBaseload;
