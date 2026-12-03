# 🏛️ Architecture & System Design - OCR Desktop Translator

## 📌 1. Overview
OCR Desktop Translator is a lightweight desktop utility built in Python with PyQt for instant screen selection, OCR text recognition, and translation.

## 🛠️ 2. Technology Stack
- **GUI Framework**: PyQt6 / PySide6
- **OCR Backends**: EasyOCR (PyTorch), Tesseract OCR
- **Translation Engine**: Ollama API, DeepL / Google Translate API
- **Packaging**: PyInstaller (`.spec` configuration)

## 📐 3. Pipeline
```mermaid
flowchart LR
    Hotkey["User Hotkey / Snipping"] --> ScreenCapture["PyQt Transparent Overlay"]
    ScreenCapture --> Preprocess["OpenCV Grayscale & Thresholding"]
    Preprocess --> OCR["EasyOCR / Tesseract Model"]
    OCR --> Translator["Ollama / Cloud Translation API"]
    Translator --> ResultOverlay["Floating Result Window"]
```
