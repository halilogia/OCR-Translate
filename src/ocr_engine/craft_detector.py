"""
OCR-TRANSLATE — CRAFT Text Detector
manga-image-translator'dan adapte edilmiş CRAFT tabanlı metin tespit motoru.
Daha hassas bbox tespiti için kullanılır.
"""

import logging
import os
from pathlib import Path
from typing import List, Tuple

import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

from config import THEME
from .base import TextBlock

logger = logging.getLogger(__name__)

CRAFT_MODEL_URL = "https://github.com/zyddnys/manga-image-translator/releases/download/beta-0.3/craft_mlt_25k.pth"
CRAFT_REFINER_URL = "https://github.com/zyddnys/manga-image-translator/releases/download/beta-0.3/craft_refiner_CTW1500.pth"
MODEL_DIR = Path.home() / ".cache" / "ocr-translate" / "models"


class CRAFTTextDetector:
    """
    CRAFT (Character Region Awareness for Text Detection)
    Manga ve çizgi romanlarda metin tespiti için optimize edilmiş.
    """

    def __init__(self, device: str = None):
        self.device = device or ("cuda" if torch.cuda.is_available() else "cpu")
        self.model = None
        self._model_loaded = False

    def _load_model(self):
        if self._model_loaded:
            return

        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        model_path = MODEL_DIR / "craft_mlt_25k.pth"

        if not model_path.exists():
            logger.warning("CRAFT modeli bulunamadı, indiriliyor...")
            self._download_model(model_path)

        try:
            self.model = self._build_craft_model()
            checkpoint = torch.load(
                model_path, map_location=self.device, weights_only=True
            )

            # Farklı checkpoint formatlarını destekle
            if "craft" in checkpoint:
                state_dict = checkpoint["craft"]
            elif "state_dict" in checkpoint:
                state_dict = checkpoint["state_dict"]
            else:
                state_dict = checkpoint

            self.model.load_state_dict(state_dict, strict=False)
            self.model.to(self.device)
            self.model.eval()
            self._model_loaded = True
            logger.info(f"CRAFT modeli yüklendi ({self.device})")
        except Exception as e:
            logger.error(f"CRAFT model yükleme hatası: {e}")
            self._model_loaded = False

    def _download_model(self, model_path: Path):
        import requests

        logger.info(f"CRAFT modeli indiriliyor: {CRAFT_MODEL_URL}")
        response = requests.get(CRAFT_MODEL_URL, stream=True)
        response.raise_for_status()

        with open(model_path, "wb") as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        logger.info("CRAFT modeli indirildi")

    def _build_craft_model(self):
        from .craft_model import CRAFT

        model = CRAFT()
        return model

    def detect(
        self, image: np.ndarray, text_threshold=0.7, link_threshold=0.4
    ) -> List[TextBlock]:
        """
        Görüntüden metin bölgelerini tespit eder.

        Args:
            image: BGR formatında görüntü (numpy array)
            text_threshold: Metin güven eşiği (0-1)
            link_threshold: Karakter bağlantı eşiği (0-1)

        Returns:
            List[TextBlock]: Tespit edilen metin bölgeleri
        """
        if not self._model_loaded:
            self._load_model()

        if not self._model_loaded:
            logger.warning("CRAFT modeli yüklenemedi, boş sonuç döndürülüyor")
            return []

        original_h, original_w = image.shape[:2]

        processed_img = self._preprocess(image)

        with torch.no_grad():
            y, feature = self.model(processed_img)
            y = y.squeeze().cpu().numpy()

            # CRAFT output: [H, W, 2] -> text (channel 0), link (channel 1)
            if len(y.shape) == 3:
                heatmaps = y[:, :, 0]
                affinity_maps = y[:, :, 1]
            else:
                heatmaps = y
                affinity_maps = y.copy()

        boxes = self._get_boxes(heatmaps, affinity_maps, text_threshold, link_threshold)

        blocks = []
        for box in boxes:
            x, y, w, h = box
            blocks.append(TextBlock(text="", box=[x, y, w, h], conf=0.9))

        logger.info(f"CRAFT: {len(blocks)} metin bölgesi tespit edildi")
        return blocks

    def _preprocess(self, image: np.ndarray) -> torch.Tensor:
        target_size = 2560
        h, w = image.shape[:2]

        if max(h, w) <= target_size:
            target_h, target_w = h, w
        else:
            scale = target_size / max(h, w)
            target_h = int(h * scale)
            target_w = int(w * scale)

        resized = cv2.resize(
            image, (target_w, target_h), interpolation=cv2.INTER_LINEAR
        )

        mean = np.array([123.675, 116.28, 103.53])
        std = np.array([58.395, 57.12, 57.375])

        if len(resized.shape) == 2:
            resized = cv2.cvtColor(resized, cv2.COLOR_GRAY2BGR)
        else:
            resized = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)

        img = resized.astype(np.float32)
        img = (img / 255.0 - mean) / std
        img = torch.from_numpy(img).permute(2, 0, 1).unsqueeze(0).float()

        return img.to(self.device)

    def _get_boxes(
        self, heatmaps, affinity_maps, text_threshold, link_threshold
    ) -> List[List[int]]:
        from .craft_utils import get_det_boxes

        boxes, polys = get_det_boxes(
            heatmaps, affinity_maps, text_threshold, link_threshold, low_text=0.3
        )

        result = []
        for box in boxes:
            if len(box) >= 4:
                x_coords = [p[0] for p in box]
                y_coords = [p[1] for p in box]
                x, y = int(min(x_coords)), int(min(y_coords))
                w = int(max(x_coords) - x)
                h = int(max(y_coords) - y)

                if w > 10 and h > 10:
                    result.append([x, y, w, h])

        return result
