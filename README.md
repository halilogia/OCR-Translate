# 🔤 OCR-TRANSLATE

Linux masaüstünde çalışan, ekrandaki İngilizce metni gerçek zamanlı olarak Türkçe'ye çevirip şeffaf overlay ile gösteren uygulama.

**HYBRID MODE**: manga-image-translator entegrasyonu ile CRAFT text detection, LaMA inpainting ve manga-style rendering desteği!

## ✨ Özellikler

- **Alan Seçimi**: Fare ile istediğiniz dikdörtgen alanı seçin veya tam ekran modunda kullanın
- **Gerçek Zamanlı OCR**: Tesseract, EasyOCR, MangaOCR ile saniyede ~1.3 ekran taraması
- **CRAFT Text Detection** (YENİ): manga-image-translator'dan adapte edilmiş hassas metin tespiti
- **LaMA Inpainting** (YENİ): Metin silme ve temizleme
- **Manga-Style Rendering** (YENİ): Profesyonel tipografi ve outline
- **Yerel Çeviri**: Ollama API ile tamamen çevrimdışı İngilizce→Türkçe çeviri
- **Şeffaf Overlay**: Tıklanamaz (click-through), oyunun/tarayıcının üzerinde görünür
- **Akıllı Cache**: Aynı metin tekrar çevrilmez, sistem gereksiz yüklenmez
- **System Tray**: Durdur/Devam Et/Bölge Değiştir/Çık

## 📋 Gereksinimler

### Sistem Paketleri (Arch/CachyOS)

```bash
sudo pacman -S tesseract tesseract-data-eng python-pip
```

### Ollama

```bash
# Ollama kurulumu (eğer kurulu değilse)
curl -fsSL https://ollama.com/install.sh | sh

# Servisi başlat
ollama serve

# Modeli indir (başka terminalde)
ollama pull gemma3:4b
```

### Python Bağımlılıkları (Sanal Ortam Önerilir)

Arch Linux'ta sistem paketlerini korumak için sanal ortam kullanmanız önerilir:

```bash
cd OCR-TRANSLATE
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

> **Not**: `opencv-python` Tesseract ön işleme için gereklidir. Arch'ta `python-opencv` paketi tercih edilebilir:
> ```bash
> sudo pacman -S python-opencv
> ```

### Hybrid Mode (Manga-Style) Bağımlılıkları

CRAFT detector ve LaMA inpainting için ek bağımlılıklar:

```bash
# Sistem paketleri
sudo pacman -S eigen python-pyclipper python-shapely

# Python paketleri (requirements.txt'te zaten var)
pip install einops kornia timm freetype-py python-bidi arabic-reshaper pyhyphen langcodes
```

### Hybrid Mode (Manga-Style) Bağımlılıkları

CRAFT detector ve LaMA inpainting için ek bağımlılıklar:

```bash
# Sistem paketleri
sudo pacman -S eigen python-pyclipper python-shapely

# Python paketleri (requirements.txt'te zaten var)
pip install einops kornia timm freetype-py python-bidi arabic-reshaper pyhyphen langcodes
```

## 🚀 Kullanım

### Temel Kullanım

```bash
python src/main.py
```

1. **Dashboard**: Uygulama açıldığında modern bir kontrol paneli görünür.
2. **Bağlantı**: Ollama servis durumu otomatik kontrol edilir.
3. **Alan Seçimi**: "Bölge Seç" butonuna tıklayın, ekran kararır. Fare ile çevrilecek alanı seçin (altyazı bölgesi).
4. **Çeviri**: "Başlat" butonuna tıklayın. Overlay otomatik olarak çeviri göstermeye başlar.
5. **Kontrol**: Dashboard üzerinden veya System tray ikonundan (sağ tıklayarak) yönetebilirsiniz.

### Kısayollar (Alan Seçimi Ekranında)

| Tuş | İşlev |
|-----|-------|
| **Fare sürükle** | Dikdörtgen alan seç |
| **F** | Tam ekran seç |
| **ESC** | İptal |

### CLI Argümanları

```bash
# Farklı model kullan
python src/main.py --model llama3

# Yakalama aralığını değiştir (ms)
python src/main.py --interval 1000

# Tam ekran modunda başlat
python src/main.py --fullscreen

# HYBRID MODE: Manga-style rendering ile başlat
python src/main.py --manga-mode

