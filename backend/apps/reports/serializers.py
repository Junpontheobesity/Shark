from rest_framework import serializers


class DashboardSummaryPeriodSerializer(serializers.Serializer):
    period = serializers.ChoiceField(
        choices=(("7", "7"), ("30", "30"), ("90", "90")),
        default="30",
        required=False,
    )


class DashboardMovementPeriodSerializer(serializers.Serializer):
    period = serializers.ChoiceField(
        choices=(("7", "7"), ("30", "30"), ("90", "90")),
        default="30",
        required=False,
    )


class ReportCategorySerializer(serializers.Serializer):
    category = serializers.IntegerField(min_value=1, required=False)
