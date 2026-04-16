class ParticlesBackground {
  constructor(options = {}) {
    this.options = {
      quantity: options.quantity || 150,
      staticity: options.staticity || 50,
      ease: options.ease || 50,
      size: options.size || 0.4,
      color: options.color || "#ffffff",
      vx: options.vx || 0,
      vy: options.vy || 0,
      ...options
    };

    this.canvas = null;
    this.context = null;
    this.container = null;
    this.circles = [];
    this.mouse = { x: 0, y: 0 };
    this.canvasSize = { w: 0, h: 0 };
    this.dpr = window.devicePixelRatio || 1;
    this.rafID = null;
    this.resizeTimeout = null;
    this.rgb = this.hexToRgb(this.options.color);
  }

  hexToRgb(hex) {
    hex = hex.replace("#", "");
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((char) => char + char)
        .join("");
    }
    const hexInt = parseInt(hex, 16);
    const red = (hexInt >> 16) & 255;
    const green = (hexInt >> 8) & 255;
    const blue = hexInt & 255;
    return [red, green, blue];
  }

  init(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) {
      return;
    }

    this.canvas = document.createElement("canvas");
    this.canvas.id = "particles-canvas";
    this.canvas.style.position = "absolute";
    this.canvas.style.top = "0";
    this.canvas.style.left = "0";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.canvas.style.pointerEvents = "none";
    this.canvas.style.zIndex = "0";

    this.container.insertBefore(this.canvas, this.container.firstChild);
    this.context = this.canvas.getContext("2d");

    this.setupMouseTracking();

    this.initCanvas();
    this.animate();

    window.addEventListener("resize", this.handleResize.bind(this));
  }

  setupMouseTracking() {
    const handleMouseMove = (event) => {
      if (this.canvas) {
        const rect = this.canvas.getBoundingClientRect();
        const { w, h } = this.canvasSize;
        const x = event.clientX - rect.left - w / 2;
        const y = event.clientY - rect.top - h / 2;
        const inside = x < w / 2 && x > -w / 2 && y < h / 2 && y > -h / 2;

        if (inside) {
          this.mouse.x = x;
          this.mouse.y = y;
        }
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
  }

  handleResize() {
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
    this.resizeTimeout = setTimeout(() => {
      this.initCanvas();
    }, 200);
  }

  initCanvas() {
    this.resizeCanvas();
    this.drawParticles();
  }

  resizeCanvas() {
    if (this.container && this.canvas && this.context) {
      this.canvasSize.w = this.container.offsetWidth;
      this.canvasSize.h = this.container.offsetHeight;
      this.canvas.width = this.canvasSize.w * this.dpr;
      this.canvas.height = this.canvasSize.h * this.dpr;
      this.canvas.style.width = `${this.canvasSize.w}px`;
      this.canvas.style.height = `${this.canvasSize.h}px`;
      this.context.scale(this.dpr, this.dpr);
    }
  }

  circleParams() {
    const x = Math.floor(Math.random() * this.canvasSize.w);
    const y = Math.floor(Math.random() * this.canvasSize.h);
    const translateX = 0;
    const translateY = 0;
    const size = Math.floor(Math.random() * 2) + this.options.size;
    const alpha = 0;
    const targetAlpha = parseFloat((Math.random() * 0.6 + 0.1).toFixed(1));
    const dx = (Math.random() - 0.5) * 0.1;
    const dy = (Math.random() - 0.5) * 0.1;
    const magnetism = 0.1 + Math.random() * 4;

    return {
      x,
      y,
      translateX,
      translateY,
      size,
      alpha,
      targetAlpha,
      dx,
      dy,
      magnetism
    };
  }

  drawCircle(circle, update = false) {
    if (this.context) {
      const { x, y, translateX, translateY, size, alpha } = circle;
      this.context.translate(translateX, translateY);
      this.context.beginPath();
      this.context.arc(x, y, size, 0, 2 * Math.PI);
      this.context.fillStyle = `rgba(${this.rgb.join(", ")}, ${alpha})`;
      this.context.fill();
      this.context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      if (!update) {
        this.circles.push(circle);
      }
    }
  }

  clearContext() {
    if (this.context) {
      this.context.clearRect(0, 0, this.canvasSize.w, this.canvasSize.h);
    }
  }

  drawParticles() {
    this.clearContext();
    this.circles = [];
    for (let i = 0; i < this.options.quantity; i++) {
      const circle = this.circleParams();
      this.drawCircle(circle);
    }
  }

  remapValue(value, start1, end1, start2, end2) {
    const remapped = ((value - start1) * (end2 - start2)) / (end1 - start1) + start2;
    return remapped > 0 ? remapped : 0;
  }

  animate() {
    this.clearContext();

    this.circles.forEach((circle, i) => {
      const edge = [
        circle.x + circle.translateX - circle.size,
        this.canvasSize.w - circle.x - circle.translateX - circle.size,
        circle.y + circle.translateY - circle.size,
        this.canvasSize.h - circle.y - circle.translateY - circle.size
      ];
      const closestEdge = edge.reduce((a, b) => Math.min(a, b));
      const remapClosestEdge = parseFloat(this.remapValue(closestEdge, 0, 20, 0, 1).toFixed(2));

      if (remapClosestEdge > 1) {
        circle.alpha += 0.02;
        if (circle.alpha > circle.targetAlpha) {
          circle.alpha = circle.targetAlpha;
        }
      } else {
        circle.alpha = circle.targetAlpha * remapClosestEdge;
      }

      circle.x += circle.dx + this.options.vx;
      circle.y += circle.dy + this.options.vy;

      circle.translateX +=
        (this.mouse.x / (this.options.staticity / circle.magnetism) - circle.translateX) /
        this.options.ease;
      circle.translateY +=
        (this.mouse.y / (this.options.staticity / circle.magnetism) - circle.translateY) /
        this.options.ease;

      this.drawCircle(circle, true);

      if (
        circle.x < -circle.size ||
        circle.x > this.canvasSize.w + circle.size ||
        circle.y < -circle.size ||
        circle.y > this.canvasSize.h + circle.size
      ) {
        this.circles.splice(i, 1);
        const newCircle = this.circleParams();
        this.drawCircle(newCircle);
      }
    });

    this.rafID = window.requestAnimationFrame(() => this.animate());
  }

  destroy() {
    if (this.rafID !== null) {
      window.cancelAnimationFrame(this.rafID);
    }
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    this.circles = [];
  }
}
