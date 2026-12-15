# StockLink MVP Software Requirements Specification

STOCKLINK

MVP Software Requirements Specification  & Two-Developer Implementation Guide

Complete project guideline: requirements, APIs, database, phases,  team responsibilities, collaboration, testing and release

Version 1.0  |  November 2026  Technology baseline: Next.js + TypeScript + MongoDB Atlas  Team: Two developers

Document Control

| Item | Description |
| --- | --- |
| Document | StockLink MVP SRS and Two-Developer Implementation Guide |
| Version / date | 1.0 / November 2026 |
| Product | StockLink — inventory management and local shopping marketplace |
| Architecture | Next.js modular monolith with versioned API routes |
| Database | MongoDB Atlas; Mongoose recommended unless an existing Prisma implementation is retained |
| Audience | Developers, project supervisor, testers, and maintainers |
| Purpose | Single source of truth for MVP scope, implementation, integration, and acceptance |

How to Use This Guide

Agree on the scope, roles, shared data models, and API contracts before implementation.

Convert requirement IDs and phase tasks into GitHub issues.

Implement in phases; merge and test each phase before depending on it.

Treat the endpoint catalogue as a baseline. Finalize request/response schemas and permissions in API documentation.

Record changes to scope, data design, status transitions, and technical decisions.

Contents

1. Executive Summary and Product Vision

2. Scope, Goals and Assumptions

3. Actors, Roles and Permissions

4. Functional Requirements

5. Non-Functional Requirements

6. Architecture and Technology

7. MongoDB Data Model

8. API Standards and Endpoint Catalogue

9. Developer Responsibilities

10. Complete Phase-by-Phase Roadmap

11. GitHub Collaboration

12. Testing and QA

13. Security and Privacy

14. Deployment and Operations

15. Acceptance Criteria and Definition of Done

16. Risks and Decisions

17. MVP Release Checklist

Appendices

1. Executive Summary and Product Vision

StockLink is a web-based platform for small and medium-sized shops and local customers in Ethiopia. It connects internal shop operations—business setup, staff, products, inventory, sales and stock reporting—with a public marketplace where customers discover shops, ask about products, place orders, and follow pickup or delivery.

| MVP success definition  A verified business can configure one or more shop locations, publish products, manage stock, record sales, receive customer inquiries and orders, and fulfil orders through pickup or basic delivery. Each action is permission-controlled and important stock/order changes are traceable. |
| --- |

1.1 Product goals

Give owners and managers accurate stock visibility by physical shop location.

Let shopkeepers record sales and update stock through a controlled workflow.

Help customers discover local shops and products, compare published information, and ask for actual prices.

Support a basic order lifecycle with stock reservation, payment status, and pickup/delivery progress.

Provide traceability for stock adjustments, sales, order changes, member changes, and business verification.

1.2 Product principles

Build a complete, dependable core before advanced automation.

Use a modular monolith for the MVP; do not introduce microservices prematurely.

Separate catalogue products from location-specific inventory.

Enforce authorization on the server for every protected operation.

Preserve historical transactions and use stock movement records instead of silently overwriting balances.

Make public/private information boundaries explicit.

2. Scope, Goals and Assumptions

2.1 MVP in scope

Registration, login, logout, current-user session, and user profile management.

Business registration, business profile, basic verification/approval, membership, and business-scoped roles.

One or more physical shop locations per business, with structured address and GPS coordinates.

Product categories, product CRUD, publication/archive, product images, and business catalog.

Public shop and product discovery, search, filtering, pagination, and map markers.

Location-level inventory, stock receipts, authorized adjustments, stock movement history, reorder thresholds, and low/out-of-stock visibility.

In-person sales/POS with automatic stock deduction and basic reports.

Customer inquiries and business replies.

Customer orders, order history, order state management, stock reservation/release, and cancellation rules.

Basic payment methods and manual payment evidence review if enabled in the pilot.

Basic pickup and delivery assignment/status tracking if delivery is enabled.

In-app notifications, shop instructions, basic administration, audit logs, and operational reports.

Responsive web UI, validation, automated tests, deployment, backup, and documentation.

2.2 Deferred from initial MVP

Full accounting, payroll, tax filing, and enterprise ERP.

Direct Telebirr, CBE Birr, or other payment gateway integration.

Live GPS tracking and route optimization for delivery workers.

AI forecasting, recommendation engines, and advanced business intelligence.

Complex supplier procurement, purchase-order approval chains, and multi-warehouse transfers.

Native mobile applications; the MVP is a responsive web application.

Full SMS, WhatsApp, and push notification infrastructure; start with in-app notifications.

Multi-currency support; use Ethiopian Birr (ETB) initially.

2.3 Assumptions and constraints

Target market is Ethiopia. Support ETB, Ethiopian phone/address conventions, and localized date display.

Store timestamps consistently (UTC recommended) and format for the user's local timezone.

MongoDB Atlas is selected. Use Mongoose if the repository does not already have a deliberate Prisma data layer; do not mix Prisma and Mongoose for the same collections.

Confirm Atlas transaction support before building atomic sales and order-reservation workflows.

Use external object/image storage for images; store URLs and metadata in MongoDB rather than large binary files.

Map display may use Leaflet and OpenStreetMap tiles, subject to provider terms and usage limits.

Intermittent connectivity is expected; optimize payloads and responsive UI, but offline synchronization is not an MVP requirement.

3. Actors, Roles and Permissions

| Actor | Description | Typical permissions |
| --- | --- | --- |
| Platform Administrator | Operates the StockLink platform | Review/approve businesses; manage users and categories; suspend accounts; review platform issues and audit events. |
| Stock Owner | Owns a registered business | Manage business, locations, staff, products, inventory, pricing, reports, instructions, and settings. |
| Stock Manager | Runs assigned business/location operations | Manage assigned stock, sales, products, staff or reports according to granted permissions. |
| Shopkeeper / Seller | Serves customers at a shop | View assigned inventory; record sales; respond to inquiries; process assigned orders; report stock issues where allowed. |
| Customer | Discovers and buys goods | Browse; inquire; order; cancel eligible orders; submit payment evidence; track own orders. |
| Guest | Unauthenticated visitor | Browse public shops/products and map; authenticate before ordering or accessing private data. |
| Delivery Personnel | Handles delivery tasks | View assigned deliveries; update permitted statuses; add delivery notes/proof. |

3.1 Business-scoped authorization

A user may belong to several businesses and have different roles in each. Store membership in a BusinessMember collection. Do not use one global role field on User as the only source of business permissions.

Use named capabilities such as business.update, members.manage, locations.manage, products.manage, inventory.read, inventory.adjust, sales.create, orders.manage, and reports.read.

Resolve the authenticated user, active membership, business/location scope, and required capability on the server.

Never trust a businessId, userId, sellerId, or locationId sent by the client without checking access.

Protect the last active owner from accidental removal or demotion; require a safe ownership-transfer process.

