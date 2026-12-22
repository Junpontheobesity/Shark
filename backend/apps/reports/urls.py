from django.urls import path

from .views import (
    DashboardLowStockView,
    DashboardMovementView,
    DashboardOpenPurchaseOrdersView,
    DashboardRecentActivityView,
    DashboardSummaryView,
    DashboardValueByCategoryView,
    ReportLowStockExportView,
    ReportLowStockView,
    ReportStockOnHandExportView,
    ReportStockOnHandView,
)


urlpatterns = [
    path(
        "dashboard/summary/",
        DashboardSummaryView.as_view(),
        name="dashboard-summary",
    ),
    path(
        "dashboard/movement/",
        DashboardMovementView.as_view(),
        name="dashboard-movement",
    ),
    path(
        "dashboard/value-by-category/",
        DashboardValueByCategoryView.as_view(),
        name="dashboard-value-by-category",
    ),
    path(
        "dashboard/low-stock/",
        DashboardLowStockView.as_view(),
        name="dashboard-low-stock",
    ),
    path(
        "dashboard/open-purchase-orders/",
        DashboardOpenPurchaseOrdersView.as_view(),
        name="dashboard-open-purchase-orders",
    ),
    path(
        "dashboard/recent-activity/",
        DashboardRecentActivityView.as_view(),
        name="dashboard-recent-activity",
    ),
    path(
        "reports/stock-on-hand/",
        ReportStockOnHandView.as_view(),
        name="report-stock-on-hand",
    ),
    path(
        "reports/stock-on-hand/export/",
        ReportStockOnHandExportView.as_view(),
        name="report-stock-on-hand-export",
    ),
    path(
        "reports/low-stock/",
        ReportLowStockView.as_view(),
        name="report-low-stock",
    ),
    path(
        "reports/low-stock/export/",
        ReportLowStockExportView.as_view(),
        name="report-low-stock-export",
    ),
]
