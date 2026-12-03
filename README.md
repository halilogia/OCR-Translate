<div align="center">

# 🔤 OCR-Translate

**Real-time desktop screen OCR and offline translation with a transparent click-through overlay.**  
Capture any screen region or fullscreen window, extract text with modular OCR engines, translate locally via Ollama, and render results seamlessly — including a **Hybrid Manga Mode** with CRAFT detection, LaMA inpainting, and manga-style typesetting.

[![License: GPL-3.0](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776ab?logo=python&logoColor=white)](requirements.txt)
[![PyQt5](https://img.shields.io/badge/GUI-PyQt5%20Overlay-41cd52?logo=qt&logoColor=white)](src/overlay.py)
[![Ollama](https://img.shields.io/badge/Translation-Ollama%20Local%20LLM-000000)](src/translator.py)

</div>

---

## ✨ Overview & Features

- **Flexible Region Selection:** Drag a custom rectangular region (e.g., subtitles or game dialogue) or toggle fullscreen capture (`F` for fullscreen, `ESC` to cancel).
- **Modular OCR Engine Pipeline (`src/ocr_engine/`):**
  - `Tesseract`, `EasyOCR`, `MangaOCR`, `PaddleOCR`, and `Ollama Vision` engines behind a unified factory (`factory.py`).
- **Hybrid Mode (`--manga-mode`):**
  - **CRAFT Text Detection** (`craft_detector.py`) for accurate text-region localization.
  - **LaMA Inpainting** (`lama_inpainter.py`) to cleanly erase original text.
  - **Manga-Style Rendering** (`manga_renderer.py`) & speech bubble detection (`bubble_detection.py`) for outlined typography.
- **100% Local Translation:** Uses the local **Ollama API** (`src/translator.py`) for offline translation without cloud API keys.
- **Click-Through Transparent Overlay & Tray:** Non-intrusive `PyQt5` overlay (`src/overlay.py`) floats above games/browsers, paired with a modern Dashboard (`src/dashboard/`) and System Tray controls (`src/app/tray.py`).
- **Similarity Cache:** Avoids redundant LLM calls when on-screen text has not meaningfully changed (`src/cache.py`).

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **GUI & Overlay** | `PyQt5`, `qtawesome` |
| **Screen Capture & Vision** | `mss`, `OpenCV` (`opencv-python-headless`), `Pillow`, `numpy` |
| **OCR & Deep Learning** | `pytesseract`, `easyocr`, `torch`, `torchvision`, `einops`, `kornia`, `timm`, `shapely` |
| **Typesetting & Text** | `freetype-py`, `python-bidi`, `arabic-reshaper`, `pyhyphen`, `langcodes` |
| **Translation** | `requests` -> Local Ollama HTTP API |
| **Testing** | `pytest` (`tests/`) |

---

## 🚀 Installation & Quick Start

### 1. System Packages (Arch / CachyOS)

```bash
sudo pacman -S tesseract tesseract-data-eng python-pip
# Optional for Hybrid Mode:
sudo pacman -S eigen python-pyclipper python-shapely
```

### 2. Start Ollama & Pull a Model

```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama serve
ollama pull gemma3:4b
```

### 3. Install Python Dependencies

```bash
git clone https://github.com/halilogia/ocr-translate.git
cd ocr-translate
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 4. Run the Application

```bash
python src/main.py
# Or using the helper script:
./run.sh
```

#### CLI Options

```bash
python src/main.py --model llama3           # Use a specific Ollama model
python src/main.py --interval 1000          # Set capture interval (ms)
python src/main.py --fullscreen             # Start in fullscreen mode
python src/main.py --manga-mode             # Enable Hybrid Mode (CRAFT + LaMA + Manga rendering)
```

#### Running Tests

```bash
pytest
```

---

## 📁 Project Structure

```text
ocr-desktop-translator/
├── src/
│   ├── main.py                  # Application entrypoint & CLI arguments
│   ├── config.py                # Centralized configuration & thresholds
│   ├── screen_capture.py        # mss screen capture
│   ├── region_selector.py       # Interactive region selection overlay
│   ├── overlay.py               # Transparent click-through PyQt5 overlay
│   ├── translator.py            # Local Ollama API client
│   ├── cache.py                 # Similarity-based translation cache
│   ├── aura_engine.py / refiner.py / storage.py / i18n.py
│   ├── app/                     # App lifecycle, worker thread & system tray
│   ├── dashboard/               # PyQt5 control panels (home, settings, shortcuts, about)
│   ├── ocr_engine/              # Modular OCR, CRAFT detector, LaMA inpainter & manga renderer
│   └── utils/                   # Logger & noise filtering
├── tests/                       # pytest unit & integration tests
├── requirements.txt             # Python dependencies
├── run.sh / build.sh            # Launch and PyInstaller build scripts
└── HYBRID_MODE_GUIDE.md         # Detailed Hybrid Mode guide
```

---

## 🐛 Troubleshooting

| Issue | Resolution |
| :--- | :--- |
| Cannot connect to Ollama | Ensure `ollama serve` is running |
| Model not found | Pull the configured model, e.g., `ollama pull gemma3:4b` |
| Overlay not visible | Use an X11 session (Wayland overlay support is limited) |
| Slow translation | Switch to a lighter model, e.g., `--model gemma3:1b` |

---

## 📚 Documentation & License

- [HYBRID_MODE_GUIDE.md](HYBRID_MODE_GUIDE.md) — CRAFT, LaMA, and manga rendering setup
- [ARCHITECTURE.md](ARCHITECTURE.md) — Module architecture overview

Licensed under the **GNU General Public License v3.0** — see [LICENSE](LICENSE) for details.
