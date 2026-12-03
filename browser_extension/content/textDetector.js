// Text detector for manga content pages
class MangaTextDetector {
  constructor() {
    this.textElements = [];
    this.isDetecting = false;
    console.log('MangaTextDetector initialized');
  }

  // Main detection function
  detectTextElements() {
    if (!this.isDetecting) return;
    
    try {
      // Find potential text containers
      const textElements = this.findTextElements();
      
      // Filter and process elements
      const filteredElements = this.filterTextElements(textElements);
      
      // Store and visualize
      this.textElements = filteredElements;
      this.visualizeTextRegions();
      
      console.log('Detected', filteredElements.length, 'text elements');
      
      // Send message to background script
      this.sendMessageToBackground({
        type: 'TEXT_DETECTED',
        elements: filteredElements
      });
      
    } catch (error) {
      console.error('Text detection error:', error);
    }
  }

  // Find potential text elements in DOM
  findTextElements() {
    const elements = [];
    
    // Look for text nodes and elements with text content
    const textNodes = document.evaluate(
      "//text()[normalize-space(.) != '']",
      document,
      null,
      XPathResult.UNORDERED_NODE_SNAPSHOT_TYPE,
      null
    );
    
    for (let i = 0; i < textNodes.snapshotLength; i++) {
      const node = textNodes.snapshotItem(i);
      const text = node.textContent.trim();
      
      // Skip very short text
      if (text.length < 3) continue;
      
      // Get element and its bounding rect
      const element = node.parentElement;
      if (!element) continue;
      
      const rect = element.getBoundingClientRect();
      
      // Skip elements that are too small
      if (rect.width < 20 || rect.height < 10) continue;
      
      elements.push({
        element: element,
        text: text,
        rect: {
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height
        }
      });
    }
    
    return elements;
  }

  // Filter text elements based on criteria
  filterTextElements(elements) {
    return elements.filter(element => {
      // Filter out navigation, headers, footers
      const tagName = element.element.tagName.toLowerCase();
      if (['nav', 'header', 'footer', 'script', 'style'].includes(tagName)) {
        return false;
      }
      
      // Filter out elements with very small font size
      const style = window.getComputedStyle(element.element);
      const fontSize = parseFloat(style.fontSize);
      if (fontSize < 8) return false;
      
      // Filter out elements with very low contrast
      const contrast = this.calculateContrast(element.element);
      if (contrast < 3) return false;
      
      return true;
    });
  }

  // Calculate contrast ratio
  calculateContrast(element) {
    try {
      const style = window.getComputedStyle(element);
      const bgColor = this.getRGB(style.backgroundColor);
      const textColor = this.getRGB(style.color);
      
      if (!bgColor || !textColor) return 1;
      
      const luminance1 = this.calculateLuminance(bgColor);
      const luminance2 = this.calculateLuminance(textColor);
      
      const lighter = Math.max(luminance1, luminance2);
      const darker = Math.min(luminance1, luminance2);
      
      return (lighter + 0.05) / (darker + 0.05);
    } catch (error) {
      return 1;
    }
  }

  // Get RGB values from CSS color
  getRGB(color) {
    const div = document.createElement('div');
    div.style.color = color;
    div.style.display = 'none';
    document.body.appendChild(div);
    const rgb = window.getComputedStyle(div).color.match(/\d+/g);
    document.body.removeChild(div);
    return rgb ? rgb.map(Number) : null;
  }

  // Calculate luminance from RGB
  calculateLuminance(rgb) {
    const [r, g, b] = rgb.map(c => {
      const value = c / 255;
      return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // Visualize detected text regions
  visualizeTextRegions() {
    // Remove previous highlights
    document.querySelectorAll('.manga-text-highlight').forEach(el => el.remove());
    
    this.textElements.forEach(element => {
      const highlight = document.createElement('div');
      highlight.className = 'manga-text-highlight';
      highlight.style.cssText = `
        position: absolute;
        left: ${element.rect.x}px;
        top: ${element.rect.y}px;
        width: ${element.rect.width}px;
        height: ${element.rect.height}px;
        border: 2px solid #ff6b35;
        background: rgba(255, 107, 53, 0.1);
        pointer-events: none;
        z-index: 10000;
        border-radius: 4px;
        box-shadow: 0 0 10px rgba(255, 107, 53, 0.5);
      `;
      
      document.body.appendChild(highlight);
    });
  }

  // Send message to background script
  sendMessageToBackground(message) {
    try {
      chrome.runtime.sendMessage(message);
    } catch (error) {
      console.error('Failed to send message to background:', error);
    }
  }

  // Start detection
  startDetection() {
    this.isDetecting = true;
    console.log('Starting text detection');
    this.detectTextElements();
    
    // Set up mutation observer for dynamic content
    this.observer = new MutationObserver(() => {
      this.detectTextElements();
    });
    
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  // Stop detection
  stopDetection() {
    this.isDetecting = false;
    console.log('Stopping text detection');
    
    // Remove highlights
    document.querySelectorAll('.manga-text-highlight').forEach(el => el.remove());
    
    // Disconnect observer
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}

// Initialize on page load
let detector;
document.addEventListener('DOMContentLoaded', () => {
  detector = new MangaTextDetector();
  console.log('Manga text detector loaded');
});

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'TOGGLE_DETECTION') {
    if (message.enabled) {
      detector.startDetection();
    } else {
      detector.stopDetection();
    }
    sendResponse({ success: true });
  }
});