const SectionBloodrose = {
    name: "The Ultimate Weapon (Blood Rose)",

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = "";
        vizContainer.style.pointerEvents = "none";
        
        if (globe.stopIdleRotation) globe.stopIdleRotation();
        globe.clearSvgOverlay();

        globe.animateGlobeTo({
            lat: 34.0,
            lon: 135.0,
            scale: 600,
            duration: 2000
        });

        const wrapper = document.createElement("div");
        wrapper.style.cssText = `
            width: 100%; 
            height: 100%; 
            position: relative; 
            overflow: hidden; 
            background: rgba(0,0,0,0.5); 
            pointer-events: auto;
            display: flex;
            justify-content: center;
            align-items: center;
            transform: translateX(10%);
        `;
        vizContainer.appendChild(wrapper);

        const width = wrapper.clientWidth;
        const height = wrapper.clientHeight;
        
        const svg = d3.select(wrapper).append("svg")
            .attr("width", width)
            .attr("height", height);
            
        const center = {x: width/2, y: height/2};
        const g = svg.append("g").attr("transform", `translate(${center.x},${center.y})`);

        const tooltip = d3.select(wrapper).append("div")
            .attr("class", "tooltip")
            .style("position", "absolute")
            .style("padding", "8px 12px")
            .style("background", "rgba(0,0,0,0.95)")
            .style("color", "#fff")
            .style("border", "1px solid #ff1a1a")
            .style("border-radius", "4px")
            .style("pointer-events", "none")
            .style("font-size", "13px")
            .style("z-index", "10000")
            .style("opacity", 0)
            .style("transition", "opacity 0.1s ease");

        const caption = document.createElement("div");
        caption.innerText = "Lives lost in WW2, hover in horror";
        caption.style.cssText = `
            position: absolute;
            bottom: 8px;
            left: 50%;
            transform: translateX(-50%);
            max-width: 90%;
            text-align: center;
            color: #fff;
            font-family: sans-serif;
            font-size: clamp(10px, 1.4vw, 16px);
            pointer-events: none;
            padding: 4px 10px;
            border-radius: 6px;
            z-index: 5000;
        `;
        wrapper.appendChild(caption);

        const controls = document.createElement("div");
        controls.style.cssText = `
            position: absolute; 
            top: 20px; 
            left: 20px; 
            z-index: 10;
        `;
        wrapper.appendChild(controls);

        const toggleBtn = document.createElement("button");
        toggleBtn.innerText = "Toggle View: Equal";
        toggleBtn.style.cssText = `
            background: rgba(255, 255, 255, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.3);
            color: #eee;
            padding: 8px 16px;
            cursor: pointer;
            font-family: sans-serif;
            border-radius: 4px;
            transition: all 0.2s;
            pointer-events: auto;
        `;
        toggleBtn.onmouseover = () => toggleBtn.style.background = "rgba(255,255,255,0.2)";
        toggleBtn.onmouseout = () => toggleBtn.style.background = "rgba(255,255,255,0.1)";
        controls.appendChild(toggleBtn);

        let outerArcWidth = 20;
        let radiusMax = Math.min(width, height)/2 - 100; 
        let mode = "equal";
        let innerStep;
        let animationTimer = null;

        const categories = [
          {key:"Population", color:"#ffc1aa", label: "Population"},
          {key:"TotalDeaths", color:"#ff1a1a", label: "Total Deaths"},
          {key:"MilitaryDeaths", color:"#990000", label: "Military Deaths"},
          {key:"MilitaryWounded", color:"#660000", label: "Military Wounded"},
          {key:"CivilianDeaths", color:"#121212", label: "Civilian Deaths"}
        ];
        const categoriesCount = categories.length;

        const angleScale = d3.scaleBand()
            .range([0, 2*Math.PI])
            .padding(0.002);

        try {
            const rawData = await dataLoader.loadCSV("bloodrose.csv");
            
            const data = rawData.map(d => ({
                Country: d.Country,
                Population: +d.Population || 0,
                TotalDeaths: +d.TotalDeaths || 0,
                MilitaryDeaths: +d.Military || 0,
                MilitaryWounded: +d.MilitaryWounded || 0,
                CivilianDeaths: +d.Civilian || 0
            }));

            angleScale.domain(data.map(d => d.Country));
            innerStep = (radiusMax - outerArcWidth)/categoriesCount;

            function drawArcs() {
                if(data.length === 0) return;

                const categoryTotals = categories.map(cat => d3.sum(data, d => d[cat.key] || 0));

                categories.forEach((cat, i) => {
                    const innerR = radiusMax - outerArcWidth - (i+1)*innerStep;

                    g.selectAll(`.innerArc-${i}`)
                        .data(data)
                        .join("path")
                        .attr("class", `arc innerArc-${i}`)
                        .attr("fill", cat.color)
                        .attr("stroke", "#000")
                        .attr("stroke-width", 0.5)
                        .on("mouseover", (event, d) => {
                             d3.select(event.currentTarget)
                               .attr("stroke", "#fff")
                               .attr("stroke-width", 2)
                               .attr("opacity", 1);
                             tooltip.style("opacity", 1)
                                    .style("display", "block")
                                    .html(`
                                        <strong style="color:#fff">${d.Country}</strong><br>
                                        ${cat.label}: <span style="color:#fff">${(d[cat.key]||0).toLocaleString()}</span>
                                    `);
                        })
                        .on("mousemove", (event) => {
                             const [mx, my] = d3.pointer(event, wrapper);
                             tooltip.style("left", (mx + 15) + "px")
                                    .style("top", (my + 15) + "px");
                        })
                        .on("mouseout", (event) => {
                             d3.select(event.currentTarget)
                               .attr("stroke", "#000")
                               .attr("stroke-width", 0.5)
                               .attr("opacity", 0.85);
                             tooltip.style("opacity", 0);
                        })
                        .attr("d", d => {
                             const startAngle = angleScale(d.Country);
                             const endAngle = startAngle + angleScale.bandwidth();
                             const outerR = mode==="equal" 
                                 ? innerR + innerStep*0.9
                                 : Math.max(
                                       innerR + 2,
                                      (d[cat.key]||0)/categoryTotals[i] * innerStep * categoriesCount * 2 + innerR
                                   );
                             
                             return d3.arc()
                                .innerRadius(innerR)
                                .outerRadius(outerR)
                                .startAngle(startAngle)
                                .endAngle(endAngle)();
                        });
                });
            }

            function animateBlood() {
                const t0 = Date.now();
                animationTimer = d3.timer(() => {
                    const t = (Date.now()-t0)/1000;

                    categories.forEach((cat, i) => {
                        const innerR = radiusMax - outerArcWidth - (i+1)*innerStep;
                        const categoryTotals = d3.sum(data, d => d[cat.key] || 0);

                        g.selectAll(`.innerArc-${i}`)
                            .attr("d", d => {
                                const startAngle = angleScale(d.Country);
                                const endAngle = startAngle + angleScale.bandwidth();
                                let outerR;
                                
                                const pulse = Math.sin(t + startAngle * 4) * 2;

                                if(mode==="equal"){
                                    outerR = innerR + innerStep*0.9 + pulse;
                                } else {
                                    const percent = categoryTotals>0 ? (d[cat.key]||0)/categoryTotals : 0;
                                    const proportionalHeight = percent * innerStep * categoriesCount * 5; 
                                    const cappedHeight = Math.min(proportionalHeight, height/2);
                                    
                                    outerR = innerR + Math.max(2, cappedHeight + pulse);
                                }
                                return d3.arc()
                                    .innerRadius(innerR)
                                    .outerRadius(outerR)
                                    .startAngle(startAngle)
                                    .endAngle(endAngle)();
                            });
                    });
                });
            }

            drawArcs();
            animateBlood();

            toggleBtn.onclick = () => {
                mode = (mode === "equal") ? "percentage" : "equal";
                toggleBtn.innerText = `Toggle View: ${mode.charAt(0).toUpperCase() + mode.slice(1)}`;
                drawArcs(); 
            };

        } catch {
            wrapper.innerHTML = `<p style="color:red">Error loading data. Ensure 'bloodrose.csv' is in data folder.</p>`;
        }

        vizContainer.cleanup = () => {
            if(animationTimer) animationTimer.stop();
        };
    }
};

window.SectionBloodrose = SectionBloodrose;
