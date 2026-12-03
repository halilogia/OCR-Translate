"""
Browser Extension Backend - FastAPI Server
Handles communication between browser extension and OCR-TRANSLATE hybrid mode
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import logging
import sys
import os

# Add src to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../../src"))

from ocr_engine import CRAFTTextDetector, LaMAInpainter, MangaStyleRenderer
from translator import translate
import numpy as np
import cv2
import base64
from io import BytesIO
from PIL import Image

app = FastAPI(title="OCR-TRANSLATE Browser Extension API", version="1.0.0")

# CORS for browser extension
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact extension ID
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize OCR components
craft_detector = None
lama_inpainter = None
manga_renderer = None


def initialize_ocr_components():
    """Initialize OCR components on startup"""
    global craft_detector, lama_inpainter, manga_renderer
    try:
        logger.info("Initializing OCR components...")
        craft_detector = CRAFTTextDetector(device="cpu")
        lama_inpainter = LaMAInpainter(device="cpu")
        manga_renderer = MangaStyleRenderer()
        logger.info("OCR components initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize OCR components: {e}")
        raise


# Pydantic models
class TranslationRequest(BaseModel):
    image_data: str  # Base64 encoded image
    target_language: str = "tr"  # Default Turkish


class TranslationResponse(BaseModel):
    success: bool
    translated_text: str = ""
    annotated_image: str = ""  # Base64 encoded image with translations
    error: str = ""


class DOMTranslationRequest(BaseModel):
    text_elements: list  # List of {text, x, y, width, height, element_id}
    target_language: str = "tr"


class DOMTranslationResponse(BaseModel):
    success: bool
    translations: list = []  # List of {element_id, original_text, translated_text}
    error: str = ""


@app.on_event("startup")
async def startup_event():
    initialize_ocr_components()


@app.get("/")
async def root():
    return {"message": "OCR-TRANSLATE Browser Extension API", "status": "running"}


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy"
        if craft_detector and lama_inpainter and manga_renderer
        else "initializing",
        "components": {
            "craft_detector": craft_detector is not None,
            "lama_inpainter": lama_inpainter is not None,
            "manga_renderer": manga_renderer is not None,
        },
    }


@app.post("/translate/image", response_model=TranslationResponse)
async def translate_image(request: TranslationRequest):
    """
    Process an image: detect text, translate, and return annotated image
    """
    try:
        # Decode base64 image
        image_data = base64.b64decode(
            request.image_data.split(",")[1]
            if "," in request.image_data
            else request.image_data
        )
        nparr = np.frombuffer(image_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            raise HTTPException(status_code=400, detail="Invalid image data")

        logger.info(f"Processing image: {img.shape}")

        # 1. Detect text regions using CRAFT
        text_blocks = craft_detector.detect(img, text_threshold=0.7)

        if not text_blocks:
            return TranslationResponse(
                success=True,
                translated_text="",
                annotated_image=request.image_data,  # Return original if no text
                error="No text detected",
            )

        # 2. Extract text from regions and translate
        translations = []
        mask = np.zeros(img.shape[:2], dtype=np.uint8)

        for block in text_blocks:
            x, y, w, h = block.box

            # Extract region
            region = img[y : y + h, x : x + w]
            if region.size == 0:
                continue

            # Convert to grayscale for better OCR
            gray = cv2.cvtColor(region, cv2.COLOR_BGR2GRAY)

            # Use existing OCR engine for text extraction (fallback to Tesseract for simplicity)
            # In production, you'd want to integrate with the full OCR pipeline
            try:
                import pytesseract

                custom_config = r"--oem 3 --psm 6"
                text = pytesseract.image_to_string(gray, config=custom_config).strip()

                if text and len(text) > 2:  # Minimum length check
                    # Translate text
                    translated = translate(text, model=None)  # Use default model
                    if translated:
                        translations.append(
                            {
                                "original": text,
                                "translated": translated,
                                "box": [x, y, w, h],
                            }
                        )

                        # Create mask for inpainting
                        cv2.rectangle(mask, (x, y), (x + w, y + h), 255, -1)

            except Exception as e:
                logger.warning(f"OCR/Translation failed for block: {e}")
                continue

        # 3. Inpaint (remove original text)
        if np.any(mask):
            cleaned_img = lama_inpainter.inpaint(img, mask, dilation=10)
        else:
            cleaned_img = img.copy()

        # 4. Render translations using manga style
        annotated_img = cleaned_img.copy()
        for trans in translations:
            x, y, w, h = trans["box"]
            annotated_img = manga_renderer.render_text_on_image(
                annotated_img, trans["translated"], (x, y, w, h)
            )

        # Encode result image
        _, buffer = cv2.imencode(".png", annotated_img)
        encoded_image = base64.b64encode(buffer).decode("utf-8")

        return TranslationResponse(
            success=True,
            translated_text=" | ".join([t["translated"] for t in translations])
            if translations
            else "",
            annotated_image=f"data:image/png;base64,{encoded_image}",
            error="",
        )

    except Exception as e:
        logger.error(f"Translation error: {e}")
        return TranslationResponse(success=False, error=str(e))


@app.post("/translate/dom", response_model=DOMTranslationResponse)
async def translate_dom_elements(request: DOMTranslationRequest):
    """
    Translate DOM text elements directly (for real text replacement)
    """
    try:
        translations = []

        for element in request.text_elements:
            original_text = element.get("text", "").strip()
            if not original_text:
                continue

            # Translate text
            translated_text = translate(original_text, model=None)
            if not translated_text:
                translated_text = original_text  # Fallback to original

            translations.append(
                {
                    "element_id": element.get("element_id", ""),
                    "original_text": original_text,
                    "translated_text": translated_text,
                }
            )

        return DOMTranslationResponse(success=True, translations=translations, error="")

    except Exception as e:
        logger.error(f"DOM translation error: {e}")
        return DOMTranslationResponse(success=False, translations=[], error=str(e))


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8001)
