const SectionProliferation = {
    name: 'Nuclear Proliferation',

    async render(vizContainer, globe, dataLoader) {
        vizContainer.innerHTML = '';
        let testData = [];
        try {
            testData = await dataLoader.loadCSV('number-of-nuclear-weapons-tests.csv');
        } catch {
        }
        const timeline = new NuclearProliferationTimeline(globe, dataLoader);
        timeline.setTestData(testData);
        
        await timeline.initialize(vizContainer.id);

        return timeline;
    }
};
window.SectionProliferation = SectionProliferation;