3.2 Suggested statuses

| Entity | Statuses | Rule |
| --- | --- | --- |
| User | ACTIVE, SUSPENDED, PENDING_VERIFICATION | Suspended users cannot perform protected operations. |
| Business | PENDING, APPROVED, REJECTED, SUSPENDED, INACTIVE | Only approved, active, public businesses appear in public marketplace. |
| Membership | INVITED, ACTIVE, SUSPENDED, REMOVED | Only active membership grants business permissions. |
| ShopLocation | ACTIVE, INACTIVE, TEMPORARILY_CLOSED | Inactive locations cannot accept new orders. |
| Product | DRAFT, PUBLISHED, ARCHIVED | Only published products from approved businesses are public. |

4. Functional Requirements

Requirement IDs are intended for GitHub issues and test cases. MUST means required for the MVP. Conditional requirements apply when the pilot enables the corresponding workflow.

FR-01 Authentication and user profiles

FR-01.1 Users MUST be able to register using the agreed identifier (email and/or phone) and authentication method.

FR-01.2 Passwords MUST be securely hashed; plaintext passwords must never be stored or logged.

FR-01.3 The system MUST support login, logout, session expiry, and current-user retrieval.

FR-01.4 Users MUST be able to view and update permitted profile fields.

FR-01.5 Duplicate identifiers MUST be rejected safely; suspended users MUST be blocked from protected operations.

FR-02 Business registration and members

FR-02.1 An authenticated user MUST be able to create a business and become its initial owner.

FR-02.2 Business data SHOULD include name, business type, description, public contacts, address, visibility, and verification status.

FR-02.3 Owners MUST be able to view/update business details and manage memberships.

FR-02.4 Owners or authorized managers MUST be able to invite/add members, assign roles, change membership status, and remove members.

FR-02.5 Every business endpoint MUST enforce active membership and required permission.

FR-03 Shop locations and maps

FR-03.1 A business MUST be able to create, list, view, update, and deactivate physical locations.

FR-03.2 A location SHOULD store display name, structured address, optional public phone, opening details, and GeoJSON Point coordinates.

FR-03.3 GeoJSON coordinates MUST use [longitude, latitude] and valid ranges.

FR-03.4 Public map results MUST exclude locations without valid coordinates and businesses/locations not approved, active, and public.

FR-03.5 Private owner and employee contact details MUST NOT be exposed publicly.

FR-04 Products, categories and images

FR-04.1 Authorized users MUST create, list, view, update, publish, unpublish, and archive business products.

FR-04.2 Product data SHOULD include name, description, category, unit, images, optional brand/SKU, and status.

FR-04.3 Product images MUST be stored in external object storage with file type/size validation.

FR-04.4 Products MUST belong to a business and reference valid categories.

FR-04.5 Public results MUST include only published products from approved, active businesses.

FR-04.6 Categories MUST be seeded or managed by authorized administrators.

FR-05 Marketplace discovery

FR-05.1 Guests/customers MUST browse public shops and products.

FR-05.2 Search MUST support text query and relevant filters such as category, region, city, price range, and result type.

FR-05.3 Results MUST be paginated, sortable, and return consistent metadata.

FR-05.4 Map API MUST return a bounded and limited set of public markers.

FR-05.5 Published price/availability must be described as indicative where a shop confirms the actual selling price at purchase.

FR-05.6 A shop must not be shown as carrying a product merely because it shares the product category; a product-location association or inventory record must support availability.

FR-06 Inventory and stock control

FR-06.1 Authorized users MUST add products to a location's inventory.

FR-06.2 Inventory MUST track product, location, onHand, reserved, reorderLevel, and status (or an equivalent documented model).

FR-06.3 Authorized users MUST record stock receipts and adjustments with a reason.

FR-06.4 Every stock change MUST create an immutable StockMovement with actor, product, location, quantity delta, reason, source reference, and timestamp.

FR-06.5 The system MUST prevent negative available stock and unauthorized adjustments.

FR-06.6 Low-stock and out-of-stock items MUST be identifiable from configured thresholds.

FR-06.7 Inventory MUST be location-specific; business totals must be calculated from location records.

FR-06.8 Damaged, expired, lost, or correction adjustments SHOULD require a reason and appropriate permission.

FR-07 Sales / point of sale

FR-07.1 Assigned sellers or authorized users MUST record in-person sales at a location.

FR-07.2 Sales MUST capture items, quantity, actual unit selling price, totals, seller, location, payment method if captured, and timestamp.

FR-07.3 Sale creation and stock deduction MUST be atomic using a MongoDB transaction or equivalent safe design.

FR-07.4 Insufficient available stock MUST prevent a sale unless a deliberate backorder rule is approved.

FR-07.5 Sale void/correction MUST be permission-controlled, reasoned, and recorded as a compensating movement; never erase history.

FR-07.6 Owners/managers MUST view basic sales lists and date/location summaries.

FR-08 Customer inquiries

FR-08.1 Authenticated customers MUST submit inquiries about a published product or shop.

FR-08.2 Businesses MUST view and reply only to their inquiries.

FR-08.3 Inquiry records MUST retain customer, business, product/location context, messages, status, and timestamps.

FR-08.4 Customers MUST view only their own inquiries and replies.

FR-08.5 A simple inquiry/reply workflow is sufficient; real-time chat is deferred.

FR-09 Customer orders and stock reservations

FR-09.1 Authenticated customers MUST place orders. Initial MVP recommendation: one business and one location per order.

FR-09.2 Orders MUST capture customer, business/location, item and price snapshots, quantities, totals, fees, fulfilment method, and timestamps.

FR-09.3 The system MUST validate publication, location status, price rules, and availability.

FR-09.4 Confirmed orders MUST reserve stock to prevent overselling.

FR-09.5 Cancellation, rejection, or expiry MUST release reserved quantities exactly once.

FR-09.6 Order status history MUST identify actor and timestamp.

FR-09.7 Customers see only their orders; business users see only authorized business/location orders.

FR-09.8 Orders MUST support pickup and, if enabled, delivery.

FR-10 Payment and evidence (conditional)

FR-10.1 Payment status MUST be separate from order status.

FR-10.2 If manual payment is enabled, customers MUST submit a payment reference or evidence image.

FR-10.3 Authorized business users MUST accept/reject evidence with a reason.

FR-10.4 Uploading evidence MUST NOT automatically mark an order paid.

FR-10.5 Cash-on-delivery or pay-at-shop may be supported without a gateway.

FR-10.6 Payment evidence MUST be private and access-controlled.

FR-11 Delivery and fulfilment (conditional)

FR-11.1 An order MUST identify pickup or delivery fulfilment.

FR-11.2 Authorized business/admin users MUST create or assign a delivery task.

FR-11.3 Delivery workers MUST view their own assignments and update permitted statuses.

FR-11.4 Customers MUST track their own order fulfilment status.

FR-11.5 Delivery status updates MUST be timestamped and actor-attributed.

