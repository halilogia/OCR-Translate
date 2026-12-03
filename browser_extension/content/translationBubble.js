// Translation Bubble - Phase 3: Optional UI overlays for translations
class TranslationBubble {
  #bubbles;
  #container;
  #config;
  #activeBubble;
  #hoverDelay;
  #clickDelay;

  #hoverDelayTimer;

  constructor(config = {}) {
    this.#bubbles = new Map();
    this.#activeBubble = null;
    this.#hoverDelay = config.hoverDelay ?? 300;
    this.#clickDelay = config.clickDelay ?? 0;
    this.#config = {
      position: 'top',
      maxWidth: 300,
      maxHeight: 200,
      offset: 10,
      animationDuration: 200,
      showCloseButton: true,
      allowHTML: false,
      triggerMode: config.triggerMode || 'hover',
      ...config
    };

    this.#container = this.createContainer();
    this.init();
  }

  createContainer() {
    const container = document.createElement('div');
    container.id = 'manga-translation-bubbles';
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 999998;
    `;
    document.body.appendChild(container);
    return container;
  }

  init() {
    this.setupGlobalListeners();
  }

  setupGlobalListeners() {
    document.addEventListener('click', (e) => {
      if (this.#config.triggerMode === 'click') {
        const target = e.target.closest('[data-translation-id]');
        if (target) {
          const id = target.dataset.translationId;
          this.toggleBubble(id);
        } else if (this.#activeBubble) {
          this.hideBubble(this.#activeBubble);
        }
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (this.#config.triggerMode === 'hover') {
        const target = e.target.closest('[data-has-translation]');
        if (target && target.dataset.hasTranslation === 'true') {
          const id = target.dataset.translationId;
          if (id && id !== this.#activeBubble) {
            this.showBubble(id);
          }
        }
      }
    });
  }

  createBubble(targetElement, translationData) {
    const id = this.generateId();
    
    const bubble = document.createElement('div');
    bubble.id = `translation-bubble-${id}`;
    bubble.className = 'manga-translation-bubble';
    bubble.dataset.translationId = id;
    
    bubble.style.cssText = `
      position: absolute;
      pointer-events: auto;
      max-width: ${this.#config.maxWidth}px;
      max-height: ${this.#config.maxHeight}px;
      background: ${this.#config.bubbleBackground || 'rgba(255, 255, 255, 0.95)'};
      border: ${this.#config.bubbleBorder || '1px solid #ccc'};
      border-radius: 8px;
      padding: 12px 16px;
      box-shadow: ${this.#config.bubbleShadow || '0 2px 10px rgba(0, 0, 0, 0.2)'};
      font-size: 14px;
      line-height: 1.5;
      color: #333;
      opacity: 0;
      transform: translateY(5px);
      transition: opacity ${this.#config.animationDuration}ms ease, transform ${this.#config.animationDuration}ms ease;
      overflow-y: auto;
      z-index: 999999;
    `;

    const content = this.createBubbleContent(translationData);
    bubble.appendChild(content);

    if (this.#config.showCloseButton) {
      const closeBtn = document.createElement('button');
      closeBtn.className = 'bubble-close-btn';
      closeBtn.innerHTML = '&times;';
      closeBtn.style.cssText = `
        position: absolute;
        top: 4px;
        right: 8px;
        background: none;
        border: none;
        font-size: 18px;
        color: #999;
        cursor: pointer;
        padding: 0;
        line-height: 1;
      `;
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.hideBubble(id);
      });
      bubble.appendChild(closeBtn);
    }

    targetElement.dataset.translationId = id;
    targetElement.dataset.hasTranslation = 'true';

    this.#bubbles.set(id, {
      bubble,
      targetElement,
      translationData,
      visible: false,
      position: this.#config.position
    });

    this.#container.appendChild(bubble);
    
    return id;
  }

  createBubbleContent(translationData) {
    const content = document.createElement('div');
    content.className = 'bubble-content';

    if (this.#config.allowHTML && translationData.htmlContent) {
      content.innerHTML = translationData.htmlContent;
    } else {
      if (translationData.originalText) {
        const originalLabel = document.createElement('div');
        originalLabel.className = 'original-label';
        originalLabel.style.cssText = `
          font-size: 11px;
          color: #888;
          margin-bottom: 4px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        `;
        originalLabel.textContent = 'Original';
        
        const originalText = document.createElement('div');
        originalText.className = 'original-text';
        originalText.style.cssText = `
          font-size: 13px;
          color: #666;
          margin-bottom: 8px;
          word-break: break-word;
        `;
        originalText.textContent = translationData.originalText;
        
        content.appendChild(originalLabel);
        content.appendChild(originalText);
      }

      const translatedLabel = document.createElement('div');
      translatedLabel.className = 'translated-label';
      translatedLabel.style.cssText = `
        font-size: 11px;
        color: #888;
        margin-bottom: 4px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      `;
      translatedLabel.textContent = 'Translation';

      const translatedText = document.createElement('div');
      translatedText.className = 'translated-text';
      translatedText.style.cssText = `
        font-size: 15px;
        color: #222;
        font-weight: 500;
        word-break: break-word;
      `;
      translatedText.textContent = translationData.translatedText;

      content.appendChild(translatedLabel);
      content.appendChild(translatedText);

      if (translationData.pronunciation) {
        const pronunciation = document.createElement('div');
        pronunciation.className = 'pronunciation';
        pronunciation.style.cssText = `
          font-size: 12px;
          color: #666;
          margin-top: 8px;
          font-style: italic;
        `;
        pronunciation.textContent = translationData.pronunciation;
        content.appendChild(pronunciation);
      }

      if (translationData.notes) {
        const notes = document.createElement('div');
        notes.className = 'notes';
        notes.style.cssText = `
          font-size: 11px;
          color: #888;
          margin-top: 8px;
          padding-top: 8px;
          border-top: 1px solid #eee;
        `;
        notes.textContent = translationData.notes;
        content.appendChild(notes);
      }
    }

    return content;
  }

  calculatePosition(targetElement, bubbleElement) {
    const targetRect = targetElement.getBoundingClientRect();
    const bubbleRect = bubbleElement.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let x, y;
    const offset = this.#config.offset;

    switch (this.#config.position) {
      case 'top':
        x = targetRect.left + (targetRect.width - bubbleRect.width) / 2;
        y = targetRect.top - bubbleRect.height - offset;
        break;
      case 'bottom':
        x = targetRect.left + (targetRect.width - bubbleRect.width) / 2;
        y = targetRect.bottom + offset;
        break;
      case 'left':
        x = targetRect.left - bubbleRect.width - offset;
        y = targetRect.top + (targetRect.height - bubbleRect.height) / 2;
        break;
      case 'right':
        x = targetRect.right + offset;
        y = targetRect.top + (targetRect.height - bubbleRect.height) / 2;
        break;
      default:
        x = targetRect.left + (targetRect.width - bubbleRect.width) / 2;
        y = targetRect.top - bubbleRect.height - offset;
    }

    if (x < 10) x = 10;
    if (x + bubbleRect.width > viewportWidth - 10) {
      x = viewportWidth - bubbleRect.width - 10;
    }
    if (y < 10) y = targetRect.bottom + offset;
    if (y + bubbleRect.height > viewportHeight - 10) {
      y = viewportHeight - bubbleRect.height - 10;
    }

    return { x, y };
  }

  showBubble(id) {
    const bubbleData = this.#bubbles.get(id);
    if (!bubbleData) return;

    if (this.#config.triggerMode === 'hover') {
      clearTimeout(this.#hoverDelayTimer);
      
      this.#hoverDelayTimer = setTimeout(() => {
        this.displayBubble(bubbleData);
      }, this.#hoverDelay);
    } else {
      this.displayBubble(bubbleData);
    }
  }

  displayBubble(bubbleData) {
    const { bubble, targetElement, visible } = bubbleData;
    
    if (visible) return;

    const position = this.calculatePosition(targetElement, bubble);
    bubble.style.left = `${position.x}px`;
    bubble.style.top = `${position.y}px`;
    bubble.style.opacity = '1';
    bubble.style.transform = 'translateY(0)';

    bubbleData.visible = true;
    this.#activeBubble = bubbleData.bubble.id;
  }

  hideBubble(id) {
    const bubbleData = this.#bubbles.get(id);
    if (!bubbleData || !bubbleData.visible) return;

    const { bubble } = bubbleData;
    bubble.style.opacity = '0';
    bubble.style.transform = 'translateY(5px)';

    bubbleData.visible = false;
    
    if (this.#activeBubble === bubble.id) {
      this.#activeBubble = null;
    }
  }

  toggleBubble(id) {
    const bubbleData = this.#bubbles.get(id);
    if (!bubbleData) return;

    if (bubbleData.visible) {
      this.hideBubble(id);
    } else {
      this.showBubble(id);
    }
  }

  updateTranslation(id, newTranslationData) {
    const bubbleData = this.#bubbles.get(id);
    if (!bubbleData) return false;

    bubbleData.translationData = { ...bubbleData.translationData, ...newTranslationData };
    
    const content = bubbleData.bubble.querySelector('.bubble-content');
    if (content) {
      const newContent = this.createBubbleContent(bubbleData.translationData);
      content.replaceWith(newContent);
    }

    return true;
  }

  removeBubble(id) {
    const bubbleData = this.#bubbles.get(id);
    if (!bubbleData) return false;

    if (bubbleData.targetElement) {
      delete bubbleData.targetElement.dataset.translationId;
      delete bubbleData.targetElement.dataset.hasTranslation;
    }

    bubbleData.bubble.remove();
    this.#bubbles.delete(id);
    
    if (this.#activeBubble === bubbleData.bubble.id) {
      this.#activeBubble = null;
    }
    
    return true;
  }

  removeAllBubbles() {
    for (const [id] of this.#bubbles) {
      this.removeBubble(id);
    }
  }

  getBubble(id) {
    return this.#bubbles.get(id)?.bubble || null;
  }

  getActiveBubble() {
    return this.#activeBubble ? this.#bubbles.get(this.#activeBubble)?.bubble : null;
  }

  setConfig(newConfig) {
    this.#config = { ...this.#config, ...newConfig };
  }

  generateId() {
    return `bub-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  destroy() {
    this.removeAllBubbles();
    if (this.#container && this.#container.parentNode) {
      this.#container.parentNode.removeChild(this.#container);
    }
    clearTimeout(this.#hoverDelayTimer);
  }
}

const translationBubble = new TranslationBubble();
