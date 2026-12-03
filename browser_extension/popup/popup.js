// Popup UI for manga translation extension
class PopupUI {
  constructor() {
    this.toggleCheckbox = document.getElementById('toggleCheckbox');
    this.statusIndicator = document.getElementById('statusIndicator');
    this.debugToggle = document.getElementById('debugToggle');
    
    this.isDebugVisible = false;
    this.isEnabled = false;
    
    this.init();
    console.log('Popup UI initialized');
  }

  // Initialize popup
  async init() {
    // Load current state
    await this.loadState();
    
    // Setup event listeners
    this.setupEventListeners();
  }

  // Load extension state from storage
  async loadState() {
    try {
      // Get saved state from background script
      const response = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });
      
      this.isEnabled = response?.enabled || false;
      this.toggleCheckbox.checked = this.isEnabled;
      this.updateStatusDisplay();
      
      console.log('Popup state loaded:', response);
    } catch (error) {
      console.error('Failed to load state:', error);
      // Default to disabled if can't get status
      this.isEnabled = false;
    }
  }

  // Setup event listeners
  setupEventListeners() {
    // Toggle checkbox
    this.toggleCheckbox.addEventListener('change', () => {
      this.handleToggle();
    });
    
    // Debug toggle
    this.debugToggle.addEventListener('click', () => {
      this.toggleDebugInfo();
    });
    
    // Listen for state changes
    this.listenForStateChanges();
  }

  // Handle toggle change
  async handleToggle() {
    this.isEnabled = this.toggleCheckbox.checked;
    
    try {
      await chrome.runtime.sendMessage({
        type: 'TOGGLE_DETECTION',
        enabled: this.isEnabled
      });
      
      this.updateStatusDisplay();
      
      console.log('Detection toggled:', this.isEnabled);
    } catch (error) {
      console.error('Failed to toggle detection:', error);
      // Revert checkbox on error
      this.toggleCheckbox.checked = !this.isEnabled;
    }
  }

  // Update status display
  updateStatusDisplay() {
    const indicator = this.statusIndicator;
    
    indicator.className = 'status-indicator ' + 
      (this.isEnabled ? 'status-enabled' : 'status-disabled');
    indicator.textContent = this.isEnabled ? 'Enabled' : 'Disabled';
  }

  // Toggle debug info visibility
  toggleDebugInfo() {
    this.isDebugVisible = !this.isDebugVisible;
    
    if (this.isDebugVisible) {
      this.debugToggle.textContent = 'Hide Debug Info';
    } else {
      this.debugToggle.textContent = 'Show Debug Info';
    }
    
    console.log('Debug info:', {
      toggled: this.isDebugVisible,
      enabled: this.isEnabled
    });
  }

  // Listen for state changes
  listenForStateChanges() {
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === 'TEXT_DETECTED') {
        console.log('Received text detection report:', message.elements.length, 'elements');
      }
    });
  }
}

// Initialize when popup loads
document.addEventListener('DOMContentLoaded', () => {
  const popup = new PopupUI();
  console.log('Manga translator popup ready');
});