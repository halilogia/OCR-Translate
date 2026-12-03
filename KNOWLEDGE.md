# 🧠 Knowledge Base - OCR Desktop Translator

## 🖥️ Screen Capture APIs
- **Windows**: `QGuiApplication.primaryScreen().grabWindow(0)` with DPI awareness (`QApplication.setHighDpiScaleFactorRoundingPolicy`).
- **Linux/X11**: `Xlib` or `PyQt` native capture.

## ⚙️ Dependencies
- `easyocr`, `torch`, `torchvision`, `numpy`, `opencv-python`, `PyQt6`, `requests`.
