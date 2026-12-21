from dataclasses import dataclass
from os.path import splitext
from typing import BinaryIO

from rest_framework.exceptions import ValidationError


MAX_IMAGE_SIZE = 5 * 1024 * 1024
ALLOWED_IMAGE_TYPES = {
    "image/jpeg": "jpeg",
    "image/png": "png",
    "image/webp": "webp",
}


@dataclass(frozen=True)
class ValidatedCatalogImage:
    bytes: bytes
    name: str
    content_type: str


def _image_validation_error(message: str) -> ValidationError:
    return ValidationError({"image": [message]})


def detect_image_type(content: bytes) -> str | None:
    if content.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if content.startswith(b"RIFF") and content[8:12] == b"WEBP":
        return "image/webp"
    return None


def validate_catalog_image(upload: BinaryIO) -> ValidatedCatalogImage:
    declared_type = getattr(upload, "content_type", None)
    name = getattr(upload, "name", "") or ""
    declared_size = getattr(upload, "size", None)
    if isinstance(declared_size, int) and declared_size > MAX_IMAGE_SIZE:
        raise _image_validation_error("File exceeds the 5 MB limit.")

    content = upload.read(MAX_IMAGE_SIZE + 1)

    if len(content) == 0:
        raise _image_validation_error("Image file is empty.")
    if len(content) > MAX_IMAGE_SIZE:
        raise _image_validation_error("File exceeds the 5 MB limit.")
    if declared_type not in ALLOWED_IMAGE_TYPES:
        raise _image_validation_error("Unsupported image type.")

    detected_type = detect_image_type(content)
    if detected_type is None:
        raise _image_validation_error("Invalid image file signature.")
    if detected_type != declared_type:
        raise _image_validation_error(
            "File signature does not match the declared MIME type."
        )

    extension = splitext(name)[1].lower()
    extension_types = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
    }
    if extension and extension in extension_types:
        if extension_types[extension] != detected_type:
            raise _image_validation_error(
                "File extension does not match the image type."
            )
    elif extension:
        raise _image_validation_error("Unsupported image file extension.")

    return ValidatedCatalogImage(
        bytes=content,
        name=name,
        content_type=declared_type,
    )