FR-11.6 A simple fee may use base fee + distance rate; the customer must confirm it before order finalization.

FR-12 Notifications and shop instructions

FR-12.1 In-app notifications MUST be generated for orders, inquiries, low/out-of-stock, payment review, and delivery updates.

FR-12.2 Users MUST list their notifications and mark them read.

FR-12.3 Owners/managers MUST create location-specific instructions for staff.

FR-12.4 Instructions MUST include creator, target, text, status, optional expiry, and timestamps.

FR-12.5 Notifications and instructions MUST respect role and location access.

FR-13 Platform administration

FR-13.1 Admins MUST review businesses awaiting verification.

FR-13.2 Admins MUST approve, reject, or suspend businesses with a reason.

FR-13.3 Admins MUST list users and suspend/reactivate accounts.

FR-13.4 Admins MUST manage product categories.

FR-13.5 Admin actions MUST be recorded in audit logs.

FR-14 Audit and reports

FR-14.1 Important actions MUST be auditable: membership changes, product publication, stock changes, sale voids, order transitions, payment decisions, and verification.

FR-14.2 Audit records SHOULD include actor, action, entity, timestamp, and safe before/after metadata.

FR-14.3 Owners/managers MUST access basic stock, low-stock, sales, and order reports.

FR-14.4 Reports MUST respect business/location permissions and support date filters.

5. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| Security | Secure password hashing, protected sessions/cookies, server-side authorization, validation, rate limiting on sensitive routes, and secret management. |
| Privacy | Only publish explicitly public business data; protect personal contacts, customer order data, and payment evidence. |
| Integrity | Use transactions for sale/stock and reservation/release; prevent negative available stock and duplicate side effects. |
| Performance | Paginate lists, index common filters, cap map results, avoid unbounded queries, monitor slow operations. |
| Reliability | Configure managed database backups where available and document/test restore procedures. |
| Usability | Responsive mobile/desktop UI, clear validation, loading/empty/error states, and simple shop staff workflows. |
| Localization | ETB, Ethiopian address/phone conventions, consistent timezone handling, localized display. |
| Maintainability | Feature modules, shared response/error utilities, TypeScript, Zod, tests, code review, and API docs. |
| Accessibility | Readable contrast, form labels, keyboard navigation, and understandable errors. |
| Observability | Structured logs and error monitoring without secrets, passwords, tokens, or unnecessary personal data. |

5.1 Initial performance targets

Typical read APIs should aim for under 500 ms at normal pilot load, excluding external tile/image latency.

List endpoints should default to 20 records and enforce a documented maximum such as 100.

Map queries must be bounded to a viewport/filter and capped server-side.

Sensitive create operations should be safe under retries, using idempotency where duplicate creation is harmful.

6. Architecture and Technology

6.1 Architecture

Responsive Web UI     -> Next.js App Router pages/components     -> Route Handlers (/api/v1)     -> Authentication + Zod validation + authorization     -> Feature services (business rules)     -> Repositories / Mongoose models     -> MongoDB Atlas    External integrations: image storage, map tiles, optional email/SMS

Use a modular monolith: one deployable application with clear feature boundaries. Route handlers should be thin. Put business rules in services and database access in repositories or focused data-access modules.

6.2 Technology baseline

| Concern | Recommendation | Implementation note |
| --- | --- | --- |
| Web/backend | Next.js App Router + TypeScript | Use Route Handlers for API endpoints. |
| Database | MongoDB Atlas | Primary persistent store. |
| ODM | Mongoose | Use if there is no established Prisma layer; do not mix ODMs for same collections. |
| Validation | Zod | Validate params, query, body, and environment. |
| Authentication | Auth.js or established secure session solution | Choose one approach and document session contract. |
| Password hashing | Argon2id or bcrypt | Use a maintained library and secure settings. |
| Image storage | Cloudinary or S3-compatible storage | MongoDB stores metadata/URLs, not large files. |
| Maps | Leaflet + OpenStreetMap | Follow tile provider usage policies. |
| Testing | Vitest/Jest, API integration, Playwright | Select according to existing project. |
| API docs | OpenAPI/Swagger or versioned Markdown + Postman | Keep examples current. |
| Hosting | Next.js-capable host + Atlas | Separate staging and production configuration. |

6.3 Request processing sequence

Request   -> authenticate session   -> validate params/query/body   -> resolve business membership and location scope   -> check permission   -> call feature service   -> repository reads/writes database   -> map document to safe response DTO   -> return consistent API response

6.4 Engineering rules

Never trust client-supplied IDs without verifying authorization and resource ownership.

Do not return raw Mongoose documents; map to explicit DTOs and omit private/internal fields.

Keep business rules out of UI components and duplicated route handlers.

Use soft deletion/archive for records referenced by sales, orders, or audit logs.

Use optimistic concurrency or atomic conditional updates for stock-sensitive operations.

Document indexes against real query patterns; indexes improve reads but add write cost.

7. MongoDB Data Model and Design

This is the logical collection plan. Both developers must review exact fields, references, embedded snapshots, indexes, and ownership before coding. Use ObjectId references for independently managed entities; embed bounded historical snapshots where values must not change when catalogue data changes.

| Collection | Main fields / purpose | Indexes / relationships |
| --- | --- | --- |
| users | name, email/phone, passwordHash or auth provider, profile, status, timestamps | Unique normalized email/phone where applicable; never expose passwordHash. |
| businesses | name, type, description, public contacts, address, verificationStatus, visibility | Status, visibility, normalized name, region/city. |
| businessmembers | businessId, userId, role, permissions, status, invitedBy | Unique businessId+userId; userId+status. |
| shoplocations | businessId, name, address, publicPhone, GeoJSON Point, status, opening details | 2dsphere geo; businessId+status; region/city. |
| categories | name, slug, parentId optional, status, sortOrder | Unique slug; status/sortOrder. |
| products | businessId, categoryId, name, description, unit, images, SKU, status | businessId+status; categoryId+status; normalized search fields. |
| inventory | businessId, locationId, productId, onHand, reserved, reorderLevel, status | Unique locationId+productId; business/location. |
| stockmovements | inventoryId, productId, locationId, type, quantityDelta, reason, source, actorId, createdAt | inventoryId+createdAt; locationId+createdAt. |
| sales | businessId, locationId, sellerId, item snapshots, totals, paymentMethod, status, createdAt | businessId+createdAt; locationId+createdAt. |
| orders | customerId, businessId, locationId, item snapshots, totals, fulfilment, orderStatus, paymentStatus, history | customerId+createdAt; businessId+status+createdAt. |
| inquiries | customerId, businessId, productId, locationId, messages/replies, status | businessId+status+createdAt; customerId+createdAt. |
| paymentrecords | orderId, method, amount, reference, private evidence URL, status, reviewer, reason | orderId; restricted access. |
| deliveries | orderId, assignedTo, pickup/delivery details, fee, status, history, proof | assignedTo+status; orderId. |
| notifications | recipientUserId, type, title, message, entity ref, readAt, createdAt | recipientUserId+readAt+createdAt. |
| stockinstructions | businessId, locationId, createdBy, target, text, status, expiresAt | locationId+status; businessId+status. |
| auditlogs | actorId, businessId, action, entity type/id, safe metadata, createdAt | businessId+createdAt; actorId+createdAt. |

