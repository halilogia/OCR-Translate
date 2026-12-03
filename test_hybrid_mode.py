#!/usr/bin/env python3
"""
Hybrid Mode Test Script
CRAFT detector, LaMA inpainter ve Manga renderer'ı test eder.
"""

import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "src"))

import numpy as np
import cv2


def test_craft_detector():
    """CRAFT detector'ı test et."""
    print("=" * 60)
    print("TEST: CRAFT Text Detector")
    print("=" * 60)

    try:
        from ocr_engine import CRAFTTextDetector

        # Test image oluştur (basit text benzeri pattern)
        img = np.ones((400, 600, 3), dtype=np.uint8) * 255
        cv2.putText(
            img, "TEST TEXT", (50, 200), cv2.FONT_HERSHEY_SIMPLEX, 1.5, (0, 0, 0), 3
        )

        detector = CRAFTTextDetector(device="cpu")
        blocks = detector.detect(img, text_threshold=0.5)

        print(f"✓ CRAFT detector yüklendi")
        print(f"✓ Tespit edilen metin bölgeleri: {len(blocks)}")

        if blocks:
            for i, block in enumerate(blocks):
                print(f"  - Block {i + 1}: {block.box}")

        return True
    except Exception as e:
        print(f"✗ CRAFT detector hatası: {e}")
        import traceback

        traceback.print_exc()
        return False


def test_lama_inpainter():
    """LaMA inpainter'ı test et."""
    print("\n" + "=" * 60)
    print("TEST: LaMA Inpainter")
    print("=" * 60)

    try:
        from ocr_engine import LaMAInpainter

        # Test image
        img = np.ones((400, 600, 3), dtype=np.uint8) * 255
        cv2.rectangle(img, (50, 150), (300, 250), (0, 0, 0), -1)

        # Mask oluştur
        mask = np.zeros((400, 600), dtype=np.uint8)
        cv2.rectangle(mask, (50, 150), (300, 250), 255, -1)

        inpainter = LaMAInpainter(device="cpu")
        result = inpainter.inpaint(img, mask, dilation=5)

        print(f"✓ LaMA inpainter yüklendi")
        print(f"✓ Inpainting uygulandı (OpenCV fallback)")
        print(f"✓ Sonuç boyutu: {result.shape}")

        return True
    except Exception as e:
        print(f"✗ LaMA inpainter hatası: {e}")
        import traceback

        traceback.print_exc()
        return False


def test_manga_renderer():
    """Manga renderer'ı test et."""
    print("\n" + "=" * 60)
    print("TEST: Manga-Style Renderer")
    print("=" * 60)

    try:
        from ocr_engine import MangaStyleRenderer

        # Test image
        img = np.ones((400, 600, 3), dtype=np.uint8) * 255

        renderer = MangaStyleRenderer(
            font_size=24, font_color="#FFFFFF", outline_color="#000000", outline_width=2
        )

        result = renderer.render_text_on_image(img, "Test Metni", (50, 150, 300, 100))

        print(f"✓ Manga renderer yüklendi")
        print(f"✓ Metin render edildi")
        print(f"✓ Sonuç boyutu: {result.shape}")

        return True
    except Exception as e:
        print(f"✗ Manga renderer hatası: {e}")
        import traceback

        traceback.print_exc()
        return False


def test_config():
    """Config ayarlarını test et."""
    print("\n" + "=" * 60)
    print("TEST: Config Ayarları")
    print("=" * 60)

    try:
        import config

        print(f"✓ ENABLE_MANGA_MODE: {config.ENABLE_MANGA_MODE}")
        print(f"✓ CRAFT_DETECTION_THRESHOLD: {config.CRAFT_DETECTION_THRESHOLD}")
        print(f"✓ LAMA_INPAINTING_DILATION: {config.LAMA_INPAINTING_DILATION}")
        print(f"✓ MANGA_STYLE_RENDERING: {config.MANGA_STYLE_RENDERING}")

        return True
    except Exception as e:
        print(f"✗ Config hatası: {e}")
        return False


if __name__ == "__main__":
    print("\n" + "🧪 " * 20)
    print("OCR-TRANSLATE Hybrid Mode Test Suite")
    print("🧪 " * 20 + "\n")

    results = []

    # Test config first
    results.append(("Config", test_config()))

    # Test components
    results.append(("CRAFT Detector", test_craft_detector()))
    results.append(("LaMA Inpainter", test_lama_inpainter()))
    results.append(("Manga Renderer", test_manga_renderer()))

    # Summary
    print("\n" + "=" * 60)
    print("TEST SONUÇLARI")
    print("=" * 60)

    passed = sum(1 for _, result in results if result)
    total = len(results)

    for name, result in results:
        status = "✓ PASSED" if result else "✗ FAILED"
        print(f"{status:10} | {name}")

    print(f"\nToplam: {passed}/{total} test başarılı")

    if passed == total:
        print("\n🎉 Tüm testler başarılı! Hybrid mode kullanıma hazır.")
    else:
        print(f"\n⚠️  {total - passed} test başarısız. Lütfen hataları kontrol edin.")

    sys.exit(0 if passed == total else 1)
