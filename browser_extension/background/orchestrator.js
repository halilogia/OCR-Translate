// Background service worker - orchestrator for manga translation extension

class MangaTranslationOrchestrator {
  constructor() {
    this.isEnabled = false;
    this.activeTabs = new Map();
    this.translationQueue = [];
    
    console.log('Manga Translation Orchestrator initialized');
    
    // Initialize storage and load saved state
    this.loadState();
    
    // Set up message listeners
    this.setupMessageListeners();
  }

  // Load saved extension state from storage
  async loadState() {
    try {
      const result = await chrome.storage.local.get(['enabled', 'language']);
      this.isEnabled = result.enabled || false;
      console.log('Extension state loaded:', { enabled: this.isEnabled });
    } catch (error) {
      console.error('Failed to load state:', error);
    }
  }

  // Save extension state
  async saveState() {
    try {
      await chrome.storage.local.set({
        enabled: this.isEnabled,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to save state:', error);
    }
  }

  // Set up message listeners for extension communication
  setupMessageListeners() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('Message received:', message, sender);
      
      switch (message.type) {
        case 'TOGGLE_DETECTION':
          this.handleToggleDetection(message.enabled, sender.tab?.id);
          sendResponse({ success: true });
          break;
          
        case 'TEXT_DETECTED':
          this.handleTextDetected(message.elements, sender.tab?.id);
          sendResponse({ success: true });
          break;
          
        case 'GET_STATUS':
          sendResponse({ 
            enabled: this.isEnabled, 
            activeTabs: Array.from(this.activeTabs.keys()) 
          });
          break;
          
        default:
          console.warn('Unknown message type:', message.type);
      }
    });
  }

  // Handle detection toggle
  async handleToggleDetection(enabled, tabId) {
    this.isEnabled = enabled;
    await this.saveState();
    
    console.log('Detection', enabled ? 'enabled' : 'disabled');
    
    if (enabled) {
      // Inject or enable content script
      await this.enableContentScript(tabId);
    }
  }

  // Enable content script in tab
  async enableContentScript(tabId) {
    if (!tabId) return;
    
    try {
      // Check if tab is already active
      if (this.activeTabs.has(tabId)) return;
      
      this.activeTabs.set(tabId, { enabled: true, startTime: Date.now() });
      
      // Send message to content script to start detection
      await chrome.tabs.sendMessage(tabId, {
        type: 'TOGGLE_DETECTION',
        enabled: true
      });
      
    } catch (error) {
      console.error('Failed to enable content script:', error);
    }
  }

  // Handle detected text elements
  async handleTextDetected(elements, tabId) {
    console.log('Processing', elements.length, 'detected text elements');
    
    // Send to OCR processing queue
    if (this.isEnabled && elements.length > 0) {
      await this.queueForOCR(elements, tabId);
    }
  }

  // Queue text elements for OCR processing
  async queueForOCR(elements, tabId) {
    // In Phase 1, we'll just log the detected elements
    // Future implementation will capture screenshots and send to OCR
    
    console.log('Queuing', elements.length, 'elements for OCR processing');
    
    // Basic debugging info
    elements.forEach((element, index) => {
      console.log(`Element ${index + 1}:`, {
        text: element.text.substring(0, 50),
        position: element.rect,
        confidence: element.confidence || 'N/A'
      });
    });
    
    // Send response back to content script
    if (tabId) {
      try {
        await chrome.tabs.sendMessage(tabId, {
          type: 'OCR_QUEUED',
          count: elements.length
        });
      } catch (error) {
        console.error('Failed to send OCR queued message:', error);
      }
    }
  }

  // Clean up when tab is closed
  setupTabCleanup() {
    chrome.tabs.onRemoved.addListener((tabId) => {
      this.activeTabs.delete(tabId);
      console.log('Tab cleanup for ID:', tabId);
    });
  }
}

// Initialize orchestrator when service worker starts
const orchestrator = new MangaTranslationOrchestrator();
orchestrator.setupTabCleanup();

console.log('Background orchestrator ready');