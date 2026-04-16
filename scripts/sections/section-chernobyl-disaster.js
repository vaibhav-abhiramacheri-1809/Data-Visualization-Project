const SectionChernobylDisaster = {
    name: "Chernobyl Radiation Disaster",
    animationFrame: null,
    isPlaying: false,
    globe: null,
    originalGlobeState: null,
    isInitialized: false,

    async render(vizContainer, globe, dataLoader) {
        this.globe = globe;
        this.isInitialized = false;
        vizContainer.innerHTML = "";
        
        if (this.animationFrame) {
            clearTimeout(this.animationFrame);
            this.animationFrame = null;
        }
        this.isPlaying = false;
        
        this.globe.clearOverlay();
        this.globe.svg.selectAll('.chernobyl-layer').remove();

        const uiContainer = document.createElement("div");
        uiContainer.style.cssText = `
            position: absolute;
            bottom: 300px;
            left: 50%;
            transform: translateX(-30%);
            width: 90%;
            max-width: 600px;
            background: rgba(13, 13, 13, 0.85);
            border: 1px solid rgba(255, 255, 255, 0.15);
            padding: 20px;
            border-radius: 12px;
            backdrop-filter: blur(5px);
            z-index: 100;
            text-align: center;
            display: flex;
            flex-direction: column;
            gap: 15px;
        `;

        const dateLabel = document.createElement("div");
        dateLabel.style.cssText = `
            color: #4ade80;
            font-size: 1.2rem;
            font-weight: bold;
            font-family: monospace;
        `;
        dateLabel.innerText = "Loading Data...";
        uiContainer.appendChild(dateLabel);

        const slider = document.createElement("input");
        slider.type = "range";
        slider.style.cssText = `
            width: 100%;
            cursor: pointer;
            accent-color: #4ade80;
        `;
        slider.disabled = true;
        uiContainer.appendChild(slider);

        const controlsDiv = document.createElement("div");
        controlsDiv.style.cssText = `
            display: flex;
            justify-content: center;
            gap: 10px;
        `;

        const createBtn = (text, color = "#fff") => {
            const btn = document.createElement("button");
            btn.innerText = text;
            btn.style.cssText = `
                background: rgba(255, 255, 255, 0.1);
                border: 1px solid rgba(255, 255, 255, 0.2);
                color: ${color};
                padding: 8px 16px;
                border-radius: 6px;
                cursor: pointer;
                font-weight: bold;
                transition: background 0.2s;
            `;
            btn.onmouseover = () => btn.style.background = "rgba(255, 255, 255, 0.2)";
            btn.onmouseout = () => btn.style.background = "rgba(255, 255, 255, 0.1)";
            return btn;
        };

        const btnPlay = createBtn("▶ Play", "#4ade80");
        const btnPause = createBtn("⏸ Pause");
        const btnReset = createBtn("↺ Reset", "#ff4757");

        controlsDiv.appendChild(btnPlay);
        controlsDiv.appendChild(btnPause);
        controlsDiv.appendChild(btnReset);
        uiContainer.appendChild(controlsDiv);

        vizContainer.appendChild(uiContainer);

        let data;
        try {
            const raw = await dataLoader.loadCSV("Chernobyl_Chemical_Radiation.csv");
            const timeParser = d3.timeParse("%y/%m/%d"); 

            data = raw.map(d => ({
                Longitude: +d.Longitude,
                Latitude: +d.Latitude,
                Intensity: (+d["I_131_(Bq/m3)"] || 0) + (+d["Cs_134_(Bq/m3)"] || 0) + (+d["Cs_137_(Bq/m3)"] || 0),
                Date: timeParser(d.Date)
            })).filter(d => d.Date && !isNaN(d.Longitude) && !isNaN(d.Latitude));

        } catch (err) {
            console.error("Data load error:", err);
            dateLabel.innerText = "Error loading data.";
            dateLabel.style.color = "#ff4757";
            return;
        }

        if (!data || data.length === 0) {
            dateLabel.innerText = "No data available.";
            return;
        }

        if (!this.originalGlobeState) {
            this.originalGlobeState = {
                lat: 0,
                lon: 0,
                scale: globe.config.globeRadius || 400
            };
        }
        
        const currentRotate = globe.projection.rotate();
        const currentScale = globe.projection.scale();
        this.preAnimationState = {
            lat: -currentRotate[1],
            lon: -currentRotate[0],
            scale: currentScale
        };

        globe.addHighlight('Ukraine', {
            stroke: '#ff4757',
            fill: 'rgba(255, 71, 87, 0.2)',
            lineWidth: 2
        });

        await globe.animateGlobeTo({
            lat: 51.28,
            lon: 30.22,
            scale: 600,
            duration: 2000
        });

        const dataByDate = d3.group(data, d => d.Date.getTime());
        const timestamps = Array.from(dataByDate.keys()).sort(d3.ascending);
        
        slider.min = 0;
        slider.max = timestamps.length - 1;
        slider.value = 0;
        slider.disabled = false;

        const layer = globe.svg.append("g").attr("class", "chernobyl-layer");
        const geoCircle = d3.geoCircle().radius(d => 0.4 + (Math.sqrt(d.Intensity) * 0.05));

        this.isPlaying = false;
        this.animationFrame = null;

        const self = this;

        function drawFrame(index) {
            const timestamp = timestamps[index];
            const dayData = dataByDate.get(timestamp) || [];
            const currentDate = new Date(timestamp);

            dateLabel.innerText = d3.timeFormat("%B %d, %Y")(currentDate);

            const points = layer.selectAll("path.radiation-cloud")
                .data(dayData);

            points.exit().remove();

            points.enter()
                .append("path")
                .attr("class", "radiation-cloud reproject")
                .attr("fill", "rgba(74, 222, 128, 0.3)")
                .attr("stroke", "rgba(74, 222, 128, 0.8)")
                .attr("stroke-width", 0.5)
                .merge(points)
                .datum(d => geoCircle.center([d.Longitude, d.Latitude])(d))
                .attr("d", globe.pathSvg);
        }

        const loop = (function() {
            if (!self.isPlaying || !self.isInitialized) return;

            let nextIndex = (+slider.value + 1);
            if (nextIndex >= timestamps.length) {
                nextIndex = 0;
            }

            slider.value = nextIndex;
            drawFrame(nextIndex);

            if (self.isPlaying && self.isInitialized) {
                self.animationFrame = setTimeout(loop, 400);
            }
        });


        drawFrame(0);

        this.cleanupEventListeners = () => {
            slider.removeEventListener('input', this.handleSliderInput);
            btnPlay.removeEventListener('click', this.handlePlayClick);
            btnPause.removeEventListener('click', this.handlePauseClick);
            btnReset.removeEventListener('click', this.handleResetClick);
        };

        this.handleSliderInput = (e) => {
            this.isPlaying = false;
            clearTimeout(this.animationFrame);
            drawFrame(+e.target.value);
        };

        this.handlePlayClick = () => {
            if (!this.isPlaying) {
                this.isPlaying = true;
                loop();
            }
        };

        this.handlePauseClick = () => {
            this.isPlaying = false;
            clearTimeout(this.animationFrame);
        };

        this.handleResetClick = () => {
            this.isPlaying = false;
            clearTimeout(this.animationFrame);
            slider.value = 0;
            drawFrame(0);
        };

        slider.addEventListener('input', this.handleSliderInput);
        btnPlay.addEventListener('click', this.handlePlayClick);
        btnPause.addEventListener('click', this.handlePauseClick);
        btnReset.addEventListener('click', this.handleResetClick);

        this.isInitialized = true;

        this.isPlaying = true;
        setTimeout(() => {
            if (this.isPlaying && this.isInitialized) {
                loop();
            }
        }, 800); 
    },

    cleanup() {
        
        this.isPlaying = false;
        this.isInitialized = false;
        
        if (this.animationFrame) {
            clearTimeout(this.animationFrame);
            this.animationFrame = null;
        }
        
        if (this.globe) {
            if (this.globe.svg) {
                this.globe.svg.selectAll('.chernobyl-layer').remove();
            }
            
            this.globe.clearHighlights();
            
        }

        if (this.cleanupEventListeners) {
            this.cleanupEventListeners();
            this.cleanupEventListeners = null;
        }
        
        this.originalGlobeState = null;
        this.preAnimationState = null;
        
        this.globe = null;
    }
};

window.SectionChernobylDisaster = SectionChernobylDisaster;