7.1 Relationship overview

User 1 --- many BusinessMember many --- 1 Business  Business 1 --- many ShopLocation  Business 1 --- many Product; Category 1 --- many Product  ShopLocation 1 --- many Inventory many --- 1 Product  Inventory 1 --- many StockMovement  ShopLocation 1 --- many Sale  Customer(User) 1 --- many Order; Business 1 --- many Order  Order 1 --- payment record(s); Order 1 --- zero/one Delivery  User 1 --- many Notification; ShopLocation 1 --- many StockInstruction

7.2 Inventory and order integrity rules

Available quantity = onHand - reserved. Available quantity must never be negative.

Receiving stock increases onHand and creates a positive StockMovement.

An in-person sale decreases onHand and creates a negative movement in the same transaction.

Order confirmation reserves stock; fulfilment converts reserved quantity to sold quantity consistently.

Cancellation/rejection/expiry releases reserved quantity exactly once.

Store product name, unit, and price snapshots on sales and orders for historical accuracy.

Do not delete products or locations referenced by historical transactions; archive/deactivate them.

Use MongoDB transactions for multi-document stock-sensitive writes and test rollback/concurrency.

7.3 Indexing rules

Create a 2dsphere index on ShopLocation GeoJSON Point.

Create unique compound index on Inventory (locationId, productId).

Create unique compound index on BusinessMember (businessId, userId).

Index fields frequently filtered/sorted such as status, businessId, locationId, categoryId, createdAt.

Cap map results and query only the requested bounds; review query plans as data grows.

8. API Standards and Endpoint Catalogue

8.1 API conventions

Prefix routes with /api/v1; use plural resource names.

GET reads, POST creates/actions, PATCH partially updates, DELETE archives/deactivates when history must remain.

Validate path params, query strings, and request bodies with Zod.

Use consistent pagination: page, limit, and total/page metadata; document maximum page size.

Return ISO 8601 timestamps and safe DTOs; use consistent error codes.

Document auth requirement, permission, request schema, response schema, and expected errors for every route.

Keep existing Phase 1 response contract if already implemented; avoid breaking clients unnecessarily.

8.2 Response convention

Success:  {    "success": true,    "data": {},    "meta": {}  }    Error:  {    "success": false,    "error": {      "code": "VALIDATION_ERROR",      "message": "The request is invalid.",      "details": []    }  }

8.3 Developer 1 API responsibilities — platform, business and core stock

| Method | Endpoint | Function / access |
| --- | --- | --- |
| POST | /api/v1/auth/register | Register user; public, rate-limited. |
| POST | /api/v1/auth/login | Authenticate user; public, rate-limited. |
| POST | /api/v1/auth/logout | End current session. |
| GET | /api/v1/auth/me | Get current authenticated identity. |
| GET | /api/v1/users/me | Get own profile. |
| PATCH | /api/v1/users/me | Update permitted profile fields. |
| POST | /api/v1/businesses | Create business; creator becomes owner. |
| GET | /api/v1/businesses | List businesses current user belongs to. |
| GET | /api/v1/businesses/:id | Get business; active member. |
| PATCH | /api/v1/businesses/:id | Update business; owner/authorized manager. |
| GET | /api/v1/businesses/:id/members | List members; authorized member. |
| POST | /api/v1/businesses/:id/members | Invite/add member; members.manage. |
| PATCH | /api/v1/businesses/:id/members/:memberId | Change role/status; members.manage. |
| DELETE | /api/v1/businesses/:id/members/:memberId | Remove member; protect last owner. |
| POST | /api/v1/locations/:locationId/inventory | Add product to location inventory. |
| GET | /api/v1/locations/:locationId/inventory | List location stock. |
| GET | /api/v1/inventory/:inventoryId | Get inventory details. |
| POST | /api/v1/inventory/:inventoryId/adjustments | Authorized stock adjustment with reason. |
| GET | /api/v1/inventory/:inventoryId/movements | View movement history. |
| POST | /api/v1/locations/:locationId/stock-receipts | Record received stock. |
| GET | /api/v1/businesses/:id/inventory/low-stock | List low-stock products. |
| GET | /api/v1/businesses/:id/inventory/out-of-stock | List out-of-stock products. |
| POST | /api/v1/locations/:locationId/sales | Record in-person sale; sales.create. |
| GET | /api/v1/locations/:locationId/sales | List location sales. |
| GET | /api/v1/sales/:saleId | Get sale detail; authorized. |
| POST | /api/v1/sales/:saleId/void | Void sale with reason and compensating movement. |
| GET | /api/v1/businesses/:id/sales/reports | Basic sales reports. |
| POST | /api/v1/locations/:locationId/instructions | Create staff instruction. |
| GET | /api/v1/locations/:locationId/instructions | List staff instructions. |
| PATCH | /api/v1/instructions/:instructionId | Update/complete instruction. |
| GET | /api/v1/notifications | List current user's notifications. |
| PATCH | /api/v1/notifications/:id/read | Mark own notification as read. |
| GET | /api/v1/admin/businesses/pending | Admin list pending businesses. |
| PATCH | /api/v1/admin/businesses/:id/verification | Admin approve/reject/suspend with reason. |
| GET | /api/v1/admin/users | Admin list users. |
| PATCH | /api/v1/admin/users/:id/status | Admin suspend/reactivate account. |
| GET | /api/v1/admin/categories | Admin list categories. |
| POST | /api/v1/admin/categories | Admin create category. |
| PATCH | /api/v1/admin/categories/:id | Admin update category. |
| DELETE | /api/v1/admin/categories/:id | Admin deactivate category. |

8.4 Developer 2 API responsibilities — locations, products and customer marketplace

