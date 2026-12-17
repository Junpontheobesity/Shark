from django.urls import path

from .views import (
    ProductHistoryView,
    ProductSerialListView,
    StockAdjustmentView,
    StockDocumentDetailView,
    StockDocumentListView,
    StockIssueView,
    StockReceiptView,
    StockTransactionListView,
)


urlpatterns = [
    path("stock/receipts/", StockReceiptView.as_view(), name="stock-receipts"),
    path("stock/issues/", StockIssueView.as_view(), name="stock-issues"),
    path(
        "stock/adjustments/",
        StockAdjustmentView.as_view(),
        name="stock-adjustments",
    ),
    path(
        "stock/documents/",
        StockDocumentListView.as_view(),
        name="stock-document-list",
    ),
    path(
        "stock/documents/<int:pk>/",
        StockDocumentDetailView.as_view(),
        name="stock-document-detail",
    ),
    path(
        "stock/transactions/",
        StockTransactionListView.as_view(),
        name="stock-transaction-list",
    ),
    path(
        "products/<int:product_id>/history/",
        ProductHistoryView.as_view(),
        name="product-history",
    ),
    path(
        "products/<int:product_id>/serials/",
        ProductSerialListView.as_view(),
        name="product-serial-list",
    ),
]
