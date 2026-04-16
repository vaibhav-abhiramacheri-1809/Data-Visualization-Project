
const SectionDiscovery = {
    name: 'The Discovery',

async render(vizContainer, globe, dataLoader) {
    vizContainer.innerHTML = '';

    const imageContainer = document.createElement('div');
    imageContainer.className = 'discovery-image-container';
    imageContainer.style.cssText = `
        position: relative;
        width: 100%;
        max-width: 500px;
        margin: 0 auto;
        padding: 20px;
        background: rgba(0, 0, 0, 0.6);
        backdrop-filter: blur(10px);
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.1);
    `;

    const img = document.createElement('img');
    img.src = '/assets/Stagg_Field_reactor.jpg';
    img.alt = 'Chicago Pile-1 - First Nuclear Reactor';
    img.style.cssText = `
        width: 100%;
        height: auto;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
    `;

    const caption = document.createElement('p');
    caption.textContent = 'Chicago Pile-1 - December 2, 1942';
    caption.style.cssText = `
        margin-top: 10px;
        color: rgba(255, 255, 255, 0.7);
        font-size: 13px;
        font-style: italic;
        text-align: center;
    `;

    imageContainer.appendChild(img);
    imageContainer.appendChild(caption);
    vizContainer.appendChild(imageContainer);
}
}
window.SectionDiscovery = SectionDiscovery;