| Method | Endpoint | Function / access |
| --- | --- | --- |
| POST | /api/v1/businesses/:id/locations | Create shop location; location.manage. |
| GET | /api/v1/businesses/:id/locations | List business locations. |
| GET | /api/v1/locations/:locationId | Get location; public-safe or authorized private view. |
| PATCH | /api/v1/locations/:locationId | Update location; location.manage. |
| DELETE | /api/v1/locations/:locationId | Deactivate location. |
| POST | /api/v1/businesses/:id/products | Create product; products.manage. |
| GET | /api/v1/businesses/:id/products | List business products. |
| GET | /api/v1/products/:id | Get public published or authorized internal product. |
| PATCH | /api/v1/products/:id | Update product. |
| DELETE | /api/v1/products/:id | Archive product. |
| GET | /api/v1/businesses/:id/catalog | Get business public catalog. |
| GET | /api/v1/marketplace/shops | Public shop discovery. |
| GET | /api/v1/marketplace/search | Unified public shop/product search. |
| GET | /api/v1/marketplace/map | Public shop map markers. |
| POST | /api/v1/marketplace/products/:productId/inquiries | Customer creates product inquiry. |
| GET | /api/v1/businesses/:id/inquiries | Business lists own inquiries. |
| GET | /api/v1/inquiries/:inquiryId | Customer/business authorized detail. |
| POST | /api/v1/inquiries/:inquiryId/replies | Business replies. |
| PATCH | /api/v1/inquiries/:inquiryId/status | Update inquiry status. |
| POST | /api/v1/orders | Customer places order. |
| GET | /api/v1/orders/my-orders | Customer lists own orders. |
| GET | /api/v1/businesses/:id/orders | Business lists authorized orders. |
| GET | /api/v1/orders/:orderId | Authorized order detail. |
| PATCH | /api/v1/orders/:orderId/status | Business changes status using transition rules. |
| POST | /api/v1/orders/:orderId/cancel | Cancel eligible order and release reservation. |
| POST | /api/v1/orders/:orderId/payment-evidence | Submit private payment evidence if enabled. |
| GET | /api/v1/orders/:orderId/payment-evidence | Authorized view of evidence. |
| PATCH | /api/v1/orders/:orderId/payment-status | Authorized payment review. |
| POST | /api/v1/orders/:orderId/delivery | Create delivery task if enabled. |
| GET | /api/v1/delivery/my-assignments | Delivery worker lists own assignments. |
| GET | /api/v1/delivery/:deliveryId | Authorized delivery detail. |
| PATCH | /api/v1/delivery/:deliveryId/status | Assigned worker updates status. |
| GET | /api/v1/orders/:orderId/delivery | Customer/business tracks delivery. |

8.5 Phase 1 APIs already implemented — preserve and migrate

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/v1/health | Health check. |
| GET | /api/v1/config/public | Safe public client configuration. |
| GET | /api/v1/categories | Public categories. |
| GET | /api/v1/products | Public product listing. |
| GET | /api/v1/products/:id | Public product detail. |
| GET | /api/v1/marketplace/shops | Public shop discovery. |
| GET | /api/v1/marketplace/search | Public marketplace search. |
| GET | /api/v1/marketplace/map | Public map marker data. |

8.6 API design cautions

Agree request/response DTOs and permissions before implementation; endpoint names alone are not a complete contract.

Use explicit status-transition rules for orders, payments, and deliveries.

Do not expose payment evidence using public URLs.

Use a single business/location per order for initial MVP to avoid multi-shop checkout complexity.

Consider idempotency keys for order/sale creation where retries could create duplicates.

Do not assume category matching means a specific shop has stock; query product-location inventory.

9. Two-Developer Responsibility and Coordination

9.1 Ownership matrix

| Module | Developer 1 lead | Developer 2 lead | Shared contract |
| --- | --- | --- | --- |
| Database setup | MongoDB/Mongoose config | Review/use | Connection, env, error and index conventions. |
| Auth and user | Implement | Integrate/test | Session/current-user contract. |
| Business and members | Implement | Consume | Business and membership schema; permissions. |
| Shop locations | Review | Implement | Address, GeoJSON and public visibility. |
| Products/catalogue | Category seed/admin support | Implement products and catalog | Product schema, publication and location association. |
| Marketplace | Provide business status/access data | Implement shops/search/map | Public visibility and response DTOs. |
| Inventory/movements | Implement | Consume availability | Inventory schema and stock invariants. |
| Sales/POS | Implement | Integrate customer/shop flow as needed | Sale schema and transaction behavior. |
| Inquiries | Support auth/notifications | Implement | Ownership and privacy rules. |
| Orders/reservation | Implement reservation/release service | Implement order APIs/workflow | Order DTO/status machine and transaction design. |
| Payment/delivery | Review security/roles | Implement integration if pilot includes | Payment privacy and delivery status contract. |
| Notifications/instructions | Implement core | Trigger/consume | Notification types and event contract. |
| Admin/audit | Implement core admin | Support marketplace moderation | Admin permission and audit format. |
| Testing/release | Core backend tests | Marketplace/order tests | Both approve release. |

9.2 Developer 1 deliverables

MongoDB Atlas connection helper, Mongoose setup, env validation, shared database conventions.

User, Business, BusinessMember, Inventory, StockMovement, Sale, Notification, StockInstruction, and AuditLog models/services (after schema agreement).

Authentication, user profile, business registration, membership, and permission utilities.

Stock receipts, adjustments, movement ledger, thresholds, low-stock queries, and inventory integrity.

Sales/POS API and atomic sale plus stock deduction.

Stock reservation/release service used by online orders.

Business reports, basic admin verification/user controls, and notification creation.

API docs, unit/integration tests, and environment setup documentation for owned modules.

9.3 Developer 2 deliverables

ShopLocation and Product models/services, validation, and APIs.

GPS/address validation and map marker queries.

Product image upload integration and safe image metadata.

Category association and business catalog.

MongoDB-backed shops, products, search, filtering, and map repositories replacing Phase 1 mock data.

Customer inquiry/reply APIs and access controls.

Customer order endpoints and order lifecycle orchestration, integrating Developer 1's reservation service.

Payment evidence and delivery APIs if enabled in the MVP pilot.

Marketplace/customer API docs, tests, and integration notes.

9.4 Shared responsibilities and handoffs

Both review shared schemas and API contracts before either developer depends on them.

Developer 1 provides auth/session shape, Business/BusinessMember models, permission helpers, stock reserve/release service, and notification service.

Developer 2 provides ShopLocation/Product schemas, public visibility fields, product-location availability contract, order DTO/status transitions, and inquiry/order event triggers.

Both share enums, ObjectId conventions, pagination, error codes, timestamps, fixtures, and seed data.

One developer owns each shared file; changes by the other require a coordinated PR.

10. Complete Phase-by-Phase Implementation Roadmap

Phases are sequential by dependency. Some work can run in parallel after contracts are agreed. A phase is complete only when changes are merged into develop, tests pass, docs are updated, and the integrated workflow is demonstrated.

Phase 0 — Requirements, repository and team setup

Goal: Establish shared scope and a buildable team baseline.

| Owner | Work |
| --- | --- |
| Both | Review this SRS; confirm MVP, roles, payment/delivery pilot decisions, and acceptance criteria. |
| Developer 1 | Inspect current auth/database code; propose connection, models, API conventions. |
| Developer 2 | Inspect Phase 1 marketplace routes/mock data; record current contracts and migration points. |
| Both | Configure GitHub protections, issue board, PR template, coding conventions, env example, and decision log. |

Exit criteria:

Approved scope and role matrix

Architecture/ODM decision recorded

Both developers can run the project locally

GitHub board and protections ready

No secrets in Git

