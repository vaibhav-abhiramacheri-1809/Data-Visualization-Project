const SectionEnergyOrbBattle = {
    name: 'Energy Orb Battle',
    state: {
        timeouts: [],
        intervals: [],
        dataRows: [],
        selectedCategory: "fossil",
        isRendered: false
    },

    async render(vizContainer, globe, dataLoader) {
        this.cleanup();

        vizContainer.innerHTML = `
            <div class="orb-wrapper">
                <header class="orb-header">
                    <div class="orb-top-row">
                        <div class="orb-tally-box">
                            <div>Prod Hits: <span id="orb-prodHits">0</span></div>
                            <div>Cons Hits: <span id="orb-consHits">0</span></div>
                            <div>Ties: <span id="orb-ties">0</span></div>
                        </div>
                        <div class="orb-controls">
                            <button id="orb-fightBtn" class="orb-btn primary">Start Fight</button>
                            <button id="orb-resetBtn" class="orb-btn secondary">Reset</button>
                        </div>
                    </div>
                    <div id="orb-categoryBoxes" class="orb-categories"></div>
                    <div class="orb-year-range">
                        <label>Year Range:</label>
                        <div class="orb-year-inputs">
                            <div class="orb-year-input-group">
                                <span id="orb-yearMinLabel" class="orb-year-value">1973</span>
                                <input type="range" id="orb-yearMin" min="1973" max="2022" value="1973">
                            </div>
                            <span class="orb-year-separator">to</span>
                            <div class="orb-year-input-group">
                                <span id="orb-yearMaxLabel" class="orb-year-value">2022</span>
                                <input type="range" id="orb-yearMax" min="1973" max="2022" value="2022">
                            </div>
                        </div>
                    </div>
                </header>

                <div class="orb-timeline-wrap"><div id="orb-timeline"></div></div>
                
                <div class="orb-arena-wrap">
                    <svg id="orb-arena"></svg>
                </div>

                <div id="orb-winnerPopup" class="orb-popup">
                    <div class="orb-popup-content">
                        <span id="orb-winnerPopupText"></span>
                        <button id="orb-closePopupBtn" class="orb-btn primary">Close</button>
                    </div>
                </div>
            </div>
            
            <style>
            .orb-timeline-wrap {
                width: 100%;
                padding: 10px 0;
            }

            #orb-timeline {
                display: flex;
                gap: 4px;
                height: 30px;
                align-items: flex-end;
            }

            .orb-timelineBar {
                width: 8px;
                height: 100%;
                border-radius: 3px;
                transition: height 0.2s ease;
            }
        </style>

        `;

        const CANVAS_WIDTH = 1920, CANVAS_HEIGHT = 1080;
        const ORB_LEFT_X = CANVAS_WIDTH * 0.28;
        const ORB_RIGHT_X = CANVAS_WIDTH * 0.72;
        const ORB_Y = CANVAS_HEIGHT * 0.45;
        const ORB_RADIUS = 90;
        const PARTICLES_ON_HIT = 28;
        const ATTACK_SPEED = 2.5;

        const CATEGORY_STYLES = {
            fossil: { fill: "#C49102", attackColor: "#FFB84D", prodCol: "Total Fossil Fuels Production", consCol: "Total Fossil Fuels Consumption" },
            nuclear: { fill: "#00FFD1", attackColor: "#00FFA0", prodCol: "Nuclear Electric Power Production", consCol: "Nuclear Electric Power Consumption" },
            renewable: { fill: "#47FF41", attackColor: "#4FFF00", prodCol: "Total Renewable Energy Production", consCol: "Total Renewable Energy Consumption" }
        };

        if (typeof d3 === 'undefined') {
            vizContainer.innerHTML = '<div class="error-msg">Error: D3.js library not found.</div>';
            return;
        }

        const svg = d3.select("#orb-arena")
            .attr("viewBox", `0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`)
            .attr("preserveAspectRatio", "xMidYMid meet");
        
        svg.selectAll("*").remove();

        const prodOrb = svg.append("circle").attr("cx", ORB_LEFT_X).attr("cy", ORB_Y).attr("r", ORB_RADIUS).attr("fill", "#69c0ff");
        const consOrb = svg.append("circle").attr("cx", ORB_RIGHT_X).attr("cy", ORB_Y).attr("r", ORB_RADIUS).attr("fill", "#ff6666");

        svg.append("text")
            .attr("class", "orb-label")
            .attr("x", ORB_LEFT_X)
            .attr("y", ORB_Y + ORB_RADIUS + 40)
            .text("Production");
        
        svg.append("text")
            .attr("class", "orb-label")
            .attr("x", ORB_RIGHT_X)
            .attr("y", ORB_Y + ORB_RADIUS + 40)
            .text("Consumption");

        const prodHitsEl = d3.select("#orb-prodHits");
        const consHitsEl = d3.select("#orb-consHits");
        const tiesEl = d3.select("#orb-ties");
        const timelineEl = d3.select("#orb-timeline");
        
        let tooltip = d3.select("body").select(".orb-timelineTooltip");
        if (tooltip.empty()) {
            tooltip = d3.select("body").append("div").attr("class", "orb-timelineTooltip");
        }

        const addTimeout = (fn, ms) => { 
            const id = setTimeout(fn, ms); 
            this.state.timeouts.push(id); 
            return id; 
        };
        
        const addInterval = (fn, ms) => { 
            const id = setInterval(fn, ms); 
            this.state.intervals.push(id); 
            return id; 
        };
        
        const particleBurst = (x, y, color, count = 20) => {
            if (!svg.node()) return;
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2;
                const d = 20 + Math.random() * 120;
                const r = 3 + Math.random() * 8;
                const cnode = svg.append("circle")
                    .attr("class", "particle")
                    .attr("cx", x).attr("cy", y).attr("r", r)
                    .style("fill", color).style("opacity", 1);
                cnode.transition().duration(900)
                    .attr("cx", x + Math.cos(a) * d)
                    .attr("cy", y + Math.sin(a) * d)
                    .style("opacity", 0)
                    .remove();
            }
        };

        const launchProjectile = (fromX, fromY, toX, toY, color) => {
            return new Promise(resolve => {
                if (!svg.node()) { resolve({x: toX, y: toY}); return; }

                const dx = toX - fromX, dy = toY - fromY, dist = Math.sqrt(dx * dx + dy * dy);
                const duration = dist / ATTACK_SPEED;
                const steps = Math.max(1, Math.floor(duration / 16));
                let step = 0;
                
                const proj = svg.append("circle")
                    .attr("class", "proj")
                    .attr("cx", fromX).attr("cy", fromY).attr("r", 12)
                    .style("fill", color).style("opacity", 1);
                
                const id = addInterval(() => {
                    step++;
                    const cx = fromX + dx * step / steps;
                    const cy = fromY + dy * step / steps;

                    if (proj && typeof proj.attr === 'function') {
                        proj.attr("cx", cx).attr("cy", cy);
                    }

                    if (step >= steps) { 
                        const idx = this.state.intervals.indexOf(id);
                        if(idx > -1) this.state.intervals.splice(idx, 1);
                        clearInterval(id); 

                        if (proj && typeof proj.remove === 'function') {
                            proj.remove();
                        }
                        resolve({ x: toX, y: toY }); 
                    }
                }, 16);
            });
        };

        const impactOrb = (orb, color) => {
            if (!orb) return;
            orb.transition().duration(50).attr("fill", "#fff")
               .transition().duration(50).attr("fill", "#000")
               .transition().duration(50).attr("fill", color);
        };

        const resetAll = () => {
            this.clearActiveTimers(); 

            if (svg && typeof svg.selectAll === 'function') {
                svg.selectAll(".particle, .proj").remove();
            }

            if (prodOrb) prodOrb.transition().duration(200).attr("r", ORB_RADIUS).attr("fill", "#69c0ff").attr("cx", ORB_LEFT_X);
            if (consOrb) consOrb.transition().duration(200).attr("r", ORB_RADIUS).attr("fill", "#ff6666").attr("cx", ORB_RIGHT_X);

            prodHitsEl.text("0"); consHitsEl.text("0"); tiesEl.text("0");
            timelineEl.html("");

            const popup = document.getElementById("orb-winnerPopup");
            if (popup && popup.classList) popup.classList.remove("show");
        };

        const startFight = async () => {
            resetAll();
            const yearMinInput = document.getElementById("orb-yearMin");
            const yearMaxInput = document.getElementById("orb-yearMax");
            
            if (!yearMinInput || !yearMaxInput) return;

            const yearMin = parseInt(yearMinInput.value);
            const yearMax = parseInt(yearMaxInput.value);
            
            const rows = this.state.dataRows.filter(d => d.year >= yearMin && d.year <= yearMax);

            let prodHits = 0, consHits = 0, ties = 0;
            const timelineData = [];

            for (const r of rows) {
                if(!document.getElementById("orb-arena")) return;

                const sumProd = r[this.state.selectedCategory + "Prod"];
                const sumCons = r[this.state.selectedCategory + "Cons"];
                let roundWinner = "tie";

                if (sumProd > sumCons) {
                    await launchProjectile(ORB_LEFT_X, ORB_Y, ORB_RIGHT_X, ORB_Y, CATEGORY_STYLES[this.state.selectedCategory].attackColor);
                    particleBurst(ORB_RIGHT_X, ORB_Y, "#fff", PARTICLES_ON_HIT);
                    impactOrb(consOrb, "#ff6666");
                    prodHits++; prodHitsEl.text(prodHits);
                    roundWinner = "prod";
                } else if (sumCons > sumProd) {
                    await launchProjectile(ORB_RIGHT_X, ORB_Y, ORB_LEFT_X, ORB_Y, "#ff6666");
                    particleBurst(ORB_LEFT_X, ORB_Y, "#fff", PARTICLES_ON_HIT);
                    impactOrb(prodOrb, "#69c0ff");
                    consHits++; consHitsEl.text(consHits);
                    roundWinner = "cons";
                } else {
                    const p1 = launchProjectile(ORB_LEFT_X, ORB_Y, CANVAS_WIDTH / 2, ORB_Y, CATEGORY_STYLES[this.state.selectedCategory].attackColor);
                    const p2 = launchProjectile(ORB_RIGHT_X, ORB_Y, CANVAS_WIDTH / 2, ORB_Y, "#ff6666");
                    await Promise.all([p1, p2]);
                    particleBurst(CANVAS_WIDTH / 2, ORB_Y, "#ccc", PARTICLES_ON_HIT * 2);
                    ties++; tiesEl.text(ties);
                }

                timelineData.push({ winner: roundWinner, year: r.year, prod: sumProd, cons: sumCons });
                
                timelineEl.selectAll(".orb-timelineBar").data(timelineData).join("div")
                    .attr("class", "orb-timelineBar")
                    .style("background", d => d.winner === "prod" ? "#69c0ff" : d.winner === "cons" ? "#ff6666" : "#ccc")
                    .on("mouseover", function (event, d) {
                        tooltip.style("opacity", 1).html(
                            `<strong>Year:</strong> ${d.year}<br>
                             <strong>Prod:</strong> ${d.prod.toFixed(2)}<br>
                             <strong>Cons:</strong> ${d.cons.toFixed(2)}`
                        );
                    })
                    .on("mousemove", function (event) {
                        tooltip.style("left", (event.pageX + 12) + "px").style("top", (event.pageY + 12) + "px");
                    })
                    .on("mouseleave", function () { tooltip.style("opacity", 0); });

                await new Promise(r => addTimeout(r, 400));
            }

            const popup = document.getElementById("orb-winnerPopup");
            const content = document.getElementById("orb-winnerPopupText");
            if (popup && content) {
                if (prodHits > consHits) content.textContent = `PRODUCTION WINS! 🏆`;
                else if (consHits > prodHits) content.textContent = `CONSUMPTION WINS! 🏆`;
                else content.textContent = `IT'S A TIE! ⚖️`;
                popup.classList.add("show");
            }
        };

        const setupCategoryButtons = () => {
            const catBoxes = d3.select("#orb-categoryBoxes");
            if (catBoxes.empty()) return;
            
            catBoxes.selectAll("*").remove();
            
            Object.keys(CATEGORY_STYLES).forEach(c => {
                catBoxes.append("div")
                    .attr("class", "orb-catBox")
                    .classed("selected", c === this.state.selectedCategory)
                    .text(c)
                    .on("click", function () {
                        SectionEnergyOrbBattle.state.selectedCategory = c;
                        catBoxes.selectAll(".orb-catBox").classed("selected", false);
                        d3.select(this).classed("selected", true);

                        resetAll();
                    });
            });
        };

        try {
            const data = await d3.csv("data/energy_data.csv", d3.autoType);
            const yearMap = {};
            data.forEach(d => {
                const y = new Date(d.Date).getFullYear();
                if (!yearMap[y]) yearMap[y] = { 
                    year: y, 
                    fossilProd: 0, fossilCons: 0, 
                    nuclearProd: 0, nuclearCons: 0, 
                    renewableProd: 0, renewableCons: 0
                };
                yearMap[y].fossilProd += d["Total Fossil Fuels Production"] || 0;
                yearMap[y].fossilCons += d["Total Fossil Fuels Consumption"] || 0;
                yearMap[y].nuclearProd += d["Nuclear Electric Power Production"] || 0;
                yearMap[y].nuclearCons += d["Nuclear Electric Power Consumption"] || 0;
                yearMap[y].renewableProd += d["Total Renewable Energy Production"] || 0;
                yearMap[y].renewableCons += d["Total Renewable Energy Consumption"] || 0;
            });
            this.state.dataRows = Object.values(yearMap);
            setupCategoryButtons();
        } catch {
            vizContainer.innerHTML = `<div class='error-msg'>Error loading data. Please ensure 'data/energy_orb_data.csv' exists.</div>`;
        }

        d3.select("#orb-fightBtn").on("click", () => startFight());
        d3.select("#orb-resetBtn").on("click", () => resetAll());
        d3.select("#orb-closePopupBtn").on("click", () => {
            const popup = document.getElementById("orb-winnerPopup");
            if(popup && popup.classList) popup.classList.remove("show");
        });
        
        d3.select("#orb-yearMin").on("input", function() { d3.select("#orb-yearMinLabel").text(this.value); });
        d3.select("#orb-yearMax").on("input", function() { d3.select("#orb-yearMaxLabel").text(this.value); });

        this.state.isRendered = true;
    },

    clearActiveTimers() {
        if (this.state.timeouts) {
            this.state.timeouts.forEach(t => clearTimeout(t));
            this.state.timeouts = [];
        }
        if (this.state.intervals) {
            this.state.intervals.forEach(i => clearInterval(i));
            this.state.intervals = [];
        }
    },

    cleanup() {
        this.clearActiveTimers();
        
        const tooltip = document.querySelector('.orb-timelineTooltip');
        if (tooltip) tooltip.remove();
        
        this.state.isRendered = false;
    }
};

window.SectionEnergyOrbBattle = SectionEnergyOrbBattle;