# Büyük Dosyalar Refactoring Planı (2026-04-02)

## Hedef: 500+ Satır Dosyaları Küçük Modüllere Bölmek

### Tespit Edilen Dosyalar

| Dosya | Satır | Durum |
|-------|-------|-------|
| ocr_engine.py | 1287 | ❌ Refactoring gerekli |
| dashboard.py | 1046 | ❌ Refactoring gerekli |
| main.py | 921 | ❌ Refactoring gerekli |

---

## 1. ocr_engine.py Refactoring Planı (1287 satır)

### Mevcut Yapı
```
ocr_engine.py (1287 satır)
├── TextBlock dataclass
├── OCREngine (ABC base)
├── EasyOCREngine
├── TesseractEngine
├── VisionLLMEngine
├── MangaOCREngine
├── PaddleOCREngine
├── OCREngineFactory
├── Yardımcı fonksiyonlar (merge, background color, vb.)
└── Konuşma balonu tespiti
```

### Önerilen Yeni Yapı
```
src/
├── ocr_engine/
│   ├── __init__.py          # Public API exports
│   ├── base.py              # OCREngine ABC + TextBlock
│   ├── easyocr_engine.py    # EasyOCREngine (~160 satır)
│   ├── tesseract_engine.py  # TesseractEngine (~220 satır)
│   ├── vision_engine.py     # VisionLLMEngine (~60 satır)
│   ├── manga_engine.py      # MangaOCREngine (~130 satır)
│   ├── paddle_engine.py     # PaddleOCREngine (~75 satır)
│   ├── factory.py           # OCREngineFactory (~50 satır)
│   ├── utils.py             # Yardımcı fonksiyonlar (~300 satır)
│   └── bubble_detection.py  # Konuşma balonu tespiti (~230 satır)
```

### Avantajlar
- Her motor bağımsız test edilebilir
- Lazy loading ile performans artışı
- Single Responsibility Principle
- Daha kolay bakım ve genişletilebilirlik

---

## 2. dashboard.py Refactoring Planı (1046 satır)

### Mevcut Yapı
```
dashboard.py (1046 satır)
├── PremiumButton
├── NavButton
├── HomePanel
├── SettingsPanel
├── ShortcutsPanel
└── MainDashboard
```

### Önerilen Yeni Yapı
```
src/
├── dashboard/
│   ├── __init__.py          # MainDashboard export
│   ├── widgets.py           # PremiumButton, NavButton (~95 satır)
│   ├── home_panel.py        # HomePanel (~170 satır)
│   ├── settings_panel.py    # SettingsPanel (~190 satır)
│   ├── shortcuts_panel.py   # ShortcutsPanel (~135 satır)
│   └── main_dashboard.py    # MainDashboard (~260 satır)
```

### Avantajlar
- Her panel bağımsız geliştirilebilir
- UI component'leri yeniden kullanılabilir
- Daha kolay UI testing

---

## 3. main.py Refactoring Planı (921 satır)

### Mevcut Yapı
```
main.py (921 satır)
├── _is_translation_noise()
├── _global_log_to_console()
├── TranslationWorker (QThread)
└── OCRTranslateApp (QObject)
```

### Önerilen Yeni Yapı
```
src/
├── app/
│   ├── __init__.py          # OCRTranslateApp export
│   ├── worker.py            # TranslationWorker (~260 satır)
│   ├── app.py               # OCRTranslateApp (~400 satır)
│   └── tray.py              # System tray utilities (~100 satır)
├── utils/
│   ├── __init__.py
│   ├── noise_filter.py      # _is_translation_noise (~30 satır)
│   └── logger.py            # _global_log_to_console (~25 satır)
```

### Avantajlar
- Worker logic'i izole edilir
- App orchestration daha temiz
- Utility fonksiyonları yeniden kullanılabilir

---

## Uygulama Sırası

1. **ocr_engine.py** → En büyük ve en bağımsız modül
2. **dashboard.py** → UI component'leri ayrıştırılacak
3. **main.py** → App ve worker ayrıştırılacak

---

## Refactoring Kuralları

✅ **Yapılacaklar:**
- Her dosya 300 satırı aşmayacak
- Region'lar kaldırılacak (dosya bölünmesi yeterli)
- Import'lar `@` alias ile güncellenecek
- Mevcut test'ler geçmeye devam edecek
- Geriye dönük uyumluluk korunacak (`__init__.py` ile)

❌ **Yapılmayacaklar:**
- Fonksiyonellik değişikliği
- API değişiklikleri (public interface aynı kalacak)
- Breaking changes

---

## Tahmini Süre

| Adım | Süre |
|------|------|
| ocr_engine.py bölme | ~30 dakika |
| dashboard.py bölme | ~25 dakika |
| main.py bölme | ~20 dakika |
| Test ve doğrulama | ~15 dakika |
| **Toplam** | **~90 dakika** |
