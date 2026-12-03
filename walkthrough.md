# Aura Arka Plan Motoru (Pipewire) - Walkthrough

Uygulamanın "MORT" seviyesindeki en üst segment kabilıyeti: **Dinamik Arka Plan Yakalama.**

## Teknik Başarılar

### 1. Aura Engine: Pipewire Portal Entegrasyonu
- **Teknoloji**: `xdg-desktop-portal` + `QtDBus`.
- **Sonuç**: Uygulama, KDE 6 Wayland üzerinden bir pencere için "Görüntü Akışı" (ScreenCast) oturumu açar. Bu, pencerelerin üzerine başka uygulama bindiğinde OCR'ın bozulmasını engeller.

### 2. GStreamer "Zero-Overlap" Capture
- **Backend**: `pipewiresrc` üzerinden doğrudan kare (frame) yakalama.
- **Güç**: Pencereyi simge durumuna küçültmediğiniz sürece, ekranda görünür olmasa bile (başka pencerelerin arkasında kalsa bile) saniyeler içinde saf veriyi okur.

### 3. Otomatik Handshake
- **Akış**: `SELECT WINDOW` dedikten sonra KDE size bir kez "Bu pencereyi aura-translate ile paylaş" diye sorar. Onay verdiğiniz an, Aura motoru görünmez bir şekilde devreye girer.

## Kullanıcı Deneyimi (AAA Standardı)
- [x] **Alt-Tab Güvenli**: Başka pencerede çalışırken çeviri devam eder.
- [x] **Dinamik Takip**: Pencere hareket etse de stream üzerinden yakalandığı için konum bağımsızdır.
- [x] **Diagnostic**: `console.log` dosyasında `AURA-READY` satırı ile akışın başladığı görülebilir.

### 4. Sovereign i18n & Capture Selection
- **i18n**: JSON tabanlı çoklu dil sistemi (TR/EN).
- **Yakalama Yöntemi (Capture Method)**: Dashboard üzerinden Aura (Arka Plan) ve KDE Native (Spectacle) modları arasında manuel geçiş imkanı.
- **KDE Native Modu**: KDE 6'nın en stabil yakalama API'sini (`spectacle --window`) doğrudan tetikler.
- **Aura Modu**: Pipewire üzerinden sızdırmaz, "Alt-Tab" güvenli arka plan yakalaması sağlar.

### 5. Modular Sidebar Dashboard (AAA UI)
- **Mimari**: `Sidebar` + `QStackedWidget` tabanlı modüler yapı.
- **Paneller**: `Ana Ekran` (Kontrol) ve `Ayarlar` (Konfigürasyon) panelleri ayrıştırıldı.
- **Dinamik Geçiş**: Paneller arası geçişlerde aktif buton highlight'ı ve pürüzsüz navigasyon.
- **Genişletilebilirlik**: Yeni panel eklemek için sadece `dashboard.py` içerisinde bir sınıf tanımlayıp `stack.addWidget` ile eklemek yeterli. (Açık Sistem).

### 6. Kalıcı Ayarlar (Persistence)
- **Sistem**: `src/storage.py` üzerinden JSON tabanlı kalıcı depolama.
- **Kapsam**: Model, OCR Motoru, Tarama Aralığı, Overlay Stili ve Yakalama Yöntemi.
- **Sonuç**: Kullanıcı uygulamayı kapatsa bile tüm seçimleri korunur ve açılışta UI bileşenlerine otomatik olarak uygulanır. (AAA State Management).

### 7. Cognitive Refiner (AI Metin Düzeltme & Multi-modal)
- **Mimarî**: OCR -> **Refiner (Görsel + Metin)** -> Translator.
- **Hibrit Metot**: 
    - **Rule-based**: Sık yapılan hataları Regex ile hızla düzeltir.
    - **Multi-modal Visual Refinement**: Tesseract çıktısını ve orijinal görüntüyü birlikte `glm-ocr` AI modeline gönderir. AI, görsel bağlama bakarak harf hatalarını (`8` vs `B`) insansı bir doğrulukla düzeltir.
- **Sonuç**: Hız (Tesseract) ve Doğruluk (Vision) arasındaki mükemmel denge sağlandı. (AAA Hybrid Solution).

---
*Proje artık Linux ekosistemindeki en gelişmiş ve profesyonel (Sovereign) arayüz mimarisine sahip ekran çeviri araçlarından biridir.*
