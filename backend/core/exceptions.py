import logging

from django.http import Http404
from rest_framework.exceptions import (
    APIException,
    AuthenticationFailed,
    MethodNotAllowed,
    NotAcceptable,
    NotAuthenticated,
    NotFound,
    ParseError,
    PermissionDenied,
    Throttled,
    UnsupportedMediaType,
    ValidationError,
)
from rest_framework.response import Response
from rest_framework.views import exception_handler


logger = logging.getLogger(__name__)
audit_logger = logging.getLogger("core.audit")


class InvalidStatusTransition(APIException):
    status_code = 409
    default_code = "invalid_status_transition"
    default_detail = "The purchase order status transition is not allowed."

    def __init__(self, *, current_status, requested_action):
        super().__init__()
        self.detail = {
            "current_status": current_status,
            "requested_action": requested_action,
        }


class InsufficientStock(APIException):
    status_code = 409
    default_code = "insufficient_stock"
    default_detail = "The requested quantity exceeds stock on hand."


class OverReceipt(APIException):
    status_code = 409
    default_code = "over_receipt"
    default_detail = "The receipt quantity exceeds the outstanding PO quantity."


class DuplicateSerial(APIException):
    status_code = 409
    default_code = "duplicate_serial"
    default_detail = "The serial number is already in use."


class IdempotencyConflict(APIException):
    status_code = 409
    default_code = "idempotency_conflict"
    default_detail = (
        "The request key was already used with a different stock operation or payload."
    )


def _details(detail):
    if isinstance(detail, dict):
        return detail
    if isinstance(detail, (list, tuple)):
        return {"detail": [str(item) for item in detail]}
    return {"detail": str(detail)}


def custom_exception_handler(exc, context):
    request = context.get("request") if isinstance(context, dict) else None

    if isinstance(exc, PermissionDenied):
        user = getattr(request, "user", None) if request is not None else None
        user_id = getattr(user, "id", None)
        role = getattr(user, "role", None)
        method = getattr(request, "method", "-") if request is not None else "-"
        path = getattr(request, "path", "-") if request is not None else "-"
        audit_logger.warning(
            "permission_denied event=permission_denied user_id=%s role=%s method=%s path=%s",
            user_id or "-",
            role or "-",
            method,
            path,
        )
    elif isinstance(
        exc,
        (
            InsufficientStock,
            OverReceipt,
            InvalidStatusTransition,
            DuplicateSerial,
            IdempotencyConflict,
        ),
    ):
        detail = getattr(exc, "detail", {})
        audit_logger.warning(
            "stock_error event=stock_error code=%s detail=%s",
            getattr(exc, "default_code", exc.__class__.__name__.lower()),
            str(detail),
        )
    elif isinstance(exc, ValidationError):
        view = context.get("view") if isinstance(context, dict) else None
        view_name = view.__class__.__name__ if view is not None else "-"
        if "stock" in view_name.lower():
            audit_logger.warning(
                "stock_error event=stock_error code=validation_error view=%s",
                view_name,
            )

    if getattr(request, "path", "").endswith("/auth/login/") and isinstance(exc, Throttled):
        audit_logger.warning(
            "login_throttled event=login_throttled method=%s path=%s",
            getattr(request, "method", "-"),
            getattr(request, "path", "-"),
        )

    drf_response = exception_handler(exc, context)
    headers = dict(drf_response.headers) if drf_response is not None else {}

    if isinstance(exc, InvalidStatusTransition):
        code = "invalid_status_transition"
        status_code = 409
        message = "The purchase order status transition is not allowed."
    elif isinstance(
        exc,
        (InsufficientStock, OverReceipt, DuplicateSerial, IdempotencyConflict),
    ):
        code = exc.default_code
        status_code = 409
        message = str(exc.default_detail)
    elif isinstance(exc, (ValidationError, ParseError)):
        code = "validation_error"
        status_code = 400
        message = "Validation error."
    elif isinstance(exc, (AuthenticationFailed, NotAuthenticated)):
        code = "not_authenticated"
        status_code = 401
        message = "Authentication credentials were not provided or are invalid."
    elif isinstance(exc, PermissionDenied):
        code = "permission_denied"
        status_code = 403
        message = "You do not have permission to perform this action."
    elif isinstance(exc, (NotFound, Http404)):
        code = "not_found"
        status_code = 404
        message = "The requested resource was not found."
    elif isinstance(exc, MethodNotAllowed):
        code = "method_not_allowed"
        status_code = 405
        message = "Method not allowed."
    elif isinstance(exc, NotAcceptable):
        code = "not_acceptable"
        status_code = 406
        message = "Could not satisfy the request Accept header."
    elif isinstance(exc, UnsupportedMediaType):
        code = "unsupported_media_type"
        status_code = 415
        message = "Unsupported media type in request."
    elif isinstance(exc, Throttled):
        code = "throttled"
        status_code = 429
        message = "Request limit exceeded."
    elif drf_response is not None:
        status_code = drf_response.status_code
        if status_code == 400:
            code = "validation_error"
            message = "Validation error."
        elif status_code == 401:
            code = "not_authenticated"
            message = "Authentication credentials were not provided or are invalid."
        elif status_code == 403:
            code = "permission_denied"
            message = "You do not have permission to perform this action."
        elif status_code == 404:
            code = "not_found"
            message = "The requested resource was not found."
        elif status_code == 405:
            code = "method_not_allowed"
            message = "Method not allowed."
        elif status_code == 406:
            code = "not_acceptable"
            message = "Could not satisfy the request Accept header."
        elif status_code == 415:
            code = "unsupported_media_type"
            message = "Unsupported media type in request."
        elif status_code == 429:
            code = "throttled"
            message = "Request limit exceeded."
        else:
            code = "unexpected_error"
            message = "An unexpected error occurred."
            logger.exception("Unhandled API exception", exc_info=exc)
    else:
        code = "unexpected_error"
        status_code = 500
        message = "An unexpected error occurred."
        logger.exception("Unhandled API exception", exc_info=exc)

    response_detail = getattr(exc, "detail", {})
    return Response(
        {
            "code": code,
            "message": message,
            "details": _details(response_detail),
        },
        status=status_code,
        headers=headers or None,
    )
