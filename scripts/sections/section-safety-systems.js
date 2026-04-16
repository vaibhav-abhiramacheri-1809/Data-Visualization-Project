const SectionSafetySystems = {
    name: 'Modern Safety Systems',

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = '';
        const container = document.createElement('div');
        container.style.cssText = `
            display: flex;
            flex-direction: column;
            justify-content: flex-start;
            align-items: center;
            min-height: 100%;
            padding: 1.5rem;
            margin-left: -250px;
        `;

        container.innerHTML = `
            <div style="width: 100%; max-width: 1000px;">
                <h3 style="color: var(--for-green); margin-bottom: 0.5rem; text-align: center; font-size: 28px;">
                    Timeline of Safety Enhancements
                </h3>
                <p style="text-align: center; color: rgba(255,255,255,0.7); font-size: 0.95rem; margin-bottom: 1.5rem;">
                    Evolution of U.S. Nuclear Reactor Safety Systems
                </p>
                <div id="safety-timeline"></div>
            </div>
        `;

        vizContainer.appendChild(container);
        await new Promise(resolve => setTimeout(resolve, 0));
        this.createTimeline();
        return container;
    },

    createTimeline() {
        const timelineData = [
            {
                year: 1980,
                position: 'right',
                title: 'Industry Watchdog',
                description: 'Formation of INPO to accredit training programs, conduct inspections, and ensure excellence beyond regulatory requirements',
                color: '#fbbf24'
            },
            {
                year: 1988,
                position: 'left',
                title: 'Station Blackout Rule',
                description: 'NRC requires plants to withstand loss of all AC power while maintaining core cooling during outage',
                color: '#fb923c'
            },
            {
                year: 1993,
                position: 'right',
                title: 'Training Standards',
                description: 'Systematic Approach to Training ensures personnel have knowledge and qualifications to perform safety functions',
                color: '#ef4444'
            },
            {
                year: 2003,
                position: 'left',
                title: 'Materials Initiative',
                description: 'Strategic oversight program addresses reactor vessel degradation through enhanced inspections and proactive repairs',
                color: '#ec4899'
            },
            {
                year: 2012,
                position: 'right',
                title: 'Post-Fukushima',
                description: 'Site walkdowns verify seismic and flooding protections. FLEX portable equipment ensures backup power and cooling',
                color: '#a855f7'
            },
            {
                year: 2014,
                position: 'left',
                title: 'National Response',
                description: 'Emergency centers in Memphis and Phoenix can deliver backup equipment to any site within 24 hours',
                color: '#3b82f6'
            }
        ];

        const container = document.getElementById('safety-timeline');
        if (!container) return;

        const margin = { top: 20, right: 60, bottom: 20, left: 60 };
        const width = Math.min(950, container.clientWidth) - margin.left - margin.right;
        const height = 750;
        const centerX = width / 2;

        const svg = d3.select('#safety-timeline')
            .append('svg')
            .attr('width', width + margin.left + margin.right)
            .attr('height', height + margin.top + margin.bottom)
            .append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);
        const gradient = svg.append('defs')
            .append('linearGradient')
            .attr('id', 'timeline-gradient')
            .attr('x1', '0%')
            .attr('x2', '0%')
            .attr('y1', '0%')
            .attr('y2', '100%');

        gradient.append('stop')
            .attr('offset', '0%')
            .attr('stop-color', '#fbbf24');

        gradient.append('stop')
            .attr('offset', '20%')
            .attr('stop-color', '#fb923c');

        gradient.append('stop')
            .attr('offset', '40%')
            .attr('stop-color', '#ef4444');

        gradient.append('stop')
            .attr('offset', '60%')
            .attr('stop-color', '#ec4899');

        gradient.append('stop')
            .attr('offset', '80%')
            .attr('stop-color', '#a855f7');

        gradient.append('stop')
            .attr('offset', '100%')
            .attr('stop-color', '#3b82f6');
        const y = d3.scalePoint()
            .domain(timelineData.map(d => d.year))
            .range([60, height - 60])
            .padding(0.2);
        svg.append('line')
            .attr('x1', centerX)
            .attr('x2', centerX)
            .attr('y1', 0)
            .attr('y2', height)
            .attr('stroke', 'rgba(255,255,255,0.15)')
            .attr('stroke-width', 2);
        const timelineLine = svg.append('line')
            .attr('x1', centerX)
            .attr('x2', centerX)
            .attr('y1', 0)
            .attr('y2', 0)
            .attr('stroke', 'url(#timeline-gradient)')
            .attr('stroke-width', 3)
            .attr('stroke-linecap', 'round');
        timelineLine
            .transition()
            .duration(800)
            .ease(d3.easeLinear)
            .attr('y2', height);
        const milestones = svg.selectAll('.milestone')
            .data(timelineData)
            .enter()
            .append('g')
            .attr('class', 'milestone')
            .attr('transform', d => `translate(${centerX},${y(d.year)})`)
            .style('opacity', 0);
        milestones.append('line')
            .attr('class', 'milestone-connector')
            .attr('x1', 0)
            .attr('x2', d => d.position === 'left' ? -60 : 60)
            .attr('y1', 0)
            .attr('y2', 0)
            .attr('stroke', d => d.color)
            .attr('stroke-width', 2)
            .attr('stroke-dasharray', '4,4');
        milestones.append('circle')
            .attr('r', 18)
            .attr('fill', d => d.color)
            .attr('stroke', 'rgba(255,255,255,0.3)')
            .attr('stroke-width', 2)
            .style('filter', 'drop-shadow(0 0 8px rgba(0,0,0,0.5))');
        milestones.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '0.35em')
            .attr('fill', '#0a0e27')
            .attr('font-weight', '700')
            .attr('font-size', '12px')
            .text(d => d.year);
        const contentBoxes = milestones.append('g')
            .attr('class', 'content-box')
            .attr('transform', d => `translate(${d.position === 'left' ? -70 : 70}, 0)`);
        const boxWidth = 260;
        const boxHeight = 100;
        
        contentBoxes.append('rect')
            .attr('x', d => d.position === 'left' ? -boxWidth : 0)
            .attr('y', -boxHeight / 2)
            .attr('width', boxWidth)
            .attr('height', boxHeight)
            .attr('rx', 8)
            .attr('fill', 'rgba(10, 14, 39, 0.95)')
            .attr('stroke', d => d.color)
            .attr('stroke-width', 2);
        contentBoxes.append('text')
            .attr('x', d => d.position === 'left' ? -boxWidth / 2 : boxWidth / 2)
            .attr('y', -28)
            .attr('text-anchor', 'middle')
            .attr('fill', d => d.color)
            .attr('font-weight', '700')
            .attr('font-size', '14px')
            .text(d => d.title);
        contentBoxes.append('foreignObject')
            .attr('x', d => d.position === 'left' ? -boxWidth + 8 : 8)
            .attr('y', -12)
            .attr('width', boxWidth - 16)
            .attr('height', 60)
            .append('xhtml:div')
            .style('color', 'rgba(255,255,255,0.85)')
            .style('font-size', '11.5px')
            .style('line-height', '1.4')
            .style('text-align', 'center')
            .style('padding', '0')
            .style('word-wrap', 'break-word')
            .style('overflow-wrap', 'break-word')
            .style('hyphens', 'auto')
            .html(d => d.description);
        milestones
            .transition()
            .duration(300)
            .delay((d, i) => 400 + i * 100)
            .style('opacity', 1);
        milestones
            .style('cursor', 'pointer')
            .on('mouseenter', function(event, d) {
                const milestone = d3.select(this);
                milestone.select('circle')
                    .transition()
                    .duration(150)
                    .attr('r', 22);
                milestone.select('.content-box')
                    .transition()
                    .duration(150)
                    .attr('transform', function() {
                        const xOffset = d.position === 'left' ? -75 : 75;
                        return `translate(${xOffset}, 0) scale(1.05)`;
                    });
            })
            .on('mouseleave', function(event, d) {
                const milestone = d3.select(this);
                milestone.select('circle')
                    .transition()
                    .duration(150)
                    .attr('r', 18);
                milestone.select('.content-box')
                    .transition()
                    .duration(150)
                    .attr('transform', `translate(${d.position === 'left' ? -70 : 70}, 0) scale(1)`);
            });
    }
};
window.SectionSafetySystems = SectionSafetySystems;