# Hepsini birleştir
python src/main.py --model gemma3:4b --interval 500 --fullscreen --manga-mode
```

## 📁 Proje Yapısı

```
OCR-TRANSLATE/
├── src/
│   ├── main.py                      # Ana uygulama (orkestrasyon)
│   ├── config.py                    # Merkezi ayarlar
│   ├── screen_capture.py            # mss ile ekran yakalama
│   ├── region_selector.py           # Fare ile alan seçimi
│   ├── ocr_engine/                  # Modüler OCR motoru paketi
│   │   ├── base.py                  # Base OCR engine class
│   │   ├── factory.py               # Engine factory
│   │   ├── tesseract_engine.py      # Tesseract OCR
│   │   ├── easyocr_engine.py        # EasyOCR (deep learning)
│   │   ├── manga_engine.py          # MangaOCR (Japonca)
│   │   ├── paddle_engine.py         # PaddleOCR
│   │   ├── vision_engine.py         # Ollama vision
│   │   ├── craft_detector.py        # CRAFT text detection (YENİ)
│   │   ├── lama_inpainter.py        # LaMA inpainting (YENİ)
│   │   ├── manga_renderer.py        # Manga-style rendering (YENİ)
│   │   └── bubble_detection.py      # Speech bubble detection
│   ├── translator.py                # Ollama API istemcisi
│   ├── cache.py                     # Metin cache sistemi
│   └── overlay.py                   # Şeffaf overlay penceresi
├── requirements.txt
└── README.md
```
OCR-TRANSLATE/
├── src/
│   ├── main.py                      # Ana uygulama (orkestrasyon)
│   ├── config.py                    # Merkezi ayarlar
│   ├── screen_capture.py            # mss ile ekran yakalama
│   ├── region_selector.py           # Fare ile alan seçimi
│   ├── ocr_engine/                  # Modüler OCR motoru paketi
│   │   ├── base.py                  # Base OCR engine class
│   │   ├── factory.py               # Engine factory
│   │   ├── tesseract_engine.py      # Tesseract OCR
│   │   ├── easyocr_engine.py        # EasyOCR (deep learning)
│   │   ├── manga_engine.py          # MangaOCR (Japonca)
│   │   ├── paddle_engine.py         # PaddleOCR
│   │   ├── vision_engine.py         # Ollama vision
│   │   ├── craft_detector.py        # CRAFT text detection (YENİ)
│   │   ├── lama_inpainter.py        # LaMA inpainting (YENİ)
│   │   ├── manga_renderer.py        # Manga-style rendering (YENİ)
│   │   └── bubble_detection.py      # Speech bubble detection
│   ├── translator.py                # Ollama API istemcisi
│   ├── cache.py                     # Metin cache sistemi
│   └── overlay.py                   # Şeffaf overlay penceresi
├── requirements.txt
└── README.md
```

## ⚙️ Yapılandırma

`src/config.py` dosyasından tüm ayarları değiştirebilirsiniz:

### Temel Ayarlar
- **OLLAMA_MODEL**: Çeviri modeli
- **CAPTURE_INTERVAL_MS**: Ekran yakalama sıklığı
- **SIMILARITY_THRESHOLD**: Cache benzerlik eşiği
- **OVERLAY_FONT_SIZE**: Çeviri metin boyutu
- **OVERLAY_FONT_COLOR**: Metin rengi

### Hybrid Mode (Manga-Style) Ayarları
- **ENABLE_MANGA_MODE**: CRAFT + LaMA + manga rendering aktif et (default: False)
- **CRAFT_DETECTION_THRESHOLD**: Metin tespit eşiği 0-1 (default: 0.7)
- **LAMA_INPAINTING_DILATION**: Mask genişletme piksel sayısı (default: 10)
- **MANGA_STYLE_RENDERING**: Beyaz metin + siyah outline (default: True)

## 🎨 Hybrid Mode Kullanımı

### CRAFT Text Detection
Daha hassas metin bölgesi tespiti için:
```python
from ocr_engine import CRAFTTextDetector

detector = CRAFTTextDetector(device="cuda")  # veya "cpu"
blocks = detector.detect(image, text_threshold=0.7)
```

### LaMA Inpainting
Tespit edilen metni silmek için:
```python
from ocr_engine import LaMAInpainter

inpainter = LaMAInpainter(device="cuda")
mask = inpainter.create_mask_from_boxes(image.shape, boxes)
cleaned = inpainter.inpaint(image, mask, dilation=10)
```

### Manga-Style Rendering
Profesyonel tipografi için:
```python
from ocr_engine import MangaStyleRenderer

renderer = MangaStyleRenderer()
result = renderer.render_text_on_image(image, text, (x, y, w, h))
```

## 🐛 Sorun Giderme

| Sorun | Çözüm |
|-------|-------|
| "Ollama bağlantısı kurulamadı" | `ollama serve` çalıştırın |
| "Model bulunamadı" | `ollama pull gemma3:4b` çalıştırın |
| OCR metin okumuyor | Altyazı bölgesini daha dar seçin |
| Overlay görünmüyor | X11 oturumu kullanın (Wayland'da sınırlı destek) |
| Çeviri çok yavaş | Daha küçük model deneyin: `--model gemma3:1b` |
