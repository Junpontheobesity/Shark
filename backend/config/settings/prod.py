import os

from django.core.exceptions import ImproperlyConfigured

from .base import *


DEBUG = False

secret_key = os.environ.get("DJANGO_SECRET_KEY", "").strip()
if not secret_key:
    raise ImproperlyConfigured("DJANGO_SECRET_KEY must be set in production.")
SECRET_KEY = secret_key

allowed_hosts = [
    host.strip()
    for host in os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",")
    if host.strip()
]
if not allowed_hosts:
    raise ImproperlyConfigured("DJANGO_ALLOWED_HOSTS must be set in production.")
if "*" in allowed_hosts:
    raise ImproperlyConfigured("DJANGO_ALLOWED_HOSTS cannot contain a wildcard in production.")
ALLOWED_HOSTS = allowed_hosts

cors_origins = [
    origin.strip()
    for origin in os.environ.get("CORS_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]
if not cors_origins:
    raise ImproperlyConfigured("CORS_ALLOWED_ORIGINS must be set in production.")
if any(origin == "*" or origin.endswith("/*") for origin in cors_origins):
    raise ImproperlyConfigured("CORS_ALLOWED_ORIGINS cannot contain wildcards.")
CORS_ALLOWED_ORIGINS = cors_origins
CORS_ALLOW_ALL_ORIGINS = False

SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"
SECURE_REFERRER_POLICY = "same-origin"
