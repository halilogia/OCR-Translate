# OCR-TRANSLATE — Geliştirme Önerileri ve Teknik Rapor

## 2026-03-28 Kapsamlı Kod Analizi Sonuçları

---

## UYGULANAN İYİLEŞTİRMELER

### 1. OCR Kalitesi: Preprocessing Pipeline Güçlendirme

**Mevcut Durum:** Tesseract için 4 pipeline (otsu, adaptive, inverted, sharpened) vardı. EasyOCR sadece CLAHE kullanıyordu.

**Uygulanan Değişiklikler:**
- `ocr_engine.py`: NLMeans denoising eklendi (bilateral filter'dan daha iyi gürültü azaltma)
- Unsharp mask sharpening (gaussian blur tabanlı, daha doğal sonuç)
- `_deskew()` fonksiyonu eklendi (eğik metin düzeltme)
- `_morphological_cleanup()` fonksiyonu eklendi (küçük noktaları ve boşlukları kapatır)
- CLAHE clip limit 2.0 → 3.0 (düşük kontrasta daha dayanıklı)
- 4. pipeline eklendi: `otsu_clahe` (direkt CLAHE uygulanmış gri ton üzerine Otsu)
- EasyOCR preprocess: NLMeans + CLAHE + unsharp mask kombinasyonu
- `_ensure_min_size()` hedef genişlik parametresi eklendi

**Beklenen Fayda:** %15-25 daha net OCR okuma, özellikle düşük kontrastlı ve gürültülü görüntülerde.

### 2. Çeviri Kalitesi: Prompt Engineering

**Mevcut Durum:** İngilizce prompt, temperature 0.4, num_predict 512.

**Uygulanan Değişiklikler:**
- Prompt tamamen Türkçe'ye çevrildi (model daha iyi anlıyor)
- Temperature 0.4 → 0.3 (daha deterministik, daha az halüsinasyon)
- `repeat_penalty: 1.1` eklendi (tekrarı engeller)
- `top_p: 0.9` eklendi (çekirdek örnekleme)
- Çeviri prompt'u batch çeviri için optimize edildi
- Prompt sızıntı kontrolü hem translator.py hem main.py'de eklendi

**Beklenen Fayda:** %20 daha doğal ve akıcı Türkçe çeviri.

### 3. Cache Bug Fix: Boiling Frog Problemi

**Mevcut Durum:** Küçük değişiklikler birikerek büyük fark yaratsa bile yakalanamıyordu. Her karşılaştırma sadece `_last_text` ile yapılıyordu.

**Uygulanan Değişiklikler:**
- `_original_text` ve `_accumulated_diff` kavramları eklendi
- Küçük farklar biriktiriliyor, toplam %30+ birikimli fark olunca yeni metin kabul ediliyor
- Thread-safe hale getirildi (`threading.Lock()`)

**Beklenen Fayda:** Yavaş değişen metinlerin artık yakalanması.

### 4. Cache Bug Fix: En İyi Eşleşme

**Mevcut Durum:** `get_cached_translation()` ilk eşleşeni döndürüyordu, en yüksek benzerlik skorlu olanı değil.

**Uygulanan Değişiklikler:**
- `best_match` ve `best_ratio` değişkenleri ile en yüksek skorlu eşleşme bulunuyor

**Beklenen Fayda:** Daha doğru cache eşleşmesi.

### 5. Main Worker: OCR Filtreleme İyileştirme

**Uygulanan Değişiklikler:**
- Düşük güvenli bloklar (conf < 0.20) filtreleniyor
- Duplicate blok tespiti eklendi (normalized lowercase karşılaştırma)
- `config.ENABLE_REFINER` kontrolü ile refiner koşullandırıldı
- Boş refine sonuçları filtreleniyor
- Çeviri çıktısında `_is_translation_noise()` gürültü kontrolü
- Engine modül yüklenirken bir kez import ediliyor (performans)

### 6. Refiner: Rule Set Genişletme

**Uygulanan Değişiklikler:**
- 15+ yeni OCR düzeltme kuralı eklendi (Tm→I'm, Tl→I'll, vb.)
- Visual_refine timeout 15s → 10s
- JPEG kalite 85 (hız/kalite dengesi)
- `num_predict: 256` eklendi (kısa yanıt için)
- Prompt sızıntı pattern listesi genişletildi

### 7. Storage: Atomic Write

**Uygulanan Değişiklikler:**
- `os.replace()` ile atomic write (yarım dosya yazımını engeller)
- `ensure_ascii=False` eklendi (Türkçe karakter desteği)
- UTF-8 encoding açıkça belirtildi

---

## GELECEK ÖNERİLERİ (Uygulanmadı)

### Öneri 1: Adaptive Capture Interval

**Mevcut Durum:** Sabit 750ms interval (veya kullanıcı ayarı).
**Öneri:** OCR sonucu değişmediğinde interval'i kademeli olarak artır (750ms → 1500ms → 3000ms). Değişiklik algılandığında tekrar 750ms'ye düş.
**Beklenen Fayda:** %30-50 CPU tasarrufu, sabit sahnelerde.
**Zorluk:** Düşük

### Öneri 2: OCR Confidence Weighted Voting

**Mevcut Durum:** Tesseract 4 pipeline'ı çalıştırıyor, en çok alfabetik karakter içeren seçiliyor.
**Öneri:** Her pipeline'ın sonucunu güven skoruyla ağırlıklandır. Yüksek güvenli sonuçlar daha fazla oy alsın.
**Beklenen Fayda:** %10 daha doğru OCR.
**Zorluk:** Orta

### Öneri 3: Translation Caching with Semantic Similarity

**Mevcut Durum:** SequenceMatcher tabanlı metin benzerliği.
**Öneri:** Sentence embeddings (örn. sentence-transformers) ile semantik benzerlik. "The cat sat on the mat" ve "A cat sat on the rug" gibi anlamsal olarak yakın metinleri cache'ten bulabilir.
**Beklenen Fayda:** Cache hit oranı %40+ artış.
**Zorluk:** Yüksek (ek bağımlılık: sentence-transformers)

### Öneri 4: Progressive OCR Refinement

**Mevcut Durum:** Her frame'de tam OCR pipeline çalışır.
**Öneri:** Önceki frame'den blok koordinatlarını kullanarak sadece değişen bölgelerde OCR yap. Değişmeyen blokları cache'ten al.
**Beklenen Fayda:** %60+ hız artışı, sabit sahnelerde.
**Zorluk:** Yüksek

### Öneri 5: Multi-Language Support

**Mevcut Durum:** Sadece İngilizce → Türkçe.
**Öneri:** OCR_LANG ve hedef dil ayarlanabilir yapılsın. Config'te dil çiftleri tanımlansın.
**Beklenen Fayda:** Evrensel çeviri aracına dönüşüm.
**Zorluk:** Orta

---

## Aura Background Engine (Pipewire) — Teknik Rapor

KDE Plasma 6 (Wayland) ortamında en üst segment pencere yakalama teknolojisi üzerine yapılan 2026 güncelliğindeki araştırma özeti.

### Araştırma Bulguları

1. **Pipewire Dominansı**: Wayland'de pencerelerin "arka planını" okumak için tek güvenilir yol `xdg-desktop-portal` üzerinden sağlanan Pipewire akışlarıdır.
2. **Alt-Tab Uyumluluğu**: Bu yöntem, pencerenin ekran kartındaki görüntü belleğine (DMA-BUF) doğrudan eriştiği için, pencere altta kalsa bile görüntüyü sızdırmadan yakalayabilmektedir.
3. **KDE 6 Stabilitesi**: KDE Plasma 6.2 ve sonrasında bu portal entegrasyonu "Persistent Permissions" özelliğiyle daha da kolaylaşmıştır.

### Karar
Pipewire kullanımı "AAA" kalite için bir seçenek değil, zorunluluktur.

---

## 2026-04-02: Universal Info Box Standalone Entegrasyonu

### Uygulanan İyileştirmeler

#### 1. Robust Launcher (run.sh)

**Mevcut Durum:** run.sh basit bir launcher'dı, sanal ortam yoksa hata veriyordu.

**Uygulanan Değişiklikler:**
- `run.sh`: Universal_Info_Box_Standalone projesindeki robust launcher mantığı uygulandı
- Sanal ortam yoksa otomatik oluşturma (`python3 -m venv venv`)
- Her açılışta bağımlılık kontrolü (`pip install -r requirements.txt --quiet`)
- Hata durumunda terminali açık tutma (diagnostik için)
- Masaüstü kısayolu (OCR-Translate.desktop) güncellendi

**Beklenen Fayda:** Uygulamanın her koşulda sorunsuz açılması, bağımlılık eksikliklerinin otomatik giderilmesi.

#### 2. Premium Overlay Kartları (overlay.py)

**Mevcut Durum:** QPainter ile basit dikdörtgen ve metin çizimi yapılıyordu.

**Uygulanan Değişiklikler:**
- `TranslationBlockCard`: Bağımsız widget tabanlı kartlar oluşturuldu
- UIBS (Universal Info Box Standalone) mantığı uygulandı
- Her blok bağımsız widget olarak çalışıyor (Always on Top, FramelessWindowHint)
- Sürüklenebilir kartlar (mousePressEvent, mouseMoveEvent, mouseReleaseEvent)
- Glassmorphism efektleri (border-radius: 8px, shadow: blur 15px)
- Otomatik font boyutu ayarlama (_get_fitted_font binary descent algoritması)
- Arka plan rengine göre metin rengi otomatik seçimi (luminance hesaplama)
- Kaynak metin gösterimi (opsiyonel, küçük ve şeffaf)

**Beklenen Fayda:** 
- Premium UI hissi (MORT tarzı basit kutudan çok daha iyi)
- Kullanıcı kartları sürükleyip istediği yere taşıyabilir
- Her ekran boyutunda doğru font boyutu
- Arka plan rengine uyumlu metin rengi

### Gelecek Önerileri (Uygulanmadı)

#### Öneri 1: Bottom Mode Overlay İyileştirme

**Mevcut Durum:** `config.OVERLAY_MODE = "bottom"` için overlay.py'de update_text metodu pasif.

**Öneri:** Bottom modu için de şık bir alt panel kartı oluşturulmalı. TranslationBlockCard benzeri ama ekranın altında sabit konumda.

**Zorluk:** Düşük

#### Öneri 2: Kart Animasyonları

**Mevcut Durum:** Kartlar anında beliriyor/kayboluyor.

**Öneri:** Framer Motion benzeri animasyon kütüphanesi ile kartların fade-in/fade-out veya slide-in animasyonları eklenebilir. PyQt5 için QPropertyAnimation kullanılabilir.

**Zorluk:** Orta

#### Öneri 3: Kart Etkileşimleri

**Mevcut Durum:** Sadece sürüklenebilir.

**Öneri:** 
- Çift tıklama ile orijinal/çeviri arasında geçiş
- Sağ tık menüsü ile "Kopyala", "Font Boyutu Değiştir" gibi seçenekler
- Hover efekti ile kartı hafifçe büyütme

**Zorluk:** Orta

#### Öneri 4: Persistence (Kart Pozisyonları)

**Mevcut Durum:** Kartlar her seferinde OCR koordinatlarına yerleşiyor.

**Öneri:** Kullanıcının sürüklediği pozisyonlar storage.py ile kaydedilip sonraki açılışta hatırlanabilir.

**Zorluk:** Yüksek

---

## 2026-04-02: Universal Info Box Standalone Entegrasyonu

### Uygulanan İyileştirmeler

#### 1. Robust Launcher (run.sh)

**Mevcut Durum:** run.sh basit bir launcher'dı, sanal ortam yoksa hata veriyordu.

**Uygulanan Değişiklikler:**
- `run.sh`: Universal_Info_Box_Standalone projesindeki robust launcher mantığı uygulandı
- Sanal ortam yoksa otomatik oluşturma (`python3 -m venv venv`)
- Her açılışta bağımlılık kontrolü (`pip install -r requirements.txt --quiet`)
- Hata durumunda terminali açık tutma (diagnostik için)
- Masaüstü kısayolu (OCR-Translate.desktop) güncellendi

**Beklenen Fayda:** Uygulamanın her koşulda sorunsuz açılması, bağımlılık eksikliklerinin otomatik giderilmesi.

#### 2. Premium Overlay Kartları (overlay.py)

**Mevcut Durum:** QPainter ile basit dikdörtgen ve metin çizimi yapılıyordu.

**Uygulanan Değişiklikler:**
- `TranslationBlockCard`: Bağımsız widget tabanlı kartlar oluşturuldu
- UIBS (Universal Info Box Standalone) mantığı uygulandı
- Her blok bağımsız widget olarak çalışıyor (Always on Top, FramelessWindowHint)
- Sürüklenebilir kartlar (mousePressEvent, mouseMoveEvent, mouseReleaseEvent)
- Glassmorphism efektleri (border-radius: 8px, shadow: blur 15px)
- Otomatik font boyutu ayarlama (_get_fitted_font binary descent algoritması)
- Arka plan rengine göre metin rengi otomatik seçimi (luminance hesaplama)
- Kaynak metin gösterimi (opsiyonel, küçük ve şeffaf)

**Beklenen Fayda:** 
- Premium UI hissi (MORT tarzı basit kutudan çok daha iyi)
- Kullanıcı kartları sürükleyip istediği yere taşıyabilir
- Her ekran boyutunda doğru font boyutu
- Arka plan rengine uyumlu metin rengi

### Gelecek Önerileri (Uygulanmadı)

#### Öneri 1: Bottom Mode Overlay İyileştirme

**Mevcut Durum:** `config.OVERLAY_MODE = "bottom"` için overlay.py'de update_text metodu pasif.

**Öneri:** Bottom modu için de şık bir alt panel kartı oluşturulmalı. TranslationBlockCard benzeri ama ekranın altında sabit konumda.

**Zorluk:** Düşük

#### Öneri 2: Kart Animasyonları

**Mevcut Durum:** Kartlar anında beliriyor/kayboluyor.

**Öneri:** Framer Motion benzeri animasyon kütüphanesi ile kartların fade-in/fade-out veya slide-in animasyonları eklenebilir. PyQt5 için QPropertyAnimation kullanılabilir.

**Zorluk:** Orta

#### Öneri 3: Kart Etkileşimleri

**Mevcut Durum:** Sadece sürüklenebilir.

**Öneri:** 
- Çift tıklama ile orijinal/çeviri arasında geçiş
- Sağ tık menüsü ile "Kopyala", "Font Boyutu Değiştir" gibi seçenekler
- Hover efekti ile kartı hafifçe büyütme

**Zorluk:** Orta

#### Öneri 4: Persistence (Kart Pozisyonları)

**Mevcut Durum:** Kartlar her seferinde OCR koordinatlarına yerleşiyor.

**Öneri:** Kullanıcının sürüklediği pozisyonlar storage.py ile kaydedilip sonraki açılışta hatırlanabilir.

**Zorluk:** Yüksek

---

## 2026-04-02: Büyük Dosyalar Refactoring Planı

### Mevcut Durum Analizi

Proje büyüklüğü ile birlikte 3 dosya 500 satır sınırını aşmış durumda:

| Dosya | Satır | Sorun |
|-------|-------|-------|
| ocr_engine.py | 1287 | 6 farklı OCR motoru + yardımcı fonksiyonlar tek dosyada |
| dashboard.py | 1046 | 3 panel + main dashboard tek dosyada |
| main.py | 921 | Worker + App orchestration tek dosyada |

### Önerilen Refactoring Stratejisi

**Prensip:** Her dosya tek bir sorumluluk alanını yönetmeli ve 300 satırı aşmamalı.

**ocr_engine.py Bölme:**
- Her OCR motoru kendi dosyasında
- Factory pattern ile merkezi erişim
- Yardımcı fonksiyonlar utils.py'de
- Bubble detection ayrı modülde

**dashboard.py Bölme:**
- Her panel kendi dosyasında
- Widget'lar ayrı dosyada
- Main dashboard orchestration ayrı dosyada

**main.py Bölme:**
- Worker logic ayrı dosyada
- App orchestration ayrı dosyada
- Utility fonksiyonları utils/ paketinde

### Beklenen Faydalar

1. **Bakım Kolaylığı**: Her modül bağımsız test edilebilir
2. **Yeniden Kullanılabilirlik**: Component'ler başka yerlerde kullanılabilir
3. **Performans**: Lazy loading ile sadece ihtiyaç duyulan modüller yüklenir
4. **Ekip Çalışması**: Farklı developer'lar aynı anda farklı modüllerde çalışabilir
5. **Single Responsibility**: Her dosya tek bir şeyi iyi yapar

### Uygulama Zorluğu: Orta

- Mevcut test'lerin geçmeye devam etmesi gerekiyor
- Import path'lerin güncellenmesi gerekiyor
- Geriye dönük uyumluluk korunmalı (`__init__.py` ile)

### Risk Analizi

| Risk | Olasılık | Etki | Mitigasyon |
|------|----------|------|------------|
| Breaking changes | Düşük | Yüksek | `__init__.py` ile public API aynı tutulacak |
| Test failure | Orta | Orta | Her adımda test çalıştırılacak |
| Import döngüsü | Düşük | Yüksek | Dependency graph önceden çizilecek |

### Sonraki Adımlar

1. Refactoring planı onaylanırsa, ocr_engine.py ile başlanacak
2. Her motor ayrı dosyaya taşınacak
3. Test'ler her adımda çalıştırılacak
4. Son olarak dashboard.py ve main.py bölünecek

---

## 2026-04-02: Büyük Dosyalar Refactoring Planı

### Mevcut Durum Analizi

Proje büyüklüğü ile birlikte 3 dosya 500 satır sınırını aşmış durumda:

| Dosya | Satır | Sorun |
|-------|-------|-------|
| ocr_engine.py | 1287 | 6 farklı OCR motoru + yardımcı fonksiyonlar tek dosyada |
| dashboard.py | 1046 | 3 panel + main dashboard tek dosyada |
| main.py | 921 | Worker + App orchestration tek dosyada |

### Önerilen Refactoring Stratejisi

**Prensip:** Her dosya tek bir sorumluluk alanını yönetmeli ve 300 satırı aşmamalı.

**ocr_engine.py Bölme:**
- Her OCR motoru kendi dosyasında
- Factory pattern ile merkezi erişim
- Yardımcı fonksiyonlar utils.py'de
- Bubble detection ayrı modülde

**dashboard.py Bölme:**
- Her panel kendi dosyasında
- Widget'lar ayrı dosyada
- Main dashboard orchestration ayrı dosyada

**main.py Bölme:**
- Worker logic ayrı dosyada
- App orchestration ayrı dosyada
- Utility fonksiyonları utils/ paketinde

### Beklenen Faydalar

1. **Bakım Kolaylığı**: Her modül bağımsız test edilebilir
2. **Yeniden Kullanılabilirlik**: Component'ler başka yerlerde kullanılabilir
3. **Performans**: Lazy loading ile sadece ihtiyaç duyulan modüller yüklenir
4. **Ekip Çalışması**: Farklı developer'lar aynı anda farklı modüllerde çalışabilir
5. **Single Responsibility**: Her dosya tek bir şeyi iyi yapar

### Uygulama Zorluğu: Orta

- Mevcut test'lerin geçmeye devam etmesi gerekiyor
- Import path'lerin güncellenmesi gerekiyor
- Geriye dönük uyumluluk korunmalı (`__init__.py` ile)

### Risk Analizi

| Risk | Olasılık | Etki | Mitigasyon |
|------|----------|------|------------|
| Breaking changes | Düşük | Yüksek | `__init__.py` ile public API aynı tutulacak |
| Test failure | Orta | Orta | Her adımda test çalıştırılacak |
| Import döngüsü | Düşük | Yüksek | Dependency graph önceden çizilecek |

### Sonraki Adımlar

1. Refactoring planı onaylanırsa, ocr_engine.py ile başlanacak
2. Her motor ayrı dosyaya taşınacak
3. Test'ler her adımda çalıştırılacak
4. Son olarak dashboard.py ve main.py bölünecek
