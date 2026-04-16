const SectionNuclearWaste = {
    name: 'Nuclear Waste',

    async render(vizContainer, globe, dataLoader) {
        const root = d3.select(vizContainer)
            .style('position', 'relative');
        root.selectAll('*').remove();

        const container = root
            .append('div')
            .style('padding', '2rem')
            .style('color', '#fff')
            .style('min-height', '100%')
            .style('display', 'flex')
            .style('flex-direction', 'column')
            .style('gap', '1.5rem');

        const subtitle = container.append('div');

        subtitle.append('strong')
            .style('color', '#ff4757')
            .text('Ocean Dumping of Radioactive Waste (1946-1993)');

        subtitle.append('p')
            .style('margin', '0.5rem 0 1rem 0')
            .style('opacity', 0.9)
            .style('font-size', '0.9rem')
            .style('line-height', 1.5)
            .html(`
                Between 1946 and 1993, over <strong>85,000 TBq</strong> (terabecquerels) of radioactive waste was
                deliberately dumped into our oceans by 13 countries. This visualization shows the scale of
                contamination by nation.
            `);

        const tooltip = root.append('div')
            .style('position', 'absolute')
            .style('pointer-events', 'none')
            .style('background', 'rgba(0, 0, 0, 0.85)')
            .style('color', '#fff')
            .style('padding', '0.5rem 0.75rem')
            .style('border-radius', '4px')
            .style('font-size', '0.75rem')
            .style('line-height', 1.4)
            .style('opacity', 0)
            .style('z-index', 9999);

        try {
            const data = await d3.csv('data/ocean_dumping_radioactive_waste.csv');

            const chartContainer = container.append('div')
                .style('background', 'rgba(0, 0, 0, 0.3)')
                .style('padding', '1.5rem')
                .style('border-radius', '8px')
                .style('margin-bottom', '1rem');

            const chartWidth = 600;
            const chartHeight = 400;
            const margin = { top: 20, right: 30, bottom: 100, left: 80 };
            const width = chartWidth - margin.left - margin.right;
            const height = chartHeight - margin.top - margin.bottom;

            const svg = chartContainer
                .append('svg')
                .attr('width', '100%')
                .attr('height', chartHeight)
                .attr('viewBox', `0 0 ${chartWidth} ${chartHeight}`)
                .append('g')
                .attr('transform', `translate(${margin.left},${margin.top})`);

            const sortedData = data
                .map(d => ({
                    ...d,
                    TotalTBq: +d.TotalTBq
                }))
                .sort((a, b) => b.TotalTBq - a.TotalTBq);

            const x = d3.scaleBand()
                .domain(sortedData.map(d => d.Country))
                .range([0, width])
                .padding(0.2);

            const maxValue = d3.max(sortedData, d => d.TotalTBq);

            const y = d3.scaleLog()
                .domain([0.1, maxValue * 1.2])
                .range([height, 0])
                .nice();

            const colorScale = d3.scaleSequential()
                .domain([0, maxValue])
                .interpolator(d3.interpolateRgb('#ff6b6b', '#c92a2a'));

            svg.append('g')
                .attr('transform', `translate(0,${height})`)
                .call(d3.axisBottom(x))
                .selectAll('text')
                .attr('transform', 'rotate(-45)')
                .style('text-anchor', 'end')
                .style('font-size', '11px')
                .style('fill', '#fff');

            svg.append('g')
                .call(d3.axisLeft(y).ticks(5, ",.0f"))
                .style('font-size', '11px')
                .selectAll('text')
                .style('fill', '#fff');

            svg.append('text')
                .attr('transform', 'rotate(-90)')
                .attr('y', 0 - margin.left + 15)
                .attr('x', 0 - (height / 2))
                .attr('dy', '1em')
                .style('text-anchor', 'middle')
                .style('fill', '#fff')
                .style('font-size', '12px')
                .text('Radioactive Waste Dumped (TBq)');

            const bars = svg.selectAll('.bar')
                .data(sortedData)
                .enter()
                .append('rect')
                .attr('class', 'bar')
                .attr('x', d => x(d.Country))
                .attr('width', x.bandwidth())
                .attr('y', height)
                .attr('height', 0)
                .attr('fill', d => colorScale(d.TotalTBq))
                .attr('opacity', 0.8)
                .style('cursor', 'pointer');

            bars.transition()
                .duration(1000)
                .delay((d, i) => i * 50)
                .attr('y', d => y(Math.max(d.TotalTBq, 0.1)))
                .attr('height', d => height - y(Math.max(d.TotalTBq, 0.1)));

            bars.on('mouseenter', function(event, d) {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr('opacity', 1);

                tooltip
                    .style('opacity', 1)
                    .html(`
                        <strong>${d.Country}</strong><br/>
                        Total: ${d.TotalTBq.toLocaleString()} TBq<br/>
                        Period: ${d.Period}
                    `);
            })
            .on('mousemove', function(event, d) {
                const [xPos, yPos] = d3.pointer(event, root.node());
                tooltip
                    .style('left', (xPos + 12) + 'px')
                    .style('top', (yPos + 12) + 'px');
            })
            .on('mouseleave', function() {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr('opacity', 0.8);

                tooltip
                    .transition()
                    .duration(200)
                    .style('opacity', 0);
            });

            svg.selectAll('.label')
                .data(sortedData.slice(0, 5))
                .enter()
                .append('text')
                .attr('class', 'label')
                .attr('x', d => x(d.Country) + x.bandwidth() / 2)
                .attr('y', d => y(Math.max(d.TotalTBq, 0.1)) - 5)
                .attr('text-anchor', 'middle')
                .style('fill', '#fff')
                .style('font-size', '10px')
                .style('font-weight', 'bold')
                .style('opacity', 0)
                .text(d =>
                    d.TotalTBq >= 1000
                        ? `${(d.TotalTBq / 1000).toFixed(1)}k`
                        : d.TotalTBq.toFixed(1)
                )
                .transition()
                .duration(1000)
                .delay((d, i) => i * 50 + 500)
                .style('opacity', 1);

            const totalDumped = d3.sum(sortedData, d => d.TotalTBq);

            const insights = container.append('div')
                .style('background', 'rgba(255, 71, 87, 0.1)')
                .style('border-left', '3px solid var(--against-red)')
                .style('padding', '1rem')
                .style('border-radius', '4px')
                .style('margin-bottom', '1rem');

            insights.append('strong')
                .style('color', 'var(--against-red)')
                .style('display', 'block')
                .style('margin-bottom', '0.5rem')
                .text('Key Findings:');

            const ul = insights.append('ul')
                .style('margin', '0')
                .style('padding-left', '1.5rem')
                .style('line-height', 1.8)
                .style('font-size', '0.9rem');

            ul.append('li').html(
                `<strong>${totalDumped.toLocaleString()} TBq</strong> total radioactive waste dumped`
            );
            ul.append('li').html(
                `<strong>Soviet Union & UK</strong> account for 87% of all ocean dumping`
            );
            ul.append('li').html(
                `<strong>38,369 TBq</strong> dumped in the Arctic alone`
            );

        } catch (error) {
            container.append('div')
                .text('Unable to load ocean dumping data visualization')
                .style('color', 'var(--against-red)')
                .style('padding', '1rem');
        }

    }
};

window.SectionNuclearWaste = SectionNuclearWaste;
