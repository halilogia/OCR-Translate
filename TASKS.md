# 📋 Project Tasks - OCR Desktop Translator

## 📌 Active Tasks
- [ ] Add support for Wayland screen capture on Linux.
- [ ] Add background tray icon and configurable keyboard shortcut manager.

## ✅ Completed Tasks
- [x] PyQt screen selection overlay.
- [x] Hybrid translation mode (Ollama + fallback).
- [x] PyInstaller packaging script.

---

## 📋 Ek Görev ve Detay Kayıtları (task.md Arşivi)

# i18n (Uluslararasılaştırma) Görev Listesi

- [x] i18n Altyapısının Kurulması
    - [x] `locales/` dizininin oluşturulması
    - [x] `locales/tr.json` ve `locales/en.json` dosyalarının hazırlanması
    - [x] `src/i18n.py` (Lokalizasyon Motoru) geliştirilmesi
- [x] Uygulama Geneli Refactoring (Sovereign Metin Temizliği)
    - [x] `config.py`: Dil seçeneği (lang) eklenmesi
    - [x] `main.py`: Menü ve bildirimlerin `_()` ile güncellenmesi
    - [x] `dashboard.py`: Buton ve etiketlerin `_()` ile güncellenmesi
    - [x] `overlay.py`: Overlay metinlerinin `_()` ile güncellenmesi (İncelendi, statik metin yok)
- [x] Doğrulama ve Test
    - [x] Dil geçiş testi
    - [x] Eksik anahtar (fallback) testi
    - [x] Kalıcı ayarlar (Persistence) testi

- [x] Yakalama Yöntemi (Capture Method) Seçimi
    - [x] `config.py`: `CAPTURE_METHOD` ("auto", "aura", "kde") eklenmesi
    - [x] `locales/`: Yeni metin anahtarlarının ("Yakalama Yöntemi" vb.) eklenmesi
    - [x] `dashboard.py`: "Capture Method" dropdown entegrasyonu
    - [x] `screen_capture.py`: Kullanıcı tercihine göre yakalama hiyerarşisi (Logic)
    - [x] `main.py`: Dashboard ayarlarının senkronizasyonu

- [x] Modüler Sidebar Dashboard (AAA Refactoring)
    - [x] `locales/`: Panel isimleri ("Ana Ekran", "Ayarlar") eklenmesi
    - [x] `dashboard.py`: Sidebar bileşeni ve QStackedWidget entegrasyonu
    - [x] `dashboard.py`: HomePanel ve SettingsPanel sınıflarının oluşturulması
    - [x] `dashboard.py`: Navigasyon mantığı ve animasyon (Dinamik Geçiş)
    - [x] `dashboard.py`: Yeni panel eklemeye hazır (Open System) mimari stabilizasyonu

- [x] OCR Post-Processing / Cognitive Refinement (NEW)
    - [x] `refiner.py`: Kural tabanlı ve LLM tabanlı (Ollama) metin düzeltme
    - [x] `config.py`: `ENABLE_REFINER` ve `REFINER_MODEL` entegrasyonu
    - [x] `main.py`: TranslationWorker akışına (OCR -> REFRESHer -> Translate) enjeksiyonu
    - [x] `dashboard.py`: Settings paneline Refiner Toggle eklenmesi

- [x] Console Log Detaylandırma (Full Pipeline Logging)
    - [x] `main.py`: `_global_log_to_console` PIPELINE formatı desteği
    - [x] `main.py`: `TranslationWorker.run` içerisinde ham, düzeltilmiş ve çevrilmiş metinlerin toplu günlüklenmesi

- [x] MORT-Style "Natural In-place Overlay" Geliştirme
    - [x] `ocr_engine.py`: Koordinatlı metin bloğu (`List[Dict]`) desteği
    - [x] `ocr_engine.py`: Tesseract `image_to_data` Word/Line bazlı koordinat entegrasyonu
    - [x] `ocr_engine.py`: Yakın blokları iki aşamalı birleştirme (satır içi + dikey paragraf)
    - [x] `ocr_engine.py`: Köşe bazlı arka plan renk örnekleme (medyan filtreli)
    - [x] `overlay.py`: Dinamik ekran çözünürlüğü (hardcoded 1920x1080 kaldırıldı)
    - [x] `overlay.py`: Dinamik font boyutu hesaplama (`_get_fitted_font`)
    - [x] `overlay.py`: Outline efektli metin çizimi (`_draw_outlined_text`)
    - [x] `main.py`: Cache logic fix (inverted `is_new_text` kontrolü)
    - [x] `main.py`: TranslationWorker koordinatlı akış entegrasyonu