Phase 1 — API foundation and mock marketplace (already implemented)

Goal: Verify the existing foundation; do not rebuild completed work without a reason.

| Owner | Work |
| --- | --- |
| Developer 1 | Maintain health, public config, response/error conventions, categories/products foundation already implemented. |
| Developer 2 | Maintain marketplace shops, search, and map endpoints using mock repositories as already implemented. |
| Both | Run lint, type check, tests, build; verify API documentation and response consistency. |

Exit criteria:

Existing routes pass regression tests

Mock data isolated from service logic

Validation, pagination, errors and tests exist

Phase 1 contracts are documented

Phase 2 — MongoDB Atlas, authentication and business foundation

Goal: Persist accounts/businesses and enforce business-scoped access.

| Owner | Work |
| --- | --- |
| Developer 1 | Configure Atlas/Mongoose, env validation, User/Business/BusinessMember models and indexes; implement auth/profile/business/member APIs and permission helpers. |
| Developer 2 | Review shared schemas; prepare ShopLocation/Product integration; plan marketplace repository migration while preserving public API contracts. |
| Both | Seed categories safely; test register -> login -> create business -> owner membership -> invite member -> authorization denial/allow. |

Exit criteria:

Atlas connection works in local/staging

Unique indexes and validation tested

Business roles are scoped to membership

Protected APIs enforce permissions

Public DTOs expose no private fields

Phase 3 — Shop locations, products and database-backed marketplace

Goal: Make real business locations and products discoverable.

| Owner | Work |
| --- | --- |
| Developer 1 | Support business status, permissions, category seed/admin support; review shared schema integration. |
| Developer 2 | Implement location CRUD, GeoJSON/address validation, product CRUD/archive/publication, image storage, catalog, and Mongo-backed marketplace shops/search/map/products/categories. |
| Both | Test publication and visibility, map bounds, location indexes, and API regression. |

Exit criteria:

Business can create multiple locations

Products belong to business/category

Marketplace uses Atlas, not mock arrays

Only approved/public active data appears

Map coordinates and geospatial index are correct

Phase 4 — Inventory, stock movements and sales/POS

Goal: Track real stock per location and record in-person sales safely.

| Owner | Work |
| --- | --- |
| Developer 1 | Implement Inventory, StockMovement, receipts, adjustments, thresholds, low/out-of-stock queries, POS sales, atomic sale+stock deduction, void/correction, reports. |
| Developer 2 | Connect product/location availability to marketplace/product details; show availability safely without exposing internal inventory fields. |
| Both | Test concurrent sales, insufficient stock, transaction rollback, permission denial, and movement history. |

Exit criteria:

Each location has independent stock

Every stock change has a movement record

Sale and stock deduction are atomic

Negative available stock is prevented

Low-stock behavior works

Phase 5 — Customer inquiries, orders and stock reservation

Goal: Allow customers to ask questions and order without overselling.

| Owner | Work |
| --- | --- |
| Developer 1 | Provide tested stock reserve/release/fulfilment service, order-related notification hooks, and transaction behavior. |
| Developer 2 | Implement inquiry/reply, order create/list/detail, business order queue, status transitions, cancellation, and customer history. |
| Both | Agree one-business/one-location order rule, price snapshots, reservation timing/expiry, cancellation, and idempotency. |

Exit criteria:

Customer sees own inquiries and replies

Business sees/replies only to its inquiries

Order validates product/location/price/stock

Confirmed order reserves stock

Cancel/reject/expiry releases reservation once

Customer/business data isolation tested

Phase 6 — Payment, delivery, instructions and notifications

Goal: Complete pilot fulfilment and communication features.

| Owner | Work |
| --- | --- |
| Developer 1 | Implement in-app notifications, stock instructions, event triggers, and access checks. |
| Developer 2 | Implement private payment evidence submission/review integration and delivery assignment/status APIs if included in pilot. |
| Both | Test payment/order status separation, evidence privacy, delivery assignment ownership, status history, and notification recipients. |

Exit criteria:

Payment evidence never auto-confirms payment

Order/payment statuses are independent

Delivery worker sees only assigned tasks

Customer tracks own delivery

Staff see applicable instructions

In-app notifications and read state work

Phase 7 — Admin, reporting, security and production readiness

Goal: Prepare a secure, supportable MVP for real pilot users.

| Owner | Work |
| --- | --- |
| Developer 1 | Complete business verification, user status controls, audit logs, business reports, permission review, backup/restore runbook. |
| Developer 2 | Complete marketplace/order API docs, search/map performance review, customer journey tests, upload restrictions, responsive edge cases. |
| Both | Run regression, security, accessibility/usability, staging UAT, seed/backup verification, deployment checklist, and demo. |

Exit criteria:

Admin approval/rejection works and is audited

Critical end-to-end tests pass

No secrets/private data in logs or repository

Staging and restore process tested

Pilot support process prepared

Phase 8 — Pilot, feedback and stabilization

Goal: Validate the complete MVP with a controlled set of businesses/customers.

| Owner | Work |
| --- | --- |
| Developer 1 | Monitor stock integrity, sales errors, auth failures, database health; fix backend defects. |
| Developer 2 | Monitor discovery/search/inquiry/order/payment/delivery usability; fix customer journey defects. |
| Both | Collect pilot feedback, prioritize bugs, ship reviewed fixes, and separate MVP defects from post-MVP requests. |

Exit criteria:

Pilot businesses complete core operations

Customers complete agreed purchase flow

Stock/order reconciliation reliable

Known limitations and release notes documented

Next iteration backlog prioritized

11. GitHub Collaboration and Branch Strategy

11.1 Branch model

