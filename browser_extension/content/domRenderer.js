// DOM Renderer - Phase 3: Manga-style text rendering
class DOMRenderer {
  #textElements;
  #config;

  constructor(config = {}) {
    this.#textElements = new Map();
    this.#config = {
      defaultFontFamily: '"Yu Mincho", "Hiragino Mincho ProN", "MS Mincho", serif',
      defaultFontSize: 16,
      defaultColor: '#000000',
      bubbleBackground: 'rgba(255, 255, 255, 0.95)',
      bubbleBorder: '1px solid #ccc',
      bubbleShadow: '0 2px 10px rgba(0, 0, 0, 0.2)',
      showOriginalOnHover: config.showOriginalOnHover ?? false,
      showTranslationOnClick: config.showTranslationOnClick ?? true,
      animationDuration: 200,
      ...config
    };
  }

  renderText(textData) {
    const element = this.createTextElement(textData);
    const id = this.generateId();
    this.#textElements.set(id, { element, ...textData });
    return { id, element };
  }

  createTextElement(textData) {
    const {
      text,
      translation,
      position,
      isVertical = this.detectVerticalText(text),
      fontSize,
      fontFamily,
      fontColor,
      backgroundColor = 'transparent',
      hasFurigana = false,
      furiganaData = [],
      textAlign = 'center',
      rotation = 0,
      opacity = 1
    } = textData;

    const container = document.createElement('div');
    container.className = 'manga-rendered-text';
    container.dataset.text = text;
    container.dataset.translation = translation || text;

    const computedStyle = this.computeTextStyle({
      position,
      isVertical,
      fontSize,
      fontFamily,
      fontColor,
      backgroundColor,
      textAlign,
      rotation,
      opacity
    });

    Object.assign(container.style, computedStyle);

    if (hasFurigana && furiganaData.length > 0) {
      this.renderWithFurigana(container, text, furiganaData, isVertical, fontSize);
    } else {
      container.textContent = text;
    }

    this.attachEventHandlers(container, textData);
    
    return container;
  }

  computeTextStyle(styleConfig) {
    const {
      position,
      isVertical,
      fontSize = this.#config.defaultFontSize,
      fontFamily = this.#config.defaultFontFamily,
      fontColor = this.#config.defaultColor,
      backgroundColor,
      textAlign,
      rotation,
      opacity
    } = styleConfig;

    const style = {
      position: 'absolute',
      left: `${position.x}px`,
      top: `${position.y}px`,
      fontFamily,
      fontSize: `${fontSize}px`,
      color: fontColor,
      background: backgroundColor,
      textAlign,
      opacity,
      transition: `all ${this.#config.animationDuration}ms ease`
    };

    if (isVertical) {
      style.writingMode = 'vertical-rl';
      style.textOrientation = 'upright';
      style.height = `${position.height}px`;
    } else {
      style.writingMode = 'horizontal-tl';
      style.textOrientation = 'mixed';
      style.width = `${position.width}px`;
      style.whiteSpace = 'pre-wrap';
      style.wordBreak = 'break-all';
    }

    if (rotation !== 0) {
      style.transform = `rotate(${rotation}deg)`;
      style.transformOrigin = 'center center';
    }

    return style;
  }

  renderWithFurigana(container, text, furiganaData, isVertical, baseFontSize) {
    container.innerHTML = '';

    const furiganaFontSize = baseFontSize * 0.35;
    
    const processed = this.parseTextWithFurigana(text, furiganaData);
    
    for (const segment of processed) {
      if (segment.type === 'furigana') {
        const ruby = document.createElement('ruby');
        ruby.style.display = 'inline';
        ruby.style.marginRight = isVertical ? '0.2em' : '0';
        
        const rb = document.createElement('rb');
        rb.textContent = segment.kanji;
        rb.style.fontSize = `${baseFontSize}px`;
        
        const rt = document.createElement('rt');
        rt.textContent = segment.reading;
        rt.style.fontSize = `${furiganaFontSize}px`;
        rt.style.lineHeight = '1';
        rt.style.color = '#666';
        rt.style.whiteSpace = 'nowrap';
        
        ruby.appendChild(rb);
        ruby.appendChild(rt);
        container.appendChild(ruby);
      } else {
        const span = document.createElement('span');
        span.textContent = segment.text;
        span.style.fontSize = `${baseFontSize}px`;
        container.appendChild(span);
      }
    }
  }

  parseTextWithFurigana(text, furiganaData) {
    const result = [];
    let currentIndex = 0;

    const sortedFurigana = [...furiganaData].sort((a, b) => a.position - b.position);

    for (const furigana of sortedFurigana) {
      if (furigana.position > currentIndex) {
        result.push({
          type: 'text',
          text: text.slice(currentIndex, furigana.position)
        });
      }

      result.push({
        type: 'furigana',
        kanji: furigana.kanji,
        reading: furigana.reading
      });

      currentIndex = furigana.position + (furigana.kanji?.length || 1);
    }

    if (currentIndex < text.length) {
      result.push({
        type: 'text',
        text: text.slice(currentIndex)
      });
    }

    return result;
  }

  detectVerticalText(text) {
    const japaneseChars = text.match(/[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/g);
    const totalChars = text.replace(/[\s\d\w]/g, '').length;
    return japaneseChars && japaneseChars.length / totalChars > 0.3;
  }

  attachEventHandlers(element, textData) {
    const { showOriginal, showTranslation, onClick } = textData;

    element.addEventListener('click', (e) => {
      e.stopPropagation();
      
      if (this.#config.showTranslationOnClick) {
        const current = element.dataset.text;
        const original = element.dataset.text;
        const translation = element.dataset.translation;
        
        element.textContent = current === translation ? original : translation;
      }
      
      if (onClick) onClick(e, textData);
    });

    if (this.#config.showOriginalOnHover) {
      element.addEventListener('mouseenter', () => {
        element.dataset.originalText = element.textContent;
        element.textContent = textData.translation || textData.text;
      });
      
      element.addEventListener('mouseleave', () => {
        element.textContent = element.dataset.originalText;
      });
    }
  }

  batchRender(textDataArray) {
    const results = [];
    
    for (const textData of textDataArray) {
      try {
        const result = this.renderText(textData);
        results.push(result);
      } catch (error) {
        console.error('Error rendering text:', error);
      }
    }
    
    return results;
  }

  updatePosition(id, newPosition) {
    const elementData = this.#textElements.get(id);
    if (!elementData) return false;

    elementData.element.style.left = `${newPosition.x}px`;
    elementData.element.style.top = `${newPosition.y}px`;
    elementData.position = newPosition;
    
    return true;
  }

  updateText(id, newText, newTranslation) {
    const elementData = this.#textElements.get(id);
    if (!elementData) return false;

    elementData.element.dataset.text = newText;
    elementData.element.dataset.translation = newTranslation || newText;
    elementData.text = newText;
    elementData.translation = newTranslation;
    elementData.element.textContent = newText;
    
    return true;
  }

  removeText(id) {
    const elementData = this.#textElements.get(id);
    if (!elementData) return false;

    elementData.element.remove();
    this.#textElements.delete(id);
    
    return true;
  }

  removeAllText() {
    for (const [, data] of this.#textElements) {
      data.element.remove();
    }
    this.#textElements.clear();
  }

  getTextElement(id) {
    const elementData = this.#textElements.get(id);
    return elementData?.element || null;
  }

  getAllTextElements() {
    return Array.from(this.#textElements.entries()).map(([id, data]) => ({
      id,
      element: data.element,
      text: data.text,
      translation: data.translation,
      position: data.position
    }));
  }

  setVisibility(id, visible) {
    const elementData = this.#textElements.get(id);
    if (!elementData) return false;

    elementData.element.style.display = visible ? 'block' : 'none';
    return true;
  }

  setOpacity(id, opacity) {
    const elementData = this.#textElements.get(id);
    if (!elementData) return false;

    elementData.element.style.opacity = opacity;
    return true;
  }

  highlightText(id, highlight = true) {
    const elementData = this.#textElements.get(id);
    if (!elementData) return false;

    if (highlight) {
      elementData.element.style.outline = '2px solid #ff6b35';
      elementData.element.style.borderRadius = '2px';
      elementData.element.style.background = 'rgba(255, 107, 53, 0.1)';
    } else {
      elementData.element.style.outline = 'none';
      elementData.element.style.background = 'transparent';
    }
    
    return true;
  }

  generateId() {
    return `manga-text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  updateConfig(newConfig) {
    this.#config = { ...this.#config, ...newConfig };
  }

  destroy() {
    this.removeAllText();
  }
}

const domRenderer = new DOMRenderer();
