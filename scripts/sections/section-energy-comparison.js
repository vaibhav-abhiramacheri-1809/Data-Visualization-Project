const SectionEnergyComparison = {
    name: 'Energy Comparison',

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = '';

        const stickyViz = vizContainer.closest('.sticky-viz');
        const width = Math.max(stickyViz?.clientWidth || vizContainer.clientWidth || window.innerWidth * 0.5, 400);
        const height = Math.max(stickyViz?.clientHeight || vizContainer.clientHeight || window.innerHeight, 400);
        const centerX = width / 2;
        const centerY = height / 2 - 30;
        const energyData = [
            { id: 'gas', label: 'Natural Gas', shortLabel: 'Gas', value: 1, color: '#64B5F6', darkColor: '#1565C0', unit: '17,000 cu ft', metric: '481 m³', description: 'Requires massive volume storage and transportation infrastructure' },
            { id: 'coal', label: 'Coal', shortLabel: 'Coal', value: 5, color: '#78909C', darkColor: '#37474F', unit: '1 Ton of Coal', metric: '907 kg', description: 'Dense but requires significant mining and transportation' },
            { id: 'oil', label: 'Oil', shortLabel: 'Oil', value: 10, color: '#FFB74D', darkColor: '#E65100', unit: '149 Gallons of Oil', metric: '≈564 liters (~3.5 barrels)', description: 'Higher energy density but finite resource with geopolitical implications' },
            { id: 'uranium', label: 'Uranium', shortLabel: 'U-235', value: 1000, color: '#00E676', darkColor: '#00C853', unit: '1 Pellet', metric: '7 grams', description: 'Extraordinary energy density through nuclear fission - powers homes for months' }
        ];
        let loadedSVGs = {};
        try {
            const [uranium, oil, coal, gas] = await Promise.all(
                ['uranium', 'oil', 'coal', 'gas'].map(name => d3.xml(`assets/${name}.svg`))
            );
            loadedSVGs = { uranium, oil, coal, gas };
        } catch {
        }

        const svg = d3.select(vizContainer)
            .append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', `0 0 ${width} ${height}`)
            .style('overflow', 'visible');

        const defs = svg.append('defs');
        const glow = defs.append('filter').attr('id', 'energyGlow')
            .attr('x', '-100%').attr('y', '-100%').attr('width', '300%').attr('height', '300%');
        glow.append('feGaussianBlur').attr('stdDeviation', '4').attr('result', 'coloredBlur');
        const merge = glow.append('feMerge');
        merge.append('feMergeNode').attr('in', 'coloredBlur');
        merge.append('feMergeNode').attr('in', 'SourceGraphic');

        energyData.forEach(d => {
            const radial = defs.append('radialGradient').attr('id', `gradient-${d.id}`).attr('cx', '30%').attr('cy', '30%');
            radial.append('stop').attr('offset', '0%').attr('stop-color', d.color);
            radial.append('stop').attr('offset', '100%').attr('stop-color', d.darkColor);

            const linear = defs.append('linearGradient').attr('id', `barGradient-${d.id}`);
            linear.append('stop').attr('offset', '0%').attr('stop-color', d.darkColor);
            linear.append('stop').attr('offset', '100%').attr('stop-color', d.color);
        });

        function appendSVG(group, xmlData, w, h, color) {
            if (!xmlData?.documentElement) {
                group.append('rect')
                    .attr('width', w)
                    .attr('height', h)
                    .attr('x', -w / 2)
                    .attr('y', -h / 2)
                    .attr('fill', color || '#888')
                    .attr('rx', 5);
                return;
            }
            const node = document.importNode(xmlData.documentElement, true);
            const d3Node = d3.select(node)
                .attr('width', w)
                .attr('height', h)
                .attr('x', -w / 2)
                .attr('y', -h / 2);
            if (color) {
                d3Node.selectAll('path, rect, circle, polygon, ellipse')
                    .attr('fill', color)
                    .attr('stroke', 'none');
            }
            group.node().appendChild(node);
        }

        function createGroup(className, visible = false) {
            return svg.append('g')
                .attr('class', `viz-group ${className}`)
                .attr('transform', `translate(${centerX}, ${centerY})`)
                .attr('opacity', visible ? 1 : 0)
                .style('opacity', visible ? 1 : 0)
                .style('visibility', visible ? 'visible' : 'hidden');
        }

        const uraniumIntroGroup = createGroup('uranium-intro', true);
        const pulseCircle = uraniumIntroGroup.append('circle')
            .attr('r', 80)
            .attr('fill', 'none')
            .attr('stroke', '#00E676')
            .attr('stroke-width', 2)
            .attr('opacity', 0.3);

        (function animatePulse() {
            pulseCircle
                .attr('r', 60)
                .attr('opacity', 0.5)
                .transition()
                .duration(2000)
                .ease(d3.easeSinInOut)
                .attr('r', 120)
                .attr('opacity', 0)
                .on('end', animatePulse);
        })();

        const uraniumIcon = uraniumIntroGroup.append('g').attr('filter', 'url(#energyGlow)');
        appendSVG(uraniumIcon, loadedSVGs.uranium, 80, 100, '#00E676');

        const labels = [
            { y: 90, text: '1 Uranium Pellet', fill: 'white', size: 24, weight: 'bold' },
            { y: 120, text: 'Just 7 grams', fill: '#00E676', size: 18, weight: '500' },
            { y: 150, text: 'Contains the energy equivalent of...', fill: 'rgba(255,255,255,0.6)', size: 14 }
        ];
        labels.forEach(l =>
            uraniumIntroGroup.append('text')
                .attr('y', l.y)
                .attr('text-anchor', 'middle')
                .attr('fill', l.fill)
                .attr('font-size', `${l.size}px`)
                .attr('font-weight', l.weight || 'normal')
                .text(l.text)
        );

        const fossilGroups = {};
        const iconConfigs = {
            oil: { count: 3, w: 50, h: 70, spacing: 60 },
            coal: { count: 1, w: 140, h: 100 },
            gas: { count: 1, w: 160, h: 120 }
        };

        energyData.filter(d => d.id !== 'uranium').forEach(fuel => {
            const group = createGroup(`fossil-${fuel.id}`);
            fossilGroups[fuel.id] = group;

            group.append('circle')
                .attr('r', 150)
                .attr('fill', `url(#gradient-${fuel.id})`)
                .attr('opacity', 0.1);

            const iconContainer = group.append('g');
            const cfg = iconConfigs[fuel.id];

            if (fuel.id === 'oil') {
                for (let j = 0; j < cfg.count; j++) {
                    const g = iconContainer.append('g')
                        .attr('transform', `translate(${(j - 1) * cfg.spacing}, 0)`);
                    appendSVG(g, loadedSVGs.oil, cfg.w, cfg.h, fuel.color);
                }
            } else {
                appendSVG(iconContainer, loadedSVGs[fuel.id], cfg.w, cfg.h, fuel.color);
            }

            group.append('text')
                .attr('y', 100)
                .attr('text-anchor', 'middle')
                .attr('fill', 'white')
                .attr('font-size', '28px')
                .attr('font-weight', 'bold')
                .text(fuel.unit);

            group.append('text')
                .attr('y', 130)
                .attr('text-anchor', 'middle')
                .attr('fill', fuel.color)
                .attr('font-size', '20px')
                .attr('font-weight', '500')
                .text(`of ${fuel.label}`);
        });

        const radialGroup = createGroup('radial-chart');
        radialGroup.attr('transform', `translate(${centerX}, ${centerY + 20})`);

        const maxRadius = Math.min(width, height) * 0.35;
        const innerRadius = 60;
        const radiusScale = d3.scaleLog().domain([1, 1000]).range([innerRadius, maxRadius]);
        const arcGenerator = d3.arc().innerRadius(innerRadius).cornerRadius(4);
        const anglePerItem = (Math.PI * 1.5) / energyData.length;
        const startAngle = -Math.PI * 0.75;

        [1, 10, 100, 1000].forEach(val => {
            radialGroup.append('circle')
                .attr('r', radiusScale(val))
                .attr('fill', 'none')
                .attr('stroke', 'rgba(255,255,255,0.1)')
                .attr('stroke-dasharray', val === 1000 ? 'none' : '4,4');
            radialGroup.append('text')
                .attr('x', 5)
                .attr('y', -radiusScale(val) - 5)
                .attr('fill', 'rgba(255,255,255,0.4)')
                .attr('font-size', '11px')
                .text(`${val}x`);
        });

        const barsGroup = radialGroup.append('g').attr('class', 'bars');

        energyData.forEach((d, i) => {
            const angle = startAngle + i * anglePerItem + anglePerItem * 0.1;
            const endAngle = angle + anglePerItem * 0.8;

            const barGroup = barsGroup.append('g')
                .attr('class', `bar-group bar-${d.id}`)
                .style('cursor', 'pointer')
                .datum({ ...d, angle, endAngle });

            barGroup.append('path')
                .attr('class', 'bar-bg')
                .attr('d', arcGenerator({ innerRadius, outerRadius: maxRadius, startAngle: angle, endAngle }))
                .attr('fill', 'rgba(255,255,255,0.05)');

            barGroup.append('path')
                .attr('class', 'bar-main')
                .attr('d', arcGenerator({ innerRadius, outerRadius: innerRadius, startAngle: angle, endAngle }))
                .attr('fill', `url(#barGradient-${d.id})`)
                .attr('stroke', d.color)
                .attr('stroke-width', 1)
                .attr('opacity', 0.9);

            const labelAngle = (angle + endAngle) / 2 - Math.PI / 2;
            const labelRadius = Math.max(radiusScale(d.value) + 30, innerRadius + 40);

            const labelGroup = barGroup.append('g')
                .attr('class', 'bar-label')
                .attr('transform', `translate(${Math.cos(labelAngle) * labelRadius}, ${Math.sin(labelAngle) * labelRadius})`)
                .attr('opacity', 0);

            const badgeW = d.id === 'uranium' ? 70 : 50;
            labelGroup.append('rect')
                .attr('x', -badgeW / 2)
                .attr('y', -12)
                .attr('width', badgeW)
                .attr('height', 24)
                .attr('rx', 12)
                .attr('fill', d.id === 'uranium' ? d.color : 'rgba(0,0,0,0.7)')
                .attr('stroke', d.color);
            labelGroup.append('text')
                .attr('text-anchor', 'middle')
                .attr('dy', '0.35em')
                .attr('fill', d.id === 'uranium' ? '#000' : d.color)
                .attr('font-size', '14px')
                .attr('font-weight', 'bold')
                .text(`${d.value}x`);
            labelGroup.append('text')
                .attr('y', 30)
                .attr('text-anchor', 'middle')
                .attr('fill', 'white')
                .attr('font-size', '13px')
                .attr('font-weight', '500')
                .text(d.shortLabel);
        });

        const center = radialGroup.append('g');
        center.append('circle')
            .attr('r', innerRadius - 5)
            .attr('fill', 'rgba(0, 230, 118, 0.1)')
            .attr('stroke', '#00E676')
            .attr('stroke-width', 2);
        center.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '-0.5em')
            .attr('fill', '#00E676')
            .attr('font-size', '24px')
            .attr('font-weight', 'bold')
            .text('1000×');
        center.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '1.2em')
            .attr('fill', 'rgba(255,255,255,0.7)')
            .attr('font-size', '11px')
            .text('MORE DENSE');

        radialGroup.append('text')
            .attr('y', -maxRadius - 40)
            .attr('text-anchor', 'middle')
            .attr('fill', 'white')
            .attr('font-size', '22px')
            .attr('font-weight', 'bold')
            .text('Energy Density Comparison');
        radialGroup.append('text')
            .attr('y', -maxRadius - 15)
            .attr('text-anchor', 'middle')
            .attr('fill', 'rgba(255,255,255,0.5)')
            .attr('font-size', '13px')
            .text('Relative energy content (logarithmic scale)');

        const tooltip = d3.select(vizContainer).append('div').attr('class', 'energy-tooltip')
            .style('position', 'absolute')
            .style('background', 'rgba(10, 10, 15, 0.95)')
            .style('color', '#fff')
            .style('padding', '16px 20px')
            .style('border-radius', '12px')
            .style('border', '1px solid rgba(0, 230, 118, 0.3)')
            .style('pointer-events', 'none')
            .style('opacity', 0)
            .style('font-size', '14px')
            .style('max-width', '260px')
            .style('box-shadow', '0 20px 60px rgba(0, 0, 0, 0.5)')
            .style('z-index', '1000')
            .style('backdrop-filter', 'blur(10px)')
            .style('transition', 'opacity 0.2s ease');

        barsGroup.selectAll('.bar-group')
            .on('mouseenter', function (event, d) {
                d3.select(this).select('.bar-main')
                    .transition()
                    .duration(200)
                    .attr('opacity', 1)
                    .attr('stroke-width', 2);
                const rect = vizContainer.getBoundingClientRect();
                tooltip
                    .style('opacity', 1)
                    .style('left', `${event.clientX - rect.left + 15}px`)
                    .style('top', `${event.clientY - rect.top - 10}px`)
                    .html(
                        `<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
                            <div style="width:12px;height:12px;border-radius:50%;background:${d.color}"></div>
                            <span style="font-size:16px;font-weight:bold">${d.label}</span></div>
                        <div style="font-size:13px"><span style="color:rgba(255,255,255,0.5)">Density:</span>
                        <span style="color:${d.color};font-weight:bold;margin-left:8px">${d.value}x</span></div>
                        <div style="font-size:13px"><span style="color:rgba(255,255,255,0.5)">Equivalent:</span>
                        <span style="margin-left:8px">${d.unit} (${d.metric})</span></div>
                        <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.1);font-size:12px;color:rgba(255,255,255,0.6)">${d.description}</div>`
                    );
            })
            .on('mousemove', function (event) {
                const rect = vizContainer.getBoundingClientRect();
                tooltip
                    .style('left', `${event.clientX - rect.left + 15}px`)
                    .style('top', `${event.clientY - rect.top - 10}px`);
            })
            .on('mouseleave', function () {
                d3.select(this).select('.bar-main')
                    .transition()
                    .duration(200)
                    .attr('opacity', 0.9)
                    .attr('stroke-width', 1);
                tooltip.style('opacity', 0);
            });

        let radialAnimated = false;

        function animateRadialChart() {
            if (radialAnimated) return;
            radialAnimated = true;

            barsGroup.selectAll('.bar-group').each(function (d, i) {
                const bar = d3.select(this);
                const targetRadius = radiusScale(d.value);

                bar.select('.bar-main')
                    .transition()
                    .delay(i * 150)
                    .duration(800)
                    .ease(d3.easeCubicOut)
                    .attrTween('d', () => t =>
                        arcGenerator({
                            innerRadius,
                            outerRadius: innerRadius + (targetRadius - innerRadius) * t,
                            startAngle: d.angle,
                            endAngle: d.endAngle
                        })
                    );

                bar.select('.bar-label')
                    .transition()
                    .delay(i * 150 + 400)
                    .duration(400)
                    .attr('opacity', 1);
            });
        }

        function resetRadialChart() {
            radialAnimated = false;
            barsGroup.selectAll('.bar-main').each(function (d) {
                d3.select(this).attr('d', arcGenerator({
                    innerRadius,
                    outerRadius: innerRadius,
                    startAngle: d.angle,
                    endAngle: d.endAngle
                }));
            });
            barsGroup.selectAll('.bar-label').attr('opacity', 0);
        }

        const vizGroups = [uraniumIntroGroup, fossilGroups.oil, fossilGroups.coal, fossilGroups.gas, radialGroup];
        const section = vizContainer.closest('section');
        const steps = section ? Array.from(section.querySelectorAll('.step')) : [];
        let currentStep = -1;

        function showStep(stepIndex) {
            stepIndex = Math.max(0, Math.min(stepIndex, vizGroups.length - 1));
            if (stepIndex === currentStep) return;

            const prevStep = currentStep;
            currentStep = stepIndex;

            vizGroups.forEach((group, i) => {
                if (!group) return;
                if (i === stepIndex) {
                    group
                        .interrupt()
                        .style('visibility', 'visible')
                        .transition()
                        .duration(400)
                        .attr('opacity', 1)
                        .style('opacity', 1);
                } else {
                    group
                        .interrupt()
                        .transition()
                        .duration(250)
                        .attr('opacity', 0)
                        .style('opacity', 0)
                        .on('end', function () {
                            d3.select(this).style('visibility', 'hidden');
                        });
                }
            });

            if (stepIndex === 4) setTimeout(animateRadialChart, 300);
            else if (prevStep === 4) resetRadialChart();

            steps.forEach((step, i) => step.classList.toggle('active', i === stepIndex));
        }

        function getActiveStep() {
            if (!steps.length) return 0;
            const viewportCenter = window.innerHeight / 2;
            let closest = 0;
            let minDist = Infinity;

            steps.forEach((step, i) => {
                const rect = step.getBoundingClientRect();
                const dist = Math.abs(rect.top + rect.height / 2 - viewportCenter);
                if (dist < minDist) {
                    minDist = dist;
                    closest = i;
                }
            });
            return closest;
        }

        let scrollRAF = null;

        function handleScroll() {
            if (scrollRAF) return;
            scrollRAF = requestAnimationFrame(() => {
                if (section) {
                    const rect = section.getBoundingClientRect();
                    if (rect.bottom >= 0 && rect.top <= window.innerHeight) {
                        showStep(getActiveStep());
                    }
                }
                scrollRAF = null;
            });
        }

        window.addEventListener('scroll', handleScroll, { passive: true });
        setTimeout(() => {
            vizGroups.forEach((g, i) =>
                g &&
                (i === 0
                    ? g.attr('opacity', 1).style('opacity', 1).style('visibility', 'visible')
                    : g.attr('opacity', 0).style('opacity', 0).style('visibility', 'hidden'))
            );
            handleScroll();
        }, 50);

        return {
            cleanup: () => {
                window.removeEventListener('scroll', handleScroll);
                tooltip.remove();
            },
            showStep,
            getActiveStep,
            getCurrentStep: () => currentStep
        };
    }
};

window.SectionEnergyComparison = SectionEnergyComparison;
