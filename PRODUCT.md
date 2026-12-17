# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React, TypeScript, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS, shadcn/ui, Django REST Framework, JWT authentication, and a local Oracle Database.

Docker is out of scope.

## Users

- Primary: Storekeepers at a single electronics and gadgets warehouse or store. They use SHARK throughout each workday to receive deliveries, record stock movements, enter serial numbers when required, and verify on-hand quantities.
- Secondary: Admins or owners. They decide what to reorder, create purchase orders, make stock adjustments, and read the dashboard and low-stock alerts.

## Product Purpose

SHARK keeps inventory quantities synchronized with physical stock by recording traceable stock documents. It lets warehouse staff record supplier deliveries and stock leaving without relying on paper, and lets the owner trust on-hand quantities for reorder decisions.

Success means every quantity can be traced to a purchase-order receipt, stock-out, or adjustment, and staff can work accurately without recounting or guessing.

## Positioning

SHARK is a ledger-first inventory system for a single electronics and gadgets store or warehouse. It provides ERP-grade traceability with serial tracking only for products that require it, while remaining simple enough to use during a busy shift.

SHARK is not positioned as a sales or POS tool. Sales recording is undecided and is not part of v1.

## Operating Context

- Supplier deliveries arrive against open purchase orders, and storekeepers record exactly what arrived while the delivery is still at the counter.
- Stock leaving the store is recorded so on-hand quantities remain accurate.
- Receiving is blocked when it would exceed the ordered purchase-order quantity.
- Serial-tracked products require serial numbers during the applicable stock workflow.
- Storekeepers use catalog data but cannot create or edit purchase orders, adjustments, or catalog records.
- Admins correct mistakes through stock adjustments only. Posted stock documents and ledger transactions are not edited or reversed.
- The stock ledger is the only audit trail in v1.
- The dashboard is the same for both roles and includes no revenue or profit charts.

## Capabilities and Constraints

- Supported roles: admin/owner and storekeeper.
- Supported operations: JWT authentication, categories, products, suppliers, purchase orders, receiving, stock-in, stock-out, stock adjustments, serial-number tracking, low-stock alerts, reports, and dashboard analytics.
- The system manages one store or warehouse location only.
- Products carry cost and selling prices.
- Product variants are out of scope; each model or configuration is a separate product.
- Storekeepers may read categories, products, and suppliers.
- Purchase orders and stock adjustments are admin-only.
- Wrong stock entries are corrected with an adjustment only.
- Every stock change writes a ledger row in the same transaction as the stock change.
- No sales recording, change history for products or users, or multiple warehouses in v1.

## Brand Commitments

- Product name: `SHARK`, always uppercase.
- Use plain, direct language with short labels and no jokes.
- Use the terms `purchase order` and `PO`, `stock-in`, `stock-out`, `adjustment`, `storekeeper`, `admin`, `on-hand`, and `serial-tracked product`.
- Never describe a stock correction as `reversal`, `undo`, or an edit of a posted document.
- The UI must not imply that product or user change history exists.
- The UI must explain blocked receiving and what action is allowed next.

## Evidence on Hand

- Approved SHARK design and functional documentation in `docs/`.
- Repository implementation evidence for React, Django REST Framework, Oracle, role permissions, purchase orders, stock workflows, and serial tracking.
- No external testimonials, benchmarks, customers, press, logos, or other marketing assets.

## Product Principles

- Trace every quantity change to a document.
- Keep stock operations direct enough for mid-shift use.
- Protect the ledger: never edit or reverse posted stock records.
- Keep role permissions explicit and enforce them on the backend.
- Keep v1 focused on one location and its inventory workflows.

## Accessibility & Inclusion

- Optimize for readable use on bright warehouse screens.
- Never communicate status, low stock, serial requirements, or blocked actions through color alone.
- Keep receiving, serial entry, and stock movement workflows keyboard-friendly.
- Error messages should state what happened and what the user can do next.