main       -> production-ready releases only  develop    -> integrated development branch  feature/*  -> feature work  fix/*      -> normal bug fixes  hotfix/*   -> urgent production fixes

11.2 Suggested feature branches

| Developer 1 | Developer 2 |
| --- | --- |
| feature/mongodb-setup | feature/shop-location-model |
| feature/authentication | feature/product-management |
| feature/business-management | feature/product-image-storage |
| feature/business-members | feature/marketplace-mongodb |
| feature/inventory-management | feature/marketplace-search-map |
| feature/sales-pos | feature/customer-inquiries |
| feature/stock-reservation-service | feature/customer-orders |
| feature/notifications-admin | feature/payment-delivery |

11.3 Standard workflow

git checkout develop  git pull origin develop  git checkout -b feature/short-description    # implement a small, testable change  git status  git add <specific-files>  git commit -m "feat(inventory): add stock adjustment endpoint"  git push -u origin feature/short-description    # Open PR: base = develop, compare = feature branch  # Request review; pass CI; resolve comments; merge.

11.4 Collaboration rules

Do not commit directly to main or develop.

Create feature branches from the latest develop.

Open pull requests into develop and request peer review.

Do not merge when lint, type-check, tests, or build fail.

Keep PRs small and focused; avoid unrelated changes.

Sync long-running branches with latest develop and resolve conflicts locally.

Never commit .env files, credentials, private keys, or real customer data.

Protect main/develop from direct pushes, deletion, and force pushes.

Choose one merge convention (squash is suitable for a small team) and use it consistently.

11.5 Commit convention

feat(auth): add user registration  feat(marketplace): query public shops from MongoDB  fix(inventory): prevent negative available quantity  test(orders): cover reservation release on cancellation  docs(api): document product endpoints  refactor(db): reuse cached mongoose connection

11.6 Pull request checklist

Summary and linked requirement/GitHub issue.

API routes, request/response examples, and permissions changed.

Database models, indexes, seed/backfill implications.

Tests run and actual results.

Security/privacy considerations.

Docs and environment examples updated.

Reviewer confirms correctness, readability, compatibility, and coverage.

11.7 GitHub Project board

| Column | Meaning |
| --- | --- |
| Backlog | Approved requirement not scheduled. |
| Ready | Defined and ready to implement. |
| In Progress | Developer actively working. |
| Review | PR open and awaiting review/CI. |
| Testing | Merged to develop and undergoing integration/UAT. |
| Done | Acceptance criteria met, docs updated, and merged. |

Suggested labels: backend, frontend, database, api, auth, marketplace, inventory, orders, delivery, security, bug, documentation, phase-0 through phase-8, priority-critical/high/medium/low.

12. Testing and Quality Assurance

12.1 Test layers

| Test type | Coverage | Owner |
| --- | --- | --- |
| Unit | Zod schemas, permissions, calculations, stock availability, status transitions | Feature owner. |
| Repository/integration | Mongoose queries, constraints, transactions, persistence | Feature owner with test DB. |
| API | Status codes, validation, DTOs, authentication, authorization, pagination | Both for owned routes. |
| End-to-end | Register -> business -> location -> product -> stock -> sale; customer -> inquiry/order -> fulfilment | Both. |
| Security | IDOR, cross-business access, mass assignment, injection, uploads, rate limits | Both; review sensitive routes. |
| Regression | Existing Phase 1 APIs continue working after migration | Both. |
| UAT | Owner, manager, seller, customer, delivery, admin journeys | Pilot users/team. |

12.2 Critical test scenarios

Unauthenticated users cannot create business, product, inventory, sale, inquiry, or order.

A member of Business A cannot access Business B by guessing IDs.

A seller cannot adjust stock or manage members without permission.

Public marketplace hides pending/rejected/suspended businesses and unpublished products.

Map results exclude invalid/missing coordinates and respect bounds and result limits.

Duplicate inventory for the same product/location is rejected.

Insufficient stock prevents sale and order confirmation.

Concurrent sales cannot oversell the same available quantity.

Sale failure rolls back both sale and stock mutation.

Order cancellation releases reserved stock exactly once.

Repeated order request does not create duplicate orders where idempotency is required.

Payment evidence upload does not automatically set PAID.

Customer cannot read another customer's order or evidence.

Delivery worker cannot update a task not assigned to them.

Archived products/locations remain referenced in historical transactions but cannot be newly ordered.

12.3 Quality commands

npm run lint  npm run typecheck  npm test  npm run build

Use the actual scripts in the repository; document correct names in README/CI. Never report a check as passing unless it was actually run.

13. Security, Privacy and Operational Controls

13.1 Authentication and authorization

Use secure HttpOnly, SameSite cookies for browser sessions where applicable and enforce HTTPS in production.

Hash passwords with Argon2id or bcrypt and use established reset/verification flows.

Rate-limit login, registration, reset, and abuse-prone endpoints.

Enforce business/location permissions server-side on every protected read and write.

Validate ObjectIds and verify resource ownership before access.

Allowlist update fields to prevent mass assignment.

Keep platform admin permissions separate from business roles.

13.2 Privacy

Only publish business contacts explicitly approved for public display.

Do not expose private owner legal names, personal phone numbers, employee contacts, or internal notes by default.

Restrict customer contact details, addresses, orders, and payment evidence to authorized parties.

Store payment evidence privately and serve only after authorization.

Define retention/deletion rules for inactive accounts, uploaded evidence, and audit records.

13.3 Stock and financial integrity

Do not delete completed sales or stock movements; use void/reversal/correction records.

Record actor, time, reason, and source for stock changes.

Keep historical price snapshots in sales and orders.

Separate order status and payment status.

Use transactions for stock-sensitive flows and document external-service failure handling.

Provide a reconciliation view/report comparing inventory balance with stock movement history.

13.4 Upload security

Allow only required image formats and enforce file size limits.

Validate actual file content/type, not only filename extension.

Generate storage keys; do not use user-provided paths.

Keep payment evidence private; product images intended for marketplace may be public.

Reject executable or unsupported file types.

14. Deployment and Operations

14.1 Environments

| Environment | Purpose | Data/access |
| --- | --- | --- |
| Local | Developer machines | Local config and development/test data. |
| Preview/Staging | Integration, QA, UAT | Separate Atlas database/credentials and test accounts. |
| Production | Real pilot users | Production Atlas project, restricted credentials, backups. |

14.2 Environment variables

MONGODB_URI=  AUTH_SECRET=  APP_BASE_URL=  IMAGE_STORAGE_PROVIDER=  IMAGE_STORAGE_API_KEY=  IMAGE_STORAGE_API_SECRET=  # Include only variables required by the chosen providers.

Keep .env.local out of Git. Commit .env.example with names and safe placeholders only. Rotate any exposed credentials.

14.3 Release sequence

Merge reviewed feature PRs into develop.

Deploy develop to staging; run smoke tests and critical end-to-end journeys.

Obtain developer and product-owner/supervisor acceptance.

Merge release candidate from develop to main through a PR.

Deploy main with production-only secrets.

Run post-deployment smoke tests and monitor logs, errors, connections, and stock/order operations.

Keep rollback and database backup/restore procedures documented.

14.4 Monitoring and support

Capture structured errors and request correlation IDs.

Monitor 4xx/5xx rates, failed login spikes, slow queries, and transaction failures.

Never log passwords, tokens, full payment evidence, or unnecessary personal data.

Provide a simple pilot issue-reporting process referencing product/order/location IDs.

Define incident owner and urgent fix/release process.

15. Acceptance Criteria and Definition of Done

15.1 Feature Definition of Done

Requirement and acceptance criteria are linked to a GitHub issue.

API contract, permissions, and database impact are documented.

Implementation follows agreed architecture and code conventions.

Validation, safe errors, and privacy controls are implemented.

Unit and relevant integration/API tests pass.

Authorization denial cases are tested.

API docs and setup notes are updated.

PR receives peer review and CI checks pass.

Feature is merged into develop and verified in integration.

15.2 End-to-end MVP acceptance

| Journey | Pass condition |
| --- | --- |
| Business onboarding | User registers, logs in, creates business, becomes owner. |
| Staff setup | Owner invites manager/seller and permissions work. |
| Shop setup | Authorized user creates location with valid address/GPS. |
| Catalogue | Authorized user creates categorized product, uploads image, publishes. |
| Marketplace | Guest discovers approved shop/product; private data stays hidden. |
| Stock setup | Manager adds opening stock and threshold. |
| In-person sale | Seller records sale and stock decrement persists atomically. |
| Stock alert | Threshold crossing appears in low-stock view or creates notification. |
| Inquiry | Customer asks; business replies; unrelated users cannot access. |
| Order | Customer orders; system validates and reserves stock. |
| Cancellation | Eligible cancellation releases reservation exactly once. |
| Payment | If enabled, evidence is private and reviewed by authorized staff. |
| Fulfilment | Pickup/delivery status advances with actor and timestamp. |
| Reporting | Owner/manager sees authorized stock, sales, and order summaries. |
| Administration | Admin approves/rejects business and action is audited. |

15.3 Release gate

No unresolved critical/high security or data-integrity defects.

Critical end-to-end scenarios pass in staging.

Backup/restore process has been checked.

Production secrets and access permissions reviewed.

API/user documentation current.

Pilot support contact and incident process defined.

16. Risks, Dependencies and Decisions

| Risk / decision | Impact | Mitigation / action |
| --- | --- | --- |
| Existing code uses Prisma | Changing ODM adds migration cost and conflicts. | Inspect repo first; decide retain vs migrate; never mix data layers for same collections. |
| Transaction capability | Sales/reservation require atomic writes. | Verify Atlas transaction support early and test rollback. |
| Shared model conflicts | Parallel changes break integration. | Agree model owners and review schema PRs. |
| Reservation timing | Unclear rules can oversell or lock stock forever. | Define reserve trigger, expiry, cancel, payment failure, and fulfilment conversion. |
| Price changes | Customer sees one price and pays another. | Store price snapshots and confirm price at order creation/confirmation. |
| Business verification | Unverified shops may mislead users. | Only approved active shops are public; define review fields. |
| Map tile provider | Usage limits or terms may be breached. | Choose provider suitable for pilot and follow terms. |
| Payment evidence fraud | Screenshots can be false/duplicated. | Manual review; evidence is not confirmation. |
| Delivery complexity | Live tracking is costly. | MVP uses manual assignment/status; defer real-time tracking. |
| Connectivity | Users may have limited data. | Optimize pages/payloads; offline mode is post-MVP unless required. |
| Backup/privacy | Real data needs protection. | Configure backups, least privilege, and tested restore. |

16.1 Decisions to confirm before implementation

Registration identifier: email/password, phone/password, or both?

Manual payment evidence in pilot, or cash/pay-at-shop only?

Delivery in pilot, or pickup-only first release?

Confirm one business and one location per customer order for MVP.

Who may set public price ranges and actual selling prices?

What verification details/documents does the pilot require?

Are seller accounts invited or created by owners/managers?

Which image storage provider and hosting platform will be used?

Does the current repository already use Prisma?

17. MVP Release Checklist

Scope

☐  Requirements and role matrix approved.

☐  Post-MVP features clearly deferred.

☐  Payment/delivery pilot decisions confirmed.

Engineering

☐  Phase 1 endpoints regression-tested.

☐  MongoDB connection and environment guide complete.

☐  Models, references, indexes, and shared contracts reviewed.

☐  API conventions and docs consistent.

☐  Stock transactions and reservation logic tested.

☐  Automated tests and CI pass.

Security/data

☐  Secrets excluded from Git.

☐  Authentication and authorization verified.

☐  Public/private fields reviewed.

☐  Uploads validated; payment evidence private.

☐  Audit logging enabled for critical actions.

☐  Backup/restore procedure tested.

User and operations

☐  Owner, manager, seller, customer, admin journeys tested.

☐  Responsive UI and empty/error/loading states checked.

☐  ETB, local address, and timezone display reviewed.

☐  Staging UAT completed.

☐  Pilot support process and release notes prepared.

Appendix A. Suggested Project Structure

src/    app/      (public)/                 # marketplace pages      (auth)/                   # login/register      (dashboard)/              # protected business/admin pages      api/v1/        auth/ users/ businesses/ locations/ products/ categories/        marketplace/ inventory/ sales/ inquiries/ orders/        payments/ delivery/ notifications/ admin/    features/      auth/ users/ businesses/ business-members/ locations/      products/ categories/ marketplace/ inventory/      stock-movements/ sales/ inquiries/ orders/      payments/ delivery/ notifications/ instructions/ admin/    lib/      mongodb.ts      auth.ts      permissions.ts      api-response.ts      api-error.ts      validation.ts      storage.ts    config/    types/    tests/  docs/    SRS/    api/    architecture/    decisions/    runbooks/  scripts/    seed/

Keep route.ts files thin. A feature should contain its schemas, types, service, repository/model access, and tests as appropriate. Add folders when implementation reaches that phase; do not create a large set of empty folders at the beginning.

Appendix B. API Contract Template

| Field | Required documentation |
| --- | --- |
| Requirement ID | SRS requirement(s) satisfied. |
| Method/path | HTTP method and /api/v1 path. |
| Purpose | Business operation. |
| Authentication | Public, authenticated, or admin-only. |
| Permission | Capability and business/location scope. |
| Path/query/body | Fields, types, constraints, defaults. |
| Success response | Status code and DTO example. |
| Errors | Validation, unauthorized, forbidden, not found, conflict, rate limit, server error. |
| Business rules | State transitions, stock/payment effects, uniqueness, idempotency. |
| Database impact | Collections, indexes, transaction requirements. |
| Tests | Happy path, invalid input, denial, concurrency/retry. |

Appendix C. Glossary

| Term | Meaning |
| --- | --- |
| Business | A registered shop/company on StockLink. |
| ShopLocation | A physical branch belonging to a business. |
| Product | A catalogue item offered by a business. |
| Inventory | Quantity of a product held at one physical location. |
| On-hand | Physical quantity currently recorded. |
| Reserved | Quantity committed to orders and unavailable to other buyers. |
| Available | On-hand minus reserved. |
| StockMovement | Immutable record explaining a stock quantity change. |
| Sale | In-person point-of-sale transaction. |
| Order | Customer request to buy from a business/location. |
| Payment evidence | Reference/file supporting a payment claim; not confirmation until reviewed. |
| BusinessMember | User's membership and role in one business. |
| DTO | Data Transfer Object: intentional safe API response shape. |
| SRS | Software Requirements Specification. |

Document Maintenance

Review this guide at the end of every phase. Record approved changes to scope, schema, permissions, status transitions, and API contracts in the repository. Keep the SRS, API documentation, database design, GitHub issues, and implementation synchronized.

| Immediate next action  Both developers should review Sections 3, 7, 8, and 9 together, agree on shared schemas and permission contracts, and then create Phase 0/Phase 2 GitHub issues before starting new database-dependent implementation. |
| --- |

