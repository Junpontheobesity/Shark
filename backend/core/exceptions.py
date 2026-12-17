import logging

from django.http import Http404
from rest_framework.exceptions import (
    AuthenticationFailed,
    NotAuthenticated,
    NotFound,
    PermissionDenied,
    Throttled,
    ValidationError,
)
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import exception_handler


logger = logging.getLogger(__name__)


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


def _details(detail):
    if isinstance(detail, dict):
        return detail
    if isinstance(detail, (list, tuple)):
        return {"detail": [str(item) for item in detail]}
    return {"detail": str(detail)}


def custom_exception_handler(exc, context):
    if isinstance(exc, InvalidStatusTransition):
        code = "invalid_status_transition"
        status_code = 409
        message = "The purchase order status transition is not allowed."
    elif isinstance(exc, (InsufficientStock, OverReceipt)):
        code = exc.default_code
        status_code = 409
        message = str(exc.default_detail)
    elif isinstance(exc, (ValidationError,)):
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
    elif isinstance(exc, Throttled):
        code = "throttled"
        status_code = 429
        message = "Request limit exceeded."
    else:
        response = exception_handler(exc, context)
        if response is not None:
            status_code = response.status_code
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

        return Response(
            {
                "code": code,
                "message": message,
                "details": _details(getattr(exc, "detail", {})),
            },
            status=status_code,
        )

    response_detail = getattr(exc, "detail", {})
    return Response(
        {
            "code": code,
            "message": message,
            "details": _details(response_detail),
        },
        status=status_code,
    )
