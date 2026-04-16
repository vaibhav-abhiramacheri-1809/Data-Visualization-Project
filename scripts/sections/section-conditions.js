// scripts/sections/section-conditions.js

const SectionConditions = {
    name: 'Terms and Conditions',

    async render(vizContainer, globe, dataLoader) {
        if (vizContainer.getAttribute('data-loaded') === 'true') return;

        vizContainer.innerHTML = '';
        vizContainer.style.display = 'block';
        vizContainer.style.visibility = 'visible';
        vizContainer.style.opacity = '1';
        vizContainer.style.height = 'auto';


        let deathRateData = [];
        try {
            deathRateData = await dataLoader.loadCSV('rates_death_from_energy_production_per_twh.csv');
        } catch (e) { console.warn(e); }

        const getRate = (n) => {
            const r = deathRateData.find(d => d.Entity === n);
            return r ? parseFloat(r['Death rate per TWh']) : 0;
        };

        const coalRate = getRate('Brown coal') || 32.72;
        const nuclearRate = getRate('Nuclear') || 0.03;

        const twh = 1000;
        const coalDeaths = Math.round(coalRate * twh);
        const nuclearDeaths = Math.round(nuclearRate * twh);
        const wrapper = document.createElement('div');
        wrapper.className = 'tc-container';
        wrapper.style.position = 'relative';
        wrapper.style.width = '100%';
        wrapper.style.display = 'block';
        wrapper.style.margin = '0 auto';
        wrapper.style.padding = '0';
        wrapper.style.maxHeight = 'none';
        wrapper.style.overflow = 'visible';
        wrapper.style.transform = 'none';

        vizContainer.appendChild(wrapper);
        vizContainer.style.width = "100%";
        vizContainer.style.maxWidth = "100%";
        vizContainer.style.margin = "0";
        vizContainer.style.padding = "0";
        vizContainer.style.display = "block";


        const section = vizContainer.closest("section");
        if (section) {
            section.style.width = "100%";
            section.style.maxWidth = "100%";
            section.style.margin = "0";
            section.style.padding = "0";
        }


        const content = section?.querySelector(".content");
        if (content) {
            content.style.width = "100%";
            content.style.maxWidth = "100%";
            content.style.margin = "0";
        }



        if (wrapper) { // displays the main "contract"
            wrapper.innerHTML = `
                <div class="tc-header">
                    <span class="tc-title">GLOBAL ENERGY SERVICE PROTOCOL v9.0</span>
                    <span class="tc-status" id="tc-status">STATUS: PENDING AUTHORIZATION</span>
                </div>
                
                <div class="tc-body">
                    <div class="tc-sidebar">
                        <div class="tc-stat-block">
                            <h4>Target Load</h4>
                            <div class="tc-stat-value">1,000 <span style="font-size:0.6em">TWh/yr</span></div>
                        </div>
                        <div class="tc-stat-block">
                            <h4>Stability</h4>
                            <div class="tc-stat-value">CRITICAL</div>
                        </div>
                        <div class="tc-stat-block">
                            <h4>Atmosphere</h4>
                            <div class="tc-stat-value stat-highlight">421 PPM</div>
                        </div>
                         <div class="tc-stat-block" style="margin-top:auto">
                            <h4>System Time</h4>
                            <div class="tc-stat-value" id="sys-time">00:00:00</div>
                        </div>
                    </div>

                    <div class="tc-scroll-window">
                        <div class="tc-content-text">
                            <p><strong>NOTICE TO USER:</strong> Access to the global energy grid is conditional upon acceptance of the following liability clauses.</p>

                            <h3>CLAUSE I: THE BIOLOGICAL COST</h3>
                            <p>User accepts that fossil fuel combustion releases PM2.5, incurring a non-negotiable "Operating Cost" in human mortality.</p>
                            
                            <div class="data-clause-viz">
                                <p style="margin-bottom:15px; font-size:0.7em; color:var(--text-dim); text-transform:uppercase;">Exhibit A: Mortality Rate (Deaths/TWh)</p>
                                ${this.generateLollipop('Brown Coal', coalRate, coalRate, 'var(--against-red)')}
                                ${this.generateLollipop('Oil', 18.43, coalRate, 'var(--against-red)')}
                                ${this.generateLollipop('Natural Gas', 2.82, coalRate, 'var(--warn-amber)')}
                                ${this.generateLollipop('Nuclear', nuclearRate, coalRate, 'var(--for-green)')}
                            </div>
                            <p><strong>SUMMARY:</strong> Nuclear energy is <strong>${Math.round(coalRate / nuclearRate)}x safer</strong> than Brown Coal.</p>

                            <h3>CLAUSE II: THE ATMOSPHERIC BURDEN</h3>
                            <p>User acknowledges Carbon emissions are cumulative. Visualizing relative emission volumes:</p>
                            
                            <div class="data-clause-viz">
                                <p style="margin-bottom:15px; font-size:0.7em; color:var(--text-dim); text-transform:uppercase;">Exhibit B: Carbon Intensity (gCO₂eq / kWh)</p>
                                ${this.generateBubbles([
                { label: 'Coal', val: 820, color: 'var(--against-red)' },
                { label: 'Gas', val: 490, color: 'var(--warn-amber)' },
                { label: 'Solar', val: 45, color: 'var(--for-green)' },
                { label: 'Nuclear', val: 12, color: 'var(--for-green)' }
            ])}
                            </div>

                            <h3>CLAUSE III: THE GEOLOGICAL LEGACY</h3>
                            <p>Comparison of solid waste volume generated to produce the same amount of electricity:</p>
                             <div class="data-clause-viz">
                                <p style="margin-bottom:15px; font-size:0.7em; color:var(--text-dim); text-transform:uppercase;">Exhibit C: Waste Volume (Coal Ash vs Nuclear)</p>
                                ${this.generateSquares(30000, 3)}
                            </div>
                            <p><strong>NOTE:</strong> Coal ash (massive volume) is often dispersed; Nuclear waste (tiny volume) is contained.</p>

                            <h3>CLAUSE IV: THE CATASTROPHE PREMIUM</h3>
                            <p>User acknowledges the "Dread Factor." Visualizing Chernobyl's immediate vs. projected impact:</p>
                             <div class="data-clause-viz">
                                <p style="margin-bottom:15px; font-size:0.7em; color:var(--text-dim); text-transform:uppercase;">Exhibit D: Casualty Ratio (1 Dot = 50 Deaths)</p>
                                ${this.generateDots(50, 4000)}
                            </div>

                            <h3>FINAL ACKNOWLEDGMENT</h3>
                            <p>Select your grid configuration below.</p>
                        </div>
                    </div>

                    <div class="tc-viz-overlay" id="viz-overlay">
                        <div class="tc-overlay-content" id="overlay-content"></div>
                        <button class="tc-btn" style="margin-top:30px; border-color:rgba(255,255,255,0.3)" onclick="document.getElementById('viz-overlay').classList.remove('active')">RETURN</button>
                    </div>
                </div>

                <div class="tc-actions">
                    <button class="tc-btn tc-btn-reject" id="btn-reject">REJECT (USE COAL)</button>
                    <button class="tc-btn tc-btn-accept" id="btn-accept">ACCEPT (USE NUCLEAR)</button>
                </div>
            `;
        }
        const scroller = wrapper.querySelector('.tc-scroll-window');
        if (scroller) {
            scroller.style.maxHeight = "none";
            scroller.style.overflow = "visible";
            scroller.style.width = "100%";
        }

        const body = wrapper.querySelector('.tc-body');
        if (body) {
            body.style.width = "100%";
            body.style.maxWidth = "100%";
        }

        const contentText = wrapper.querySelector('.tc-content-text');
        if (contentText) {
            contentText.style.width = "100%";
            contentText.style.maxWidth = "100%";
        }


        if (document.getElementById('btn-reject')) {
            document.getElementById('btn-reject').onclick = () => this.triggerRejectSequence(coalDeaths, nuclearDeaths);
            document.getElementById('btn-accept').onclick = () => this.triggerAcceptSequence(coalDeaths, nuclearDeaths);
        }

        setInterval(() => {
            const el = document.getElementById('sys-time');
            if (el) el.textContent = new Date().toLocaleTimeString('en-US', { hour12: false });
        }, 1000);

        vizContainer.setAttribute('data-loaded', 'true');
    },

    generateLollipop(label, value, max, color) {
        const width = Math.max((value / max) * 100, 1);
        return `
            <div class="viz-lollipop-row">
                <div style="width:100px; text-align:right; margin-right:15px; opacity:0.7; font-size:0.8em; font-family:monospace;">${label}</div>
                <div class="viz-lollipop-track">
                    <div class="viz-lollipop-line" style="width:${width}%; background:${color}; box-shadow:0 0 5px ${color}"></div>
                    <div class="viz-lollipop-head" style="left:${width}%; color:${color}"></div>
                </div>
                <div style="width:60px; text-align:right; font-family:monospace; font-size:0.8em;">${value.toFixed(2)}</div>
            </div>
        `;
    },

    generateBubbles(data) {
        const maxVal = Math.max(...data.map(d => d.val));
        const maxRadius = 55; 

        const bubbles = data.map(d => {
            const r = Math.sqrt(d.val / maxVal) * maxRadius;
            const size = Math.max(r * 2, 20); 

            return `
                <div class="viz-bubble-group">
                    <div class="viz-bubble" style="width:${size}px; height:${size}px; background:${d.color}; box-shadow:0 0 15px ${d.color}">
                        ${d.label === 'Nuclear' ? 'N' : ''}
                    </div>
                    <div style="margin-top:10px; font-size:0.7em; font-family:monospace; color:var(--text-dim); text-align:center;">
                        ${d.label}<br><span style="color:#fff">${d.val}</span>
                    </div>
                </div>
            `;
        }).join('');

        return `<div class="viz-bubble-container">${bubbles}</div>`;
    },

    generateSquares(coalVol, nucVol) {
        const maxPx = 140;
        const nucSize = Math.max(Math.sqrt(nucVol / coalVol) * maxPx, 4);

        return `
            <div class="viz-square-container">
                <div class="viz-square-coal" style="width:${maxPx}px; height:${maxPx}px;">
                    <div class="viz-square-label" style="top:5px; bottom:auto;">COAL ASH (${coalVol.toLocaleString()})</div>
                    
                    <div class="viz-square-nuclear" style="width:${nucSize}px; height:${nucSize}px;"></div>
                    <div style="position:absolute; 
                        position:absolute;
                        top:50%;
                        left:${nucSize - 38}px; 
                        transform:translateY(-50%);
                        font-size:0.7em;
                        color:var(--for-green);
                        text-shadow:0 0 2px #000;">
                     NUCLEAR (${nucVol}) ←
                    </div>
                </div>
            </div>
        `;
    },

    generateDots(immediate, projected) {
        const immDots = Math.max(Math.round(immediate / 50), 1); 
        const projDots = Math.round(projected / 50); 

        const renderDots = (count, color) => {
            return Array(count).fill(0).map(() =>
                `<div class="viz-dot active" style="color:${color}"></div>`
            ).join('');
        };

        return `
            <div class="viz-dot-container">
                <div class="viz-dot-group">
                    <div style="width:100px; font-size:0.8em; text-align:right; color:#fff">Immediate</div>
                    <div class="viz-dot-grid">
                        ${renderDots(immDots, '#fff')}
                    </div>
                </div>
                <div class="viz-dot-group">
                    <div style="width:100px; font-size:0.8em; text-align:right; color:var(--warn-amber)">Projected</div>
                    <div class="viz-dot-grid">
                        ${renderDots(projDots, 'var(--warn-amber)')}
                    </div>
                </div>
            </div>
        `;
    },


    triggerRejectSequence(coalDeaths, nuclearDeaths) {
        const overlay = document.getElementById('viz-overlay');
        const content = document.getElementById('overlay-content');
        const status = document.getElementById('tc-status');
        overlay.style.transition = "top 0.3s ease";
        overlay.style.top = "850px";


        status.innerHTML = `<span style="color:var(--against-red)">WARNING: HIGH MORTALITY DETECTED</span>`;
        overlay.classList.add('active');
        content.innerHTML = `
            <h2 style="color:var(--against-red); margin-bottom:10px;">PROTOCOL REJECTED</h2>
            <p style="color:var(--text-light); opacity:0.8; margin-bottom:30px">Reverting to Coal-Baseload Infrastructure.</p>
            <div class="tc-big-stat" style="color:var(--against-red)">${coalDeaths.toLocaleString()}</div>
            <p style="font-size:0.9em; color:var(--text-dim); text-transform:uppercase">Projected Annual Deaths (1,000 TWh)</p>
        `;
    },

    triggerAcceptSequence(coalDeaths, nuclearDeaths) {
        const overlay = document.getElementById('viz-overlay');
        const content = document.getElementById('overlay-content');
        const status = document.getElementById('tc-status');
        overlay.style.transition = "top 0.3s ease";
        overlay.style.top = "850px";

        status.innerHTML = `<span style="color:var(--for-green)">OPTIMIZATION COMPLETE</span>`;
        overlay.classList.add('active');
        content.innerHTML = `
            <h2 style="color:var(--for-green); margin-bottom:10px;">PROTOCOL ACCEPTED</h2>
            <p style="color:var(--text-light); opacity:0.8; margin-bottom:30px">Transitioning to High-Density Nuclear Baseload.</p>
            <div class="tc-big-stat" style="color:var(--for-green)">${nuclearDeaths.toLocaleString()}</div>
            <p style="font-size:0.9em; color:var(--text-dim); text-transform:uppercase">Projected Annual Deaths (1,000 TWh)</p>
            <p style="font-size:0.8em; color:var(--text-light); margin-top:15px; border-top:1px solid #333; padding-top:10px">
                LIVES SAVED: <strong>${(coalDeaths - nuclearDeaths).toLocaleString()} / yr</strong>
            </p>
        `;

        setTimeout(() => {
            const conclusion = document.querySelector('[data-section-id="conclusion"]');
            if (conclusion) conclusion.scrollIntoView({ behavior: 'smooth' });
        }, 4000);
    }

};

window.SectionConditions = SectionConditions;