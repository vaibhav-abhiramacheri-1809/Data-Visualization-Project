const VizLoader = {
    showLoading(container, message = 'Loading visualization...', color = 'var(--against-red)') {
        container.innerHTML = '';

        const loadingIndicator = document.createElement('div');
        loadingIndicator.className = 'viz-loading-indicator';
        loadingIndicator.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100%;
            color: #fff;
            gap: 1rem;
            padding: 2rem;
        `;

        loadingIndicator.innerHTML = `
            <div class="spinner" style="
                border: 3px solid rgba(255, 255, 255, 0.1);
                border-top: 3px solid ${color};
                border-radius: 50%;
                width: 50px;
                height: 50px;
                animation: viz-spin 1s linear infinite;
            "></div>
            <div style="font-size: 0.9rem; opacity: 0.8; text-align: center;">${message}</div>
        `;

        if (!document.getElementById('viz-loader-styles')) {
            const style = document.createElement('style');
            style.id = 'viz-loader-styles';
            style.textContent = `
                @keyframes viz-spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `;
            document.head.appendChild(style);
        }

        container.appendChild(loadingIndicator);
        return loadingIndicator;
    },

    async hideLoading(container, content, delay = 0) {
        if (delay > 0) {
            await new Promise(resolve => setTimeout(resolve, delay));
        }

        container.innerHTML = '';
        container.appendChild(content);
    },

    async withLoading(container, message, renderFn, color = 'var(--against-red)') {
        this.showLoading(container, message, color);

        await new Promise(resolve => setTimeout(resolve, 100));

        try {
            const content = await renderFn();

            await this.hideLoading(container, content);
        } catch (error) {
            container.innerHTML = '';
            const errorElement = document.createElement('div');
            errorElement.style.cssText = `
                padding: 2rem;
                color: #ff6b6b;
                text-align: center;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                height: 100%;
                gap: 0.5rem;
            `;
            errorElement.innerHTML = `
                <div style="font-size: 2rem;">⚠️</div>
                <div style="font-weight: bold;">Failed to load visualization</div>
                <div style="font-size: 0.85rem; opacity: 0.8;">${error.message}</div>
            `;
            container.appendChild(errorElement);
        }
    }
};
window.VizLoader = VizLoader;
