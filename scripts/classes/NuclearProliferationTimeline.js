class NuclearProliferationTimeline {
    constructor(globe, dataLoader) {
        this.globe = globe;
        this.dataLoader = dataLoader;
        this.startYear = 1986;
        this.currentYear = 1986;
        this.endYear = 2019;
        this.isPlaying = false;
        this.testData = [];
        this.playInterval = null;
        this.autoPlayTimeout = null;

        this.colorScale = d3.scaleThreshold()
            .domain([1, 5, 20])
            .range(['#ffd93d', '#ff6b35', '#ff4757', '#8b0000']);

        this.chartColors = {
            'United States': '#4cc9f0',
            'Russia': '#ff4757',
            'United Kingdom': '#4361ee',
            'France': '#7209b7',
            'China': '#ffd93d',
            'India': '#ff9f1c',
            'Pakistan': '#2ec4b6',
            'North Korea': '#e71d36',
            'Israel': '#ffffff'
        };
    }

    setTestData(data) { // used to filter data from the csv to be after 1986
        this.testData = data.filter(d => d.Year > 1986);
        if (this.testData.length > 0) {
            this.endYear = d3.max(this.testData, d => d.Year);
        }
    }

    async initialize(containerId) { // initializes and clears globe for visualisation
        this.container = d3.select(`#${containerId}`);

        this.wrapper = this.container.append('div')
            .attr('class', 'proliferation-wrapper')
            .style('position', 'relative')
            .style('width', '100%')
            .style('height', '100%')
            .style('pointer-events', 'none')
            .style('font-family', 'var(--font-family)');

        this.createChartArea();
        this.createControls();

        this.globe.clearHighlights();
        await this.setYear(this.startYear);

        this.autoPlayTimeout = setTimeout(() => {
            if (!this.isPlaying) {
                this.play();
            }
            }, 1500);
    }

    createChartArea() { // creates the display 
        const chartContainer = this.wrapper.append('div')
            .attr('class', 'chart-container')
            .style('position', 'absolute')
            .style('right', '20px')
            .style('top', '50%')
            .style('transform', 'translateY(-50%)')
            .style('width', '300px')
            .style('max-height', '70%')
            .style('background', 'rgba(10, 14, 39, 0.7)') 
            .style('backdrop-filter', 'blur(12px)')
            .style('border', '1px solid rgba(255, 255, 255, 0.1)')
            .style('box-shadow', '0 10px 30px rgba(0, 0, 0, 0.5)')
            .style('border-radius', '12px')
            .style('padding', '24px')
            .style('display', 'flex')
            .style('flex-direction', 'column')
            .style('pointer-events', 'auto');

        const header = chartContainer.append('div')
            .style('text-align', 'center')
            .style('margin-bottom', '20px')
            .style('border-bottom', '1px solid rgba(255,255,255,0.1)')
            .style('padding-bottom', '15px');

        header.append('h3')
            .text('MODERN ERA TESTING')
            .style('margin', '0')
            .style('font-size', '14px')
            .style('letter-spacing', '2px')
            .style('color', 'var(--text-dim)')
            .style('text-transform', 'uppercase');

        this.yearLabel = header.append('div')
            .style('font-size', '56px')
            .style('font-weight', '700')
            .style('color', 'var(--warn-amber)')
            .style('text-shadow', '0 0 20px rgba(255, 217, 61, 0.2)')
            .style('margin', '10px 0')
            .style('font-feature-settings', '"tnum"')
            .text(this.currentYear);

        this.activityLabel = header.append('div')
            .style('font-size', '13px')
            .style('height', '20px')
            .style('font-weight', '600')
            .style('color', 'var(--text-light)')
            .text('');

        const containerNode = chartContainer.node();
        const width = 250;
        const height = 300;

        this.chartSvg = chartContainer.append('svg')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('viewBox', `0 0 ${width} ${height}`)
            .style('overflow', 'visible');

        const margin = { top: 10, right: 0, bottom: 80, left: 10 };
        this.innerWidth = width - margin.left - margin.right;
        this.innerHeight = height - margin.top - margin.bottom;

        this.chartGroup = this.chartSvg.append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        this.xScale = d3.scaleBand()
            .range([0, this.innerWidth])
            .padding(0.3);

        this.yScale = d3.scaleLinear()
            .range([this.innerHeight, 0]);

        this.xAxisGroup = this.chartGroup.append('g')
            .attr('class', 'x-axis')
            .attr('transform', `translate(0, ${this.innerHeight})`);
    }

    createControls() { // creates controls for controlling the timeline flow
        const controlsDiv = this.wrapper.append('div')
            .attr('class', 'timeline-controls')
            .style('position', 'absolute')
            .style('bottom', '40px')
            .style('left', '50%')
            .style('transform', 'translateX(-50%)')
            .style('background', 'rgba(26, 31, 58, 0.9)')
            .style('border', '1px solid rgba(255,255,255,0.1)')
            .style('border-radius', '30px')
            .style('padding', '8px 12px')
            .style('pointer-events', 'auto')
            .style('display', 'flex')
            .style('gap', '10px')
            .style('backdrop-filter', 'blur(10px)')
            .style('box-shadow', '0 5px 20px rgba(0,0,0,0.3)');

        const styleBtn = (btn) => {
            btn.style('background', 'transparent')
               .style('border', '1px solid rgba(255,255,255,0.2)')
               .style('color', 'var(--text-light)')
               .style('padding', '8px 16px')
               .style('border-radius', '20px')
               .style('cursor', 'pointer')
               .style('font-family', 'var(--font-family)')
               .style('font-size', '13px')
               .style('transition', 'all 0.2s')
               .on('mouseover', function() { d3.select(this).style('background', 'rgba(255,255,255,0.1)'); })
               .on('mouseout', function() { d3.select(this).style('background', 'transparent'); });
        };

        const resetBtn = controlsDiv.append('button').text('↺ Reset');
        styleBtn(resetBtn);
        resetBtn.on('click', () => {
            this.pause();
            this.setYear(this.currentYear = this.startYear);
        });

        const prevBtn = controlsDiv.append('button').text('◀');
        styleBtn(prevBtn);
        prevBtn.on('click', () => {
            this.pause();
            if (this.currentYear > this.startYear) {
                this.setYear(this.currentYear - 1);
            }
        });

        this.playButton = controlsDiv.append('button')
            .html('▶ Play Timeline')
            .style('background', 'var(--for-green)')
            .style('color', '#0a0e27')
            .style('border', 'none')
            .style('padding', '8px 24px')
            .style('border-radius', '20px')
            .style('cursor', 'pointer')
            .style('font-weight', '600')
            .style('font-size', '13px')
            .style('box-shadow', '0 2px 10px rgba(0, 255, 136, 0.2)')
            .on('click', () => this.togglePlay());

        const nextBtn = controlsDiv.append('button').text('▶');
        styleBtn(nextBtn);
        nextBtn.on('click', () => {
            this.pause();
            if (this.currentYear < this.endYear) {
                this.setYear(this.currentYear + 1);
            }
        });

        const endBtn = controlsDiv.append('button').text('End ⏭');
        styleBtn(endBtn);
        endBtn.on('click', () => this.showAll());
    }

    async setYear(year) {
        this.currentYear = year;
        this.yearLabel.text(year);

        const stats = this.calculateStats(year);
        const currentYearTesters = this.getCurrentYearTesters(year);

        const activeTesters = this.testData.filter(d => d.Year === year && d.nuclear_weapons_tests > 0);

        if (activeTesters.length > 0) {
            activeTesters.sort((a, b) => b.nuclear_weapons_tests - a.nuclear_weapons_tests);
            const primaryActor = activeTesters[0].Entity;

            this.activityLabel.html(`ACTIVE: <span style="color:var(--warn-amber)">${primaryActor.toUpperCase()}</span>`);

            if (this.isPlaying) {
                 this.globe.focusCountry(primaryActor, { scale: 550, duration: 1000 });
            }

            this.triggerShockwave(primaryActor);

        } else if (year === this.startYear) {
            this.activityLabel.text('WAITING FOR INPUT...');
        } else {
            this.activityLabel.text('NO ACTIVITY');
        }

        this.updateGlobe(currentYearTesters);
        this.updateChart(stats);
    }

    triggerShockwave(countryName) { // shows shockwaves on globe for the highlighted country
        const feature = this.globe.findCountryFeature(countryName);
        if (!feature || !this.globe.pathSvg) return;

        const centroid = d3.geoCentroid(feature);
        const circleGen = d3.geoCircle().center(centroid);
        const ripple = this.globe.svg.append('path')
            .attr('class', 'ripple reproject') 
            .attr('fill', 'none')
            .attr('stroke', 'var(--warn-amber)')
            .attr('stroke-width', 2)
            .style('opacity', 1);

        ripple.transition()
            .duration(2000)
            .ease(d3.easeCircleOut)
            .attrTween('d', () => {
                return (t) => {
                    circleGen.radius(t * 15);
                    return this.globe.pathSvg(circleGen());
                };
            })
            .styleTween('stroke-width', () => d3.interpolateString("3px", "0px"))
            .styleTween('opacity', () => d3.interpolate(1, 0))
            .remove();
    }

    calculateStats(year) {
        const totals = {};
        Object.keys(this.chartColors).forEach(c => totals[c] = 0);

        this.testData.forEach(row => {
            if (row.Year <= year) {
                const country = row.Entity;
                if (totals[country] !== undefined) {
                    totals[country] += (row.nuclear_weapons_tests || 0);
                }
            }
        });

        return Object.entries(totals)
            .map(([country, count]) => ({ country, count }))
            .filter(d => d.count > 0)
            .sort((a, b) => b.count - a.count);
    }

    getCurrentYearTesters(year) {
        const currentYearTests = {};
        Object.keys(this.chartColors).forEach(c => currentYearTests[c] = 0);

        this.testData.forEach(row => {
            if (row.Year === year) {
                const country = row.Entity;
                if (currentYearTests[country] !== undefined) {
                    currentYearTests[country] += (row.nuclear_weapons_tests || 0);
                }
            }
        });

        return Object.entries(currentYearTests)
            .map(([country, count]) => ({ country, count }))
            .filter(d => d.count > 0);
    }

    updateGlobe(currentYearTesters) { // clears highlights and shift to next location to highlight
        this.globe.clearHighlights();

        if (currentYearTesters.length === 0) return;

        currentYearTesters.forEach(d => {
            const countryColor = this.chartColors[d.country] || '#fff';
            this.globe.addHighlight(d.country, {
                fill: countryColor,
                stroke: 'rgba(255,255,255,0.6)',
                lineWidth: 2,
                opacity: 0.8
            });
        });
    }

    updateChart(data) {
        const maxVal = d3.max(data, d => d.count) || 5;
        
        this.xScale.domain(data.map(d => d.country));
        this.yScale.domain([0, maxVal]).nice();

        const bars = this.chartGroup.selectAll('.bar-group')
            .data(data, d => d.country);

        bars.exit().transition().duration(200).style('opacity', 0).remove();

        bars.transition().duration(200)
            .attr('transform', d => `translate(${this.xScale(d.country)}, 0)`);
            
        bars.select('rect')
            .transition().duration(200)
            .attr('y', d => this.yScale(d.count))
            .attr('height', d => Math.max(0, this.innerHeight - this.yScale(d.count)))
            .attr('width', this.xScale.bandwidth());
            
        bars.select('.value-label')
            .transition().duration(200)
            .attr('y', d => this.yScale(d.count) - 5)
            .attr('x', this.xScale.bandwidth() / 2)
            .text(d => d.count);

        const enter = bars.enter().append('g')
            .attr('class', 'bar-group')
            .attr('transform', d => `translate(${this.xScale(d.country)}, 0)`)
            .style('opacity', 0);

        enter.transition().duration(200).style('opacity', 1);

        enter.append('rect')
            .attr('y', this.innerHeight)
            .attr('height', 0)
            .attr('width', this.xScale.bandwidth())
            .attr('rx', 4)
            .attr('fill', d => this.chartColors[d.country] || '#fff')
            .style('opacity', 0.8)
            .transition().duration(200)
            .attr('y', d => this.yScale(d.count))
            .attr('height', d => Math.max(0, this.innerHeight - this.yScale(d.count)));

        enter.append('text')
            .attr('class', 'value-label')
            .attr('y', d => this.yScale(d.count) - 5)
            .attr('x', this.xScale.bandwidth() / 2)
            .attr('text-anchor', 'middle')
            .style('fill', 'var(--text-light)')
            .style('font-size', '11px')
            .style('font-weight', '600')
            .text(d => d.count);

        this.xAxisGroup.call(d3.axisBottom(this.xScale))
            .selectAll('text')
            .style('text-anchor', 'end')
            .attr('dx', '-.5em')
            .attr('dy', '.5em')
            .attr('transform', 'rotate(-45)')
            .style('fill', 'var(--text-dim)')
            .style('font-family', 'var(--font-family)')
            .style('font-size', '10px');

        this.xAxisGroup.select('.domain').remove();
        this.xAxisGroup.selectAll('line').remove();
    }

    showAll() {
        this.pause();
        this.setYear(this.endYear);
        this.globe.startIdleRotation();
    }

    togglePlay() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    play() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.playButton
            .html('⏸ Pause')
            .style('background', 'transparent')
            .style('border', '1px solid var(--for-green)')
            .style('color', 'var(--for-green)')
            .style('box-shadow', 'none');
        
        this.globe.stopIdleRotation();

        this.playInterval = setInterval(() => {
            if (this.currentYear < this.endYear) {
                this.setYear(this.currentYear + 1);
            } else {
                this.pause();
            }
        }, 1500);
    }

    pause() {
        this.isPlaying = false;
        this.playButton
            .html('▶ Play Timeline')
            .style('background', 'var(--for-green)')
            .style('color', '#0a0e27')
            .style('box-shadow', '0 2px 10px rgba(0, 255, 136, 0.2)');

        if (this.playInterval) clearInterval(this.playInterval);
    }

    cleanup() {
        this.pause();
        if (this.playInterval) {
            clearInterval(this.playInterval);
            this.playInterval = null;
        }
        if (this.autoPlayTimeout) {
            clearTimeout(this.autoPlayTimeout);
            this.autoPlayTimeout = null;
        }
    }
}