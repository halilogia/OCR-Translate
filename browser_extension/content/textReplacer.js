// Text Replacer - Phase 3: Processes OCR results into DOM replacements
class TextReplacer {
  #originalElements;
  #replacedElements;
  #container;

  constructor() {
    this.#originalElements = new Map();
    this.#replacedElements = new Map();
    this.#container = null;
    this.scrollOffset = { x: 0, y: 0 };
    this.scaleFactor = { x: 1, y: 1 };
    
    this.init();
  }

  init() {
    this.#container = document.createElement('div');
    this.#container.id = 'manga-translation-container';
    this.#container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 999999;
    `;
    document.body.appendChild(this.#container);
    
    this.updateScrollOffset();
    this.setupScrollListener();
  }

  setupScrollListener() {
    let ticking = false;
    
    const updateOffset = () => {
      this.updateScrollOffset();
      this.repositionAllElements();
      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(updateOffset);
        ticking = true;
      }
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (!ticking) {
        requestAnimationFrame(updateOffset);
        ticking = true;
      }
    }, { passive: true });
  }

  updateScrollOffset() {
    this.scrollOffset.x = window.scrollX;
    this.scrollOffset.y = window.scrollY;
  }

  calculateScaleFactor() {
    const testElement = document.createElement('div');
    testElement.style.cssText = `
      position: absolute;
      left: 0;
      top: 0;
      width: 100px;
      height: 100px;
    `;
    this.#container.appendChild(testElement);
    
    const rect = testElement.getBoundingClientRect();
    testElement.remove();
    
    this.scaleFactor.x = rect.width / 100;
    this.scaleFactor.y = rect.height / 100;
  }

  processOCRResults(ocrResults) {
    const results = [];
    
    for (const result of ocrResults) {
      try {
        const processed = this.processTextRegion(result);
        if (processed) {
          results.push(processed);
        }
      } catch (error) {
        console.error('Error processing text region:', error);
      }
    }
    
    return results;
  }

  processTextRegion(ocrResult) {
    if (!ocrResult.text || !ocrResult.boundingBox) {
      return null;
    }

    const boundingBox = ocrResult.boundingBox;
    const domCoordinates = this.mapBoundingBoxToDOM(boundingBox);
    
    const textContainer = this.createTextContainer({
      x: domCoordinates.x,
      y: domCoordinates.y,
      width: domCoordinates.width,
      height: domCoordinates.height,
      originalText: ocrResult.text,
      translatedText: ocrResult.translatedText || ocrResult.text,
      confidence: ocrResult.confidence || 1,
      language: ocrResult.language || 'ja',
      fontSize: ocrResult.fontSize || this.estimateFontSize(boundingBox),
      fontColor: ocrResult.fontColor || '#000000',
      isVertical: ocrResult.isVertical ?? this.detectVerticalText(ocrResult.text),
      furigana: ocrResult.furigana || null,
      panelId: ocrResult.panelId || null
    });

    const elementId = this.generateUniqueId();
    this.#originalElements.set(elementId, {
      originalText: ocrResult.text,
      boundingBox: boundingBox,
      timestamp: Date.now()
    });
    
    this.#replacedElements.set(elementId, {
      container: textContainer,
      translatedText: ocrResult.translatedText || ocrResult.text,
      originalText: ocrResult.text
    });

    return {
      elementId,
      container: textContainer,
      coordinates: domCoordinates
    };
  }

  mapBoundingBoxToDOM(boundingBox) {
    this.calculateScaleFactor();
    
    const x = boundingBox.x * this.scaleFactor.x - this.scrollOffset.x;
    const y = boundingBox.y * this.scaleFactor.y - this.scrollOffset.y;
    const width = boundingBox.width * this.scaleFactor.x;
    const height = boundingBox.height * this.scaleFactor.y;
    
    return { x, y, width, height };
  }

  createTextContainer(config) {
    const container = document.createElement('div');
    container.className = 'manga-text-container';
    container.dataset.originalText = config.originalText;
    container.dataset.translatedText = config.translatedText;
    container.dataset.elementId = config.elementId;

    const fontSize = Math.max(8, Math.min(config.fontSize, 72));
    const lineHeight = config.isVertical ? fontSize : fontSize * 1.4;

    container.style.cssText = `
      position: absolute;
      left: ${config.x}px;
      top: ${config.y}px;
      min-width: ${config.width}px;
      min-height: ${config.height}px;
      font-family: "Yu Mincho", "Hiragino Mincho ProN", "MS Mincho", serif;
      font-size: ${fontSize}px;
      line-height: ${lineHeight}px;
      color: ${config.fontColor};
      background: transparent;
      pointer-events: auto;
      cursor: pointer;
      writing-mode: ${config.isVertical ? 'vertical-rl' : 'horizontal-tb'};
      text-orientation: ${config.isVertical ? 'upright' : 'mixed'};
      transform-origin: top left;
      white-space: pre-wrap;
      word-break: break-all;
    `;

    if (config.isVertical) {
      container.style.textOrientation = 'upright';
      container.style.height = `${config.height}px`;
    }

    container.textContent = config.translatedText;

    if (config.furigana && config.furigana.length > 0) {
      this.addFurigana(container, config.furigana, config.isVertical, fontSize);
    }

    container.addEventListener('click', (e) => this.handleTextClick(e, container));
    container.addEventListener('mouseenter', (e) => this.handleTextHover(e, container));
    container.addEventListener('mouseleave', (e) => this.handleTextLeave(e, container));

    this.#container.appendChild(container);
    
    return container;
  }

  addFurigana(container, furigana, isVertical, baseFontSize) {
    const furiganaContainer = document.createElement('span');
    furiganaContainer.className = 'manga-furigana';
    
    const furiganaFontSize = baseFontSize * 0.4;
    furiganaContainer.style.cssText = `
      display: inline-block;
      font-size: ${furiganaFontSize}px;
      line-height: 1.2;
      ${isVertical ? 'margin-left: 4px; text-align: center;' : 'margin-bottom: 2px;'}
    `;

    for (const [kanji, reading] of furigana) {
      const ruby = document.createElement('ruby');
      ruby.style.display = 'inline';
      
      const rt = document.createElement('rt');
      rt.textContent = reading;
      rt.style.cssText = `
        font-size: ${furiganaFontSize}px;
        line-height: 1;
      `;
      
      const rb = document.createElement('span');
      rb.textContent = kanji;
      
      ruby.appendChild(rb);
      ruby.appendChild(rt);
      furiganaContainer.appendChild(ruby);
    }

    if (isVertical) {
      container.insertBefore(furiganaContainer, container.firstChild);
    } else {
      container.insertBefore(furiganaContainer, container.firstChild);
    }
  }

  estimateFontSize(boundingBox) {
    const height = boundingBox.height || 20;
    const textLength = boundingBox.text?.length || 1;
    const estimatedSize = height / (textLength > 3 ? 1.5 : 1);
    return Math.max(10, Math.min(estimatedSize, 48));
  }

  detectVerticalText(text) {
    const japaneseRegex = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/;
    return japaneseRegex.test(text);
  }

  handleTextClick(event, container) {
    event.stopPropagation();
    
    const original = container.dataset.originalText;
    const translated = container.dataset.translatedText;
    const currentText = container.textContent;
    
    if (currentText === translated) {
      container.textContent = original;
    } else {
      container.textContent = translated;
    }
  }

  handleTextHover(event, container) {
    container.style.filter = 'brightness(1.1)';
    container.style.outline = '1px dashed rgba(255, 107, 53, 0.5)';
  }

  handleTextLeave(event, container) {
    container.style.filter = '';
    container.style.outline = 'none';
  }

  repositionAllElements() {
    for (const [elementId, replaced] of this.#replacedElements) {
      const original = this.#originalElements.get(elementId);
      if (!original || !original.boundingBox) continue;

      const newCoords = this.mapBoundingBoxToDOM(original.boundingBox);
      
      replaced.container.style.left = `${newCoords.x}px`;
      replaced.container.style.top = `${newCoords.y}px`;
    }
  }

  undo(elementId) {
    const replaced = this.#replacedElements.get(elementId);
    if (!replaced) return false;

    replaced.container.remove();
    this.#replacedElements.delete(elementId);
    this.#originalElements.delete(elementId);
    
    return true;
  }

  undoAll() {
    for (const [elementId] of this.#replacedElements) {
      this.undo(elementId);
    }
  }

  getElementById(elementId) {
    return this.#replacedElements.get(elementId);
  }

  getAllElements() {
    return Array.from(this.#replacedElements.entries()).map(([id, data]) => ({
      id,
      originalText: data.originalText,
      translatedText: data.translatedText,
      container: data.container
    }));
  }

  generateUniqueId() {
    return `manga-text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  destroy() {
    this.undoAll();
    if (this.#container && this.#container.parentNode) {
      this.#container.parentNode.removeChild(this.#container);
    }
    this.#originalElements.clear();
    this.#replacedElements.clear();
  }
}

const textReplacer = new TextReplacer();
