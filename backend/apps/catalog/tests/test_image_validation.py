from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase
from rest_framework.exceptions import ValidationError

from apps.catalog.image_validation import validate_catalog_image


class CatalogImageValidationTests(SimpleTestCase):
    def test_accepts_supported_signatures(self):
        images = (
            ("photo.jpg", "image/jpeg", b"\xff\xd8\xff" + b"jpeg"),
            ("photo.png", "image/png", b"\x89PNG\r\n\x1a\n" + b"png"),
            ("photo.webp", "image/webp", b"RIFF" + b"\x00\x00\x00\x00" + b"WEBP" + b"webp"),
        )

        for name, content_type, content in images:
            with self.subTest(content_type=content_type):
                uploaded = SimpleUploadedFile(name, content, content_type=content_type)
                validated = validate_catalog_image(uploaded)
                self.assertEqual(validated.content_type, content_type)
                self.assertEqual(validated.bytes, content)

    def test_rejects_mime_signature_mismatch(self):
        uploaded = SimpleUploadedFile(
            "photo.png",
            b"\xff\xd8\xffjpeg",
            content_type="image/png",
        )

        with self.assertRaises(ValidationError) as error:
            validate_catalog_image(uploaded)

        self.assertIn("image", error.exception.detail)

    def test_accepts_exactly_5_mb(self):
        content = b"\x89PNG\r\n\x1a\n" + (b"\0" * (5 * 1024 * 1024 - 8))
        uploaded = SimpleUploadedFile("photo.png", content, content_type="image/png")

        validated = validate_catalog_image(uploaded)

        self.assertEqual(len(validated.bytes), 5 * 1024 * 1024)

    def test_rejects_over_5_mb(self):
        content = b"\x89PNG\r\n\x1a\n" + (b"\0" * (5 * 1024 * 1024 - 7))
        uploaded = SimpleUploadedFile("photo.png", content, content_type="image/png")

        with self.assertRaises(ValidationError) as error:
            validate_catalog_image(uploaded)

        self.assertIn("image", error.exception.detail)

    def test_rejects_declared_oversize_before_reading(self):
        class OversizeUpload:
            size = 5 * 1024 * 1024 + 1
            name = "photo.png"
            content_type = "image/png"

            def read(self, size=-1):
                raise AssertionError("Oversize content must be rejected before read")

        with self.assertRaises(ValidationError) as error:
            validate_catalog_image(OversizeUpload())

        self.assertIn("image", error.exception.detail)
