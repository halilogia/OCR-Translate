# Manga Translation Browser Extension

A browser extension for detecting and translating manga text content.

## Extension Structure

```
browser_extension/
├── manifest.json              # Extension manifest and permissions
├── content/
│   └── textDetector.js        # Content script for text detection
├── background/
│   └── orchestrator.js        # Background service worker
├── utils/
│   └── imageUtils.js          # Image processing utilities
└── popup/
    ├── popup.html            # Popup UI
    └── popup.js              # Popup logic
```

## Phase 1 Features

### Text Detection
- Detects text elements in manga pages using DOM analysis
- Filters out navigation, headers, footers, and non-text elements
- Visualizes detected text regions with highlights
- Uses contrast and font size analysis for accuracy

### Messaging System
- Background orchestrator manages extension state
- Content script communicates with background service
- Popup UI provides on/off toggle and status display
- Uses Chrome runtime messaging for communication

### Image Processing
- Canvas-based image manipulation utilities
- Region extraction from manga pages
- Image preprocessing for OCR (grayscale, contrast enhancement)
- Base64 conversion and blob handling

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right
3. Click "Load unpacked" and select the `browser_extension` directory
4. The extension icon will appear in the toolbar

## Usage

1. Click the extension icon to open the popup
2. Toggle "Enable Detection" to start text detection
3. Navigate to a manga page - detected text regions will be highlighted
4. Click the toggle again to disable detection

## Debugging

- Open browser console (`F12`) to see debug logs
- Extension logs show detection status and element counts
- Popup console shows UI state and messaging
- Background service worker logs show orchestration details

## Development Notes

### Content Script
- Runs on all pages by default (`<all_urls>`)
- Uses XPath to find text nodes efficiently
- Applies CSS highlighting for visualization
- Sets up MutationObserver for dynamic content

### Background Service
- Manages extension state and active tabs
- Handles messaging between components
- Queues detected elements for OCR processing
- Saves state to Chrome storage

### Image Utils
- Canvas-based image processing
- Preprocesses images for OCR optimization
- Provides utility functions for image manipulation
- Handles base64 and blob conversions

## Next Steps (Phase 2)

- Integrate OCR engine for text recognition
- Add translation service integration
- Implement screenshot capture functionality
- Add batch processing for multiple pages
- Create settings for language selection and preferences
- Add export functionality for translations

## Architecture

The extension follows a clean separation of concerns:

- **Content Script**: Page-specific logic and DOM manipulation
- **Background Service**: Extension-wide state management and orchestration
- **Popup UI**: User interface and control
- **Utils**: Shared utility functions

This architecture ensures scalability and maintainability as features are added.