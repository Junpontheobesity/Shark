import logging

from django.db import connection
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsActiveUser


logger = logging.getLogger(__name__)


class HealthSerializer(serializers.Serializer):
    status = serializers.CharField(read_only=True)
    database = serializers.CharField(read_only=True)


class HealthView(APIView):
    permission_classes = (IsActiveUser,)
    serializer_class = HealthSerializer

    def get(self, request):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1 FROM DUAL")
        except Exception:
            logger.exception("Database health check failed")
            raise
        return Response(
            {
                "status": "ok",
                "database": "ok",
            },
            status=200,
        )
