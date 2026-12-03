"""
OCR-TRANSLATE — Manga-Style Rendering Engine
manga-image-translator'dan adapte edilmiş metin yerleştirme motoru.
Manga ve çizgi romanlarda profesyonel tipografi sağlar.
"""

import logging
from typing import Optional, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from config import (
    OVERLAY_FONT_SIZE,
    OVERLAY_FONT_COLOR,
    OVERLAY_OUTLINE_COLOR,
    OVERLAY_OUTLINE_WIDTH,
    THEME,
)

logger = logging.getLogger(__name__)


class MangaStyleRenderer:
    """
    Manga ve çizgi romanlar için optimize edilmiş metin yerleştirme.
    - Beyaz metin + kalın siyah outline
    - Otomatik font boyutu ayarlama
    - Speech bubble içine sığdırma
    """

    def __init__(
        self,
        font_size: int = OVERLAY_FONT_SIZE,
        font_color: str = OVERLAY_FONT_COLOR,
        outline_color: str = OVERLAY_OUTLINE_COLOR,
        outline_width: int = OVERLAY_OUTLINE_WIDTH,
    ):
        self.font_size = font_size
        self.font_color = self._hex_to_rgb(font_color)
        self.outline_color = self._hex_to_rgb(outline_color)
        self.outline_width = outline_width
        self.font = self._load_font(font_size)

    def _load_font(self, size: int) -> ImageFont.FreeTypeFont:
        """Sistem fontu yükle."""
        font_paths = [
            "/usr/share/fonts/TTF/Outfit-Regular.ttf",
            "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
            "/usr/share/fonts/dejavu/DejaVuSans.ttf",
        ]

        for path in font_paths:
            try:
                return ImageFont.truetype(path, size)
            except (IOError, OSError):
                continue

        logger.warning("Font bulunamadı, default kullanılıyor")
        return ImageFont.load_default()

    def _hex_to_rgb(self, hex_color: str) -> Tuple[int, int, int]:
        """Hex renk kodunu RGB'ye çevir."""
        hex_color = hex_color.lstrip("#")
        return tuple(int(hex_color[i : i + 2], 16) for i in (0, 2, 4))

    def render_text_on_image(
        self,
        image: np.ndarray,
        text: str,
        position: Tuple[int, int, int, int],
        bubble_region: Optional[Tuple[int, int, int, int]] = None,
    ) -> np.ndarray:
        """
        Görüntü üzerine manga-style metin yerleştir.

        Args:
            image: BGR formatında görüntü
            text: Yerleştirilecek metin
            position: (x, y, w, h) metin bölgesi
            bubble_region: (x, y, w, h) speech bubble bölgesi (opsiyonel)

        Returns:
            Metin eklenmiş görüntü
        """
        x, y, w, h = position

        if w <= 0 or h <= 0:
            logger.warning(f"Geçersiz metin bölgesi: {position}")
            return image

        pil_image = Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
        draw = ImageDraw.Draw(pil_image)

        if bubble_region:
            font_size = self._calculate_font_size_for_bubble(text, bubble_region, draw)
            font = self._load_font(font_size)
        else:
            font = self.font
            font_size = self.font_size

        lines = self._wrap_text(text, font, w - 10)

        total_height = font_size * len(lines) + 5 * (len(lines) - 1)
        start_y = y + (h - total_height) // 2

        for i, line in enumerate(lines):
            line_y = start_y + i * (font_size + 5)

            self._draw_text_with_outline(draw, line, (x + 5, line_y), font, font_size)

        result = cv2.cvtColor(np.array(pil_image), cv2.COLOR_RGB2BGR)
        return result

    def _draw_text_with_outline(
        self,
        draw: ImageDraw.ImageDraw,
        text: str,
        position: Tuple[int, int],
        font: ImageFont.FreeTypeFont,
        font_size: int,
    ):
        """
        Outline (kontur) ile metin çiz.
        Manga-style: beyaz metin + siyah outline.
        """
        x, y = position

        for dx in range(-self.outline_width, self.outline_width + 1):
            for dy in range(-self.outline_width, self.outline_width + 1):
                if dx == 0 and dy == 0:
                    continue
                draw.text(
                    (x + dx, y + dy),
                    text,
                    font=font,
                    fill=self.outline_color,
                )

        draw.text((x, y), text, font=font, fill=self.font_color)

    def _wrap_text(
        self, text: str, font: ImageFont.FreeTypeFont, max_width: int
    ) -> list:
        """Metni max genişliğe göre satırlara böl."""
        words = text.split()
        lines = []
        current_line = []

        for word in words:
            test_line = " ".join(current_line + [word])
            bbox = font.getbbox(test_line)
            if bbox[2] <= max_width:
                current_line.append(word)
            else:
                if current_line:
                    lines.append(" ".join(current_line))
                    current_line = [word]
                else:
                    lines.append(word)

        if current_line:
            lines.append(" ".join(current_line))

        return lines if lines else [text]

    def _calculate_font_size_for_bubble(
        self,
        text: str,
        bubble_region: Tuple[int, int, int, int],
        draw: ImageDraw.ImageDraw,
    ) -> int:
        """
        Speech bubble içine sığacak maksimum font boyutunu hesapla.
        """
        bx, by, bw, bh = bubble_region
        max_font_size = min(bw, bh) // 3
        min_font_size = 12

        for size in range(max_font_size, min_font_size - 1, -2):
            font = self._load_font(size)
            lines = self._wrap_text(text, font, bw - 20)
            total_height = size * len(lines) + 5 * (len(lines) - 1)

            if total_height <= bh - 20:
                return size

        return min_font_size

    def create_manga_panel(
        self,
        image: np.ndarray,
        texts_and_positions: list,
    ) -> np.ndarray:
        """
        Birden fazla metni manga paneli üzerine yerleştir.

        Args:
            image: Arka plan görüntüsü
            texts_and_positions: [(text, (x, y, w, h), bubble_region), ...]

        Returns:
            Metinler eklenmiş görüntü
        """
        result = image.copy()

        for item in texts_and_positions:
            if len(item) == 2:
                text, position = item
                bubble_region = None
            else:
                text, position, bubble_region = item

            result = self.render_text_on_image(result, text, position, bubble_region)

        return result
