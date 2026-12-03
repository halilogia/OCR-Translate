"""
OCR-TRANSLATE — LaMA Inpainting Engine
manga-image-translator'dan adapte edilmiş LaMA tabanlı metin silme motoru.
Tespit edilen metin bölgelerini temiz bir şekilde siler.
"""

import logging
from pathlib import Path
from typing import Optional

import cv2
import numpy as np
import torch

logger = logging.getLogger(__name__)

LAMA_MODEL_URL = "https://huggingface.co/akhaliach/Big-LAMA/resolve/main/big-lama"
MODEL_DIR = Path.home() / ".cache" / "ocr-translate" / "models"


class LaMAInpainter:
    """
    LaMA (Large Mask Inpainting) ile metin silme.
    Manga ve çizgi romanlarda yüksek kaliteli temizleme sağlar.
    """

    def __init__(self, device: str = None, model_size: str = "large"):
        self.device = device or ("cuda" if torch.cuda.is_available() else "cpu")
        self.model_size = model_size
        self.model = None
        self._model_loaded = False

    def _load_model(self):
        if self._model_loaded:
            return

        MODEL_DIR.mkdir(parents=True, exist_ok=True)

        try:
            self.model = self._build_lama_model()
            self._model_loaded = True
            logger.info(f"LaMA modeli yüklendi ({self.device})")
        except Exception as e:
            logger.error(f"LaMA model yükleme hatası: {e}")
            self._model_loaded = False

    def _build_lama_model(self):
        try:
            from .lama_model import LAModel

            model = LAModel()
            model_path = MODEL_DIR / "big-lama"

            if not model_path.exists():
                logger.warning("LaMA modeli bulunamadı. Basit inpainting kullanılacak.")
                return None

            state_dict = torch.load(model_path, map_location=self.device)
            model.load_state_dict(state_dict)
            model.to(self.device)
            model.eval()

            return model
        except ImportError:
            logger.warning("LaMA model yapısı eksik, basit inpainting fallback")
            return None

    def inpaint(
        self, image: np.ndarray, mask: np.ndarray, dilation: int = 10
    ) -> np.ndarray:
        """
        Görüntüden mask bölgesini siler (inpainting).

        Args:
            image: BGR formatında görüntü (H, W, 3)
            mask: Binary mask (H, W) - 255 silinecek bölge
            dilation: Mask genişletme piksel sayısı

        Returns:
            Inpainting uygulanmış görüntü
        """
        if mask is None or mask.sum() == 0:
            return image

        if dilation > 0:
            kernel = np.ones((dilation, dilation), np.uint8)
            mask = cv2.dilate(mask, kernel, iterations=1)

        if self._model_loaded and self.model is not None:
            return self._lama_inpaint(image, mask)
        else:
            return self._opencv_inpaint(image, mask)

    def _lama_inpaint(self, image: np.ndarray, mask: np.ndarray) -> np.ndarray:
        """LaMA ile profesyonel inpainting."""
        try:
            image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            image_tensor = self._preprocess_image(image_rgb)
            mask_tensor = self._preprocess_mask(mask, image.shape[:2])

            with torch.no_grad():
                result = self.model(image_tensor, mask_tensor)

            result_np = self._postprocess_result(result)
            return cv2.cvtColor(result_np, cv2.COLOR_RGB2BGR)

        except Exception as e:
            logger.error(f"LaMA inpainting hatası, OpenCV fallback: {e}")
            return self._opencv_inpaint(image, mask)

    def _opencv_inpaint(self, image: np.ndarray, mask: np.ndarray) -> np.ndarray:
        """OpenCV Telea ile basit inpainting (fallback)."""
        mask_uint8 = (mask > 0).astype(np.uint8) * 255
        result = cv2.inpaint(
            image, mask_uint8, inpaintRadius=3, flags=cv2.INPAINT_TELEA
        )
        logger.info("OpenCV inpainting uygulandı (fallback)")
        return result

    def _preprocess_image(self, image: np.ndarray) -> torch.Tensor:
        """Görüntüyü model input formatına çevir."""
        img = image.astype(np.float32) / 255.0
        tensor = torch.from_numpy(img).permute(2, 0, 1).unsqueeze(0)
        return tensor.to(self.device)

    def _preprocess_mask(self, mask: np.ndarray, target_size: tuple) -> torch.Tensor:
        """Mask'i model input formatına çevir."""
        h, w = target_size
        mask_resized = cv2.resize(mask, (w, h), interpolation=cv2.INTER_NEAREST)
        mask_float = mask_resized.astype(np.float32) / 255.0
        mask_binary = (mask_float > 0.5).astype(np.float32)
        tensor = torch.from_numpy(mask_binary).unsqueeze(0).unsqueeze(0)
        return tensor.to(self.device)

    def _postprocess_result(self, tensor: torch.Tensor) -> np.ndarray:
        """Model çıktısını görüntü formatına çevir."""
        result = tensor.squeeze(0).permute(1, 2, 0).cpu().numpy()
        result = np.clip(result * 255.0, 0, 255).astype(np.uint8)
        return result

    def create_mask_from_boxes(
        self, image_shape: tuple, boxes: list, dilation: int = 10
    ) -> np.ndarray:
        """
        Text box'lardan binary mask oluşturur.

        Args:
            image_shape: (H, W) görüntü boyutu
            boxes: [[x, y, w, h], ...] formatında kutular
            dilation: Mask genişletme

        Returns:
            Binary mask (H, W)
        """
        h, w = image_shape[:2]
        mask = np.zeros((h, w), dtype=np.uint8)

        for box in boxes:
            x, y, bw, bh = box
            x1 = max(0, int(x) - dilation)
            y1 = max(0, int(y) - dilation)
            x2 = min(w, int(x + bw) + dilation)
            y2 = min(h, int(y + bh) + dilation)
            mask[y1:y2, x1:x2] = 255

        return mask