- [x] 2026-04-02: Universal Info Box Standalone Mantığı Entegrasyonu
    - [x] `run.sh`: Robust launcher mantığı (venv otomatik oluşturma, bağımlılık kontrolü)
    - [x] `overlay.py`: TranslationBlockCard widget tabanlı bağımsız kartlar
    - [x] `overlay.py`: Sürüklenebilir kartlar (mouse drag support)
    - [x] `overlay.py`: Glassmorphism efektleri (border-radius, shadow)
    - [x] `overlay.py`: UIBS mantığıyla Always on Top flag
    - [x] `overlay.py`: Font fitting (otomatik boyut ayarlama)
    - [x] `OCR-Translate.desktop`: Kısayol düzeltmesi (run.sh çağrısı)
    - [x] Masaüstü kısayolunun açılmama sorunu çözüldü

- [x] 2026-04-02: Universal Info Box Standalone Mantığı Entegrasyonu
    - [x] `run.sh`: Robust launcher mantığı (venv otomatik oluşturma, bağımlılık kontrolü)
    - [x] `overlay.py`: TranslationBlockCard widget tabanlı bağımsız kartlar
    - [x] `overlay.py`: Sürüklenebilir kartlar (mouse drag support)
    - [x] `overlay.py`: Glassmorphism efektleri (border-radius, shadow)
    - [x] `overlay.py`: UIBS mantığıyla Always on Top flag
    - [x] `overlay.py`: Font fitting (otomatik boyut ayarlama)
    - [x] `OCR-Translate.desktop`: Kısayol düzeltmesi (run.sh çağrısı)
    - [x] Masaüstü kısayolunun açılmama sorunu çözüldü

- [ ] 2026-04-02: Büyük Dosyalar Refactoring (500+ satır)
    - [ ] ocr_engine.py (1287 satır) → ocr_engine/ paketine bölme
        - [ ] base.py: OCREngine ABC + TextBlock
        - [ ] easyocr_engine.py: EasyOCREngine
        - [ ] tesseract_engine.py: TesseractEngine
        - [ ] vision_engine.py: VisionLLMEngine
        - [ ] manga_engine.py: MangaOCREngine
        - [ ] paddle_engine.py: PaddleOCREngine
        - [ ] factory.py: OCREngineFactory
        - [ ] utils.py: Yardımcı fonksiyonlar
        - [ ] bubble_detection.py: Konuşma balonu tespiti
    - [ ] dashboard.py (1046 satır) → dashboard/ paketine bölme
        - [ ] widgets.py: PremiumButton, NavButton
        - [ ] home_panel.py: HomePanel
        - [ ] settings_panel.py: SettingsPanel
        - [ ] shortcuts_panel.py: ShortcutsPanel
        - [ ] main_dashboard.py: MainDashboard
    - [ ] main.py (921 satır) → app/ ve utils/ paketlerine bölme
        - [ ] app/worker.py: TranslationWorker
        - [ ] app/app.py: OCRTranslateApp
        - [ ] app/tray.py: System tray utilities
        - [ ] utils/noise_filter.py: _is_translation_noise
        - [ ] utils/logger.py: _global_log_to_console

- [ ] 2026-04-02: Büyük Dosyalar Refactoring (500+ satır)
    - [ ] ocr_engine.py (1287 satır) → ocr_engine/ paketine bölme
        - [ ] base.py: OCREngine ABC + TextBlock
        - [ ] easyocr_engine.py: EasyOCREngine
        - [ ] tesseract_engine.py: TesseractEngine
        - [ ] vision_engine.py: VisionLLMEngine
        - [ ] manga_engine.py: MangaOCREngine
        - [ ] paddle_engine.py: PaddleOCREngine
        - [ ] factory.py: OCREngineFactory
        - [ ] utils.py: Yardımcı fonksiyonlar
        - [ ] bubble_detection.py: Konuşma balonu tespiti
    - [ ] dashboard.py (1046 satır) → dashboard/ paketine bölme
        - [ ] widgets.py: PremiumButton, NavButton
        - [ ] home_panel.py: HomePanel
        - [ ] settings_panel.py: SettingsPanel
        - [ ] shortcuts_panel.py: ShortcutsPanel
        - [ ] main_dashboard.py: MainDashboard
    - [ ] main.py (921 satır) → app/ ve utils/ paketlerine bölme
        - [ ] app/worker.py: TranslationWorker
        - [ ] app/app.py: OCRTranslateApp
        - [ ] app/tray.py: System tray utilities
        - [ ] utils/noise_filter.py: _is_translation_noise
        - [ ] utils/logger.py: _global_log_to_console
