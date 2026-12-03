"""
CRAFT Utils - Box detection utilities
"""

import numpy as np
import cv2
from typing import List, Tuple


def get_det_boxes(
    textmap: np.ndarray,
    linkmap: np.ndarray,
    text_threshold: float,
    link_threshold: float,
    low_text: float = 0.3,
) -> Tuple[List, List]:
    """
    CRAFT heatmaps'ten metin kutularını ve poligonlarını çıkarır.

    Args:
        textmap: Metin heatmap (H, W)
        linkmap: Karakter bağlantı heatmap (H, W)
        text_threshold: Metin eşiği
        link_threshold: Bağlantı eşiği
        low_text: Düşük metin eşiği

    Returns:
        (boxes, polys): Kutular ve poligonlar listesi
    """
    textmap_comb = textmap.copy()
    textmap_comb[textmap_comb < text_threshold] = 0
    textmap_comb[textmap_comb >= text_threshold] = 1
    textmap_comb = textmap_comb.astype(np.uint8)

    linkmap = linkmap.copy()
    linkmap[linkmap < link_threshold] = 0
    linkmap[linkmap >= link_threshold] = 1
    linkmap = linkmap.astype(np.uint8)

    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    textmap_comb = cv2.dilate(textmap_comb, kernel)

    contours, _ = cv2.findContours(textmap_comb, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    boxes = []
    polys = []

    for contour in contours:
        contour = contour.squeeze()
        if contour.shape[0] < 4:
            continue

        rect = cv2.minAreaRect(contour)
        box = cv2.boxPoints(rect)

        poly = np.array(box)
        boxes.append(poly)
        polys.append(poly)

    return boxes, polys


def warp_boxes(boxes, M, width, height):
    """
    Perspektif dönüşüm matrisi ile kutuları dönüştürür.
    """
    n = len(boxes)
    if n:
        boxes[:, :, 0] = np.clip(boxes[:, :, 0], 0, width)
        boxes[:, :, 1] = np.clip(boxes[:, :, 1], 0, height)

        pts = np.array(boxes, dtype=np.float32).reshape(-1, 2)
        pts = cv2.perspectiveTransform(pts, M)
        boxes = pts.reshape(-1, 4, 2)
    return boxes
