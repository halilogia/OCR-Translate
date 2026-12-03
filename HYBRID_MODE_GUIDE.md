# 🎌 Hybrid Mode Kullanım Kılavuzu (CRAFT + LaMA + Manga Rendering)

Bu kılavuz, OCR-TRANSLATE uygulamasının **Hybrid Mode** özelliğini nasıl kullanacağınızı açıklar. Bu mod, manga-image-translator projesinden adapte edilen gelişmiş bileşenleri içerir.

## 📋 İçindekiler

1. [Hybrid Mode Nedir?](#hybrid-mode-nedir)
2. [Kurulum](#kurulum)
3. [Kullanım](#kullanım)
4. [API Referansı](#api-referansı)
5. [Performans İpuçları](#performans-ipuçları)

---

## Hybrid Mode Nedir?

Hybrid Mode, üç temel bileşeni birleştirir:

### 1. CRAFT Text Detection
- **Amaç**: Metin bölgelerini daha hassas tespit
- **Avantaj**: Tesseract/EasyOCR'ın bbox tespitinden daha doğru
- **Kullanım**: Manga, manhwa ve çizgi romanlarda küçük/stylized metinler

### 2. LaMA Inpainting
- **Amaç**: Tespit edilen metni temiz bir şekilde silme
- **Avantaj**: OpenCV inpainting'den daha doğal sonuçlar
- **Fallback**: LaMA yoksa otomatik OpenCV Telea kullanılır

### 3. Manga-Style Rendering
- **Amaç**: Profesyonel tipografi (beyaz metin + siyah outline)
- **Avantaj**: Manga/manhwa estetiğine uygun
- **Özellik**: Otomatik font boyutu ayarlama (bubble içine sığdırma)

---

## Kurulum

### 1. Bağımlılıkları Yükle

```bash
cd OCR-TRANSLATE
source venv/bin/activate  # veya venv\Scripts\activate (Windows)
pip install -r requirements.txt
```

### 2. Sistem Paketleri (Arch Linux)

```bash
# Eigen (pydensecrf için)
sudo pacman -S eigen

# Fontlar (opsiyonel, daha iyi rendering için)
sudo pacman -S noto-fonts ttf-outfit
```

### 3. Model İndirme (İlk Çalıştırmada Otomatik)

İlk çalıştırmada şu modeller otomatik indirilir:
- **CRAFT**: `~/.cache/ocr-translate/models/craft_manga_ckpt.pt` (~200MB)
- **LaMA**: `~/.cache/ocr-translate/models/big-lama` (~1.5GB)

**Not:** LaMA modeli büyük olduğu için ilk indirme uzun sürebilir. İnternet bağlantınızı kontrol edin.

---

## Kullanım

### CLI ile Hybrid Mode

```bash
# Temel kullanım (normal mode)
python src/main.py

# Hybrid mode aktif et
python src/main.py --manga-mode

# Diğer argümanlarla birleştir
python src/main.py --manga-mode --interval 750 --model gemma3:4b
```

### Config Dosyası ile

`src/config.py` içinde:

```python
# Hybrid Mode Ayarları
ENABLE_MANGA_MODE = True
CRAFT_DETECTION_THRESHOLD = 0.7  # 0-1 arası, düşük = daha fazla detection
LAMA_INPAINTING_DILATION = 10    # Mask genişletme (piksel)
MANGA_STYLE_RENDERING = True     # Beyaz metin + siyah outline
```

### Python API ile

```python
from ocr_engine import CRAFTTextDetector, LaMAInpainter, MangaStyleRenderer

# 1. CRAFT ile metin tespiti
detector = CRAFTTextDetector(device="cuda")  # veya "cpu"
blocks = detector.detect(image, text_threshold=0.7)

# 2. LaMA ile metin silme
inpainter = LaMAInpainter(device="cuda")
mask = inpainter.create_mask_from_boxes(image.shape, [b.box for b in blocks])
cleaned_image = inpainter.inpaint(image, mask, dilation=10)

# 3. Manga-style rendering
renderer = MangaStyleRenderer()
for block in blocks:
    translated_text = "Çevrilmiş metin buraya"
    cleaned_image = renderer.render_text_on_image(
        cleaned_image,
        translated_text,
        block.box,
        bubble_region=None  # Opsiyonel: (x, y, w, h)
    )
```

---

## API Referansı

### CRAFTTextDetector

```python
class CRAFTTextDetector:
    def __init__(self, device: str = None):
        """
        Args:
            device: "cuda", "cpu" veya None (otomatik)
        """
    
    def detect(
        self,
        image: np.ndarray,
        text_threshold: float = 0.7,
        link_threshold: float = 0.4
    ) -> List[TextBlock]:
        """
        Args:
            image: BGR formatında görüntü
            text_threshold: Metin güven eşiği (0-1)
            link_threshold: Karakter bağlantı eşiği (0-1)
        
        Returns:
            List[TextBlock]: Tespit edilen metin bölgeleri
        """
```

### LaMAInpainter

```python
class LaMAInpainter:
    def __init__(self, device: str = None, model_size: str = "large"):
        """
        Args:
            device: "cuda", "cpu" veya None
            model_size: "large" veya "small"
        """
    
    def inpaint(
        self,
        image: np.ndarray,
        mask: np.ndarray,
        dilation: int = 10
    ) -> np.ndarray:
        """
        Args:
            image: BGR görüntü
            mask: Binary mask (255 = silinecek bölge)
            dilation: Mask genişletme piksel sayısı
        
        Returns:
            Inpainting uygulanmış görüntü
        """
    
    def create_mask_from_boxes(
        self,
        image_shape: tuple,
        boxes: list,
        dilation: int = 10
    ) -> np.ndarray:
        """
        Text box'lardan binary mask oluşturur.
        """
```

### MangaStyleRenderer

```python
class MangaStyleRenderer:
    def __init__(
        self,
        font_size: int = 30,
        font_color: str = "#FFFFFF",
        outline_color: str = "#000000",
        outline_width: int = 2
    ):
        """
        Args:
            font_size: Font boyutu
            font_color: Metin rengi (hex)
            outline_color: Outline rengi (hex)
            outline_width: Outline kalınlığı (piksel)
        """
    
    def render_text_on_image(
        self,
        image: np.ndarray,
        text: str,
        position: Tuple[int, int, int, int],
        bubble_region: Optional[Tuple[int, int, int, int]] = None
    ) -> np.ndarray:
        """
        Args:
            image: BGR görüntü
            text: Yerleştirilecek metin
            position: (x, y, w, h) metin bölgesi
            bubble_region: (x, y, w, h) speech bubble (opsiyonel)
        
        Returns:
            Metin eklenmiş görüntü
        """
```

---

## Performans İpuçları

### 1. GPU Kullanımı
Hybrid mode GPU ile çok daha hızlı çalışır:

```python
# CUDA varsa otomatik kullan
detector = CRAFTTextDetector()  # Otomatik "cuda" seçer

# Manuel seçim
detector = CRAFTTextDetector(device="cpu")  # Sadece CPU
```

### 2. Threshold Ayarları
Daha az detection için threshold'u artırın:

```python
# config.py
CRAFT_DETECTION_THRESHOLD = 0.8  # Daha az, daha doğru detection
```

### 3. İnterval Ayarı
Hybrid mode daha yavaş olduğu için interval'ı artırın:

```bash
python src/main.py --manga-mode --interval 750  # 500ms yerine 750ms
```

### 4. Bellek Yönetimi
LaMA modeli ~1.5GB RAM kullanır. Düşük RAM'li sistemlerde:

```python
# LaMA yerine OpenCV fallback kullan
inpainter = LaMAInpainter()
inpainter._model_loaded = False  # LaMA'yı devre dışı bırak
```

### 5. Performans Karşılaştırması

| Mod | CPU | GPU | Bellek | Latency |
|-----|-----|-----|--------|---------|
| Normal (Tesseract) | 30-50% | - | 500MB | 200-400ms |
| Hybrid (CPU) | 60-80% | - | 1.5GB | 600-900ms |
| Hybrid (GPU) | 40-60% | 30-50% | 1GB | 350-500ms |

---

## Sorun Giderme

### CRAFT Model İndirilemiyor

**Hata:** `ConnectionError: HTTPSConnectionPool`

**Çözüm:**
```bash
# Manuel indirme
wget https://github.com/zyddnys/manga-image-translator/releases/download/r0.17.0/craft_manga_ckpt.pt
mkdir -p ~/.cache/ocr-translate/models
mv craft_manga_ckpt.pt ~/.cache/ocr-translate/models/
```

### LaMA Model Bulunamadı

**Hata:** `LaMA modeli bulunamadı. Basit inpainting kullanılacak.`

**Çözüm:**
```bash
# OpenCV fallback otomatik devreye girer, sorun yok
# LaMA'yı manuel indirmek için:
wget https://huggingface.co/akhaliach/Big-LAMA/resolve/main/big-lama
mv big-lama ~/.cache/ocr-translate/models/
```

### GPU Bellek Yetersiz

**Hata:** `CUDA out of memory`

**Çözüm:**
```python
# CPU'ya geç
detector = CRAFTTextDetector(device="cpu")
inpainter = LaMAInpainter(device="cpu")
```

### Font Bulunamadı

**Hata:** `Font bulunamadı, default kullanılıyor`

**Çözüm:**
```bash
# Noto Fonts yükle
sudo pacman -S noto-fonts

# Outfit font yükle
yay -S ttf-outfit  # AUR'dan
```

---

## Örnek Kullanım Senaryoları

### Senaryo 1: Manga Çevirisi

```python
from ocr_engine import CRAFTTextDetector, LaMAInpainter, MangaStyleRenderer
import cv2

# Görüntü yükle
image = cv2.imread("manga_page.jpg")

# 1. Metin tespiti
detector = CRAFTTextDetector(device="cuda")
blocks = detector.detect(image, text_threshold=0.75)

# 2. Metin silme
inpainter = LaMAInpainter(device="cuda")
mask = inpainter.create_mask_from_boxes(image.shape, [b.box for b in blocks])
cleaned = inpainter.inpaint(image, mask, dilation=15)

# 3. Çeviri ve yerleştirme
renderer = MangaStyleRenderer()
for block in blocks:
    # Burada çeviri API'si çağrılabilir
    translated = "Çevrilmiş metin"
    cleaned = renderer.render_text_on_image(cleaned, translated, block.box)

# Sonucu kaydet
cv2.imwrite("translated_manga.jpg", cleaned)
```

### Senaryo 2: Gerçek Zamanlı Altyazı (Hybrid)

```bash
# Terminal 1: Ollama başlat
ollama serve

# Terminal 2: Hybrid mode ile başlat
python src/main.py --manga-mode --interval 750
```

---

## Daha Fazla Bilgi

- **Ana README:** `README.md`
- **Implementation Plan:** `brain/implementation_plan.md`
- **manga-image-translator:** https://github.com/zyddnys/manga-image-translator
- **CRAFT Paper:** https://github.com/clovaai/CRAFT-pytorch

---

**Son Güncelleme:** 2026-04-03
**Versiyon:** 1.0.0 (Hybrid Mode Beta)
