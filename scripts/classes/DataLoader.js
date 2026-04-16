class DataLoader {
    constructor() {
        this.cache = new Map();
    }

    async loadWorldData(url) {
        if (this.cache.has('world')) {
            return this.cache.get('world');
        }

        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const topology = await response.json();
            const countries = topojson.feature(topology, topology.objects.countries);

            const countryLookup = new Map();
            countries.features.forEach(feature => {
                if (feature.properties && feature.properties.name) {
                    countryLookup.set(feature.properties.name, feature);
                }
                if (feature.id) {
                    countryLookup.set(feature.id, feature);
                }
            });

            const worldData = { topology, countries, countryLookup };
            this.cache.set('world', worldData);
            return worldData;

        } catch (error) {
            throw new Error(`Failed to load world data: ${error.message}`);
        }
    }

    async loadCSV(filename) {
        if (this.cache.has(filename)) {
            return this.cache.get(filename);
        }

        try {
            const response = await fetch(`data/${filename}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const csvText = await response.text();
            const data = this.parseCSV(csvText);

            this.cache.set(filename, data);
            return data;

        } catch (error) {
            throw new Error(`Failed to load ${filename}: ${error.message}`);
        }
    }

    parseCSV(csvText) {
        const lines = csvText.trim().split('\n');
        const headers = lines[0].split(',');

        return lines.slice(1).map(line => {
            const values = line.split(',');
            const obj = {};
            headers.forEach((header, i) => {
                let value = values[i];
                if (value && !isNaN(value) && !isNaN(parseFloat(value))) {
                    value = parseFloat(value);
                }
                obj[header.trim()] = value;
            });
            return obj;
        });
    }

    getCachedData(key) {
        return this.cache.get(key);
    }

    setCachedData(key, data) {
        this.cache.set(key, data);
    }
}
