# InventoryHub

InventoryHub is a full-stack stock-control dashboard built with Next.js App Router, TypeScript, and React. The UI and REST API share one origin, and the frontend uses a typed API client with a consistent JSON response envelope.

## Run locally

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Use `npm run lint` and `npm run build` to check the application.

## Included

- Searchable, filterable, paginated inventory with stock-health and valuation summaries.
- Create, edit, and delete flows with server-side validation and duplicate-SKU protection.
- CSV export for all rows matching the current filters.
- Seed inventory created on first API access and persisted in `data/inventory.json`.
- Serialized, atomic file replacement for writes within one running Node.js process.

The JSON file store is intended for local and single-instance use. For multiple server instances or production workloads, replace it with a shared transactional database and add authentication/authorization before exposing the app publicly.

## API

API requests are logged by the request proxy in `src/proxy.ts`. Each request and
response includes an `x-request-id` header for tracing. The proxy also adds
basic security headers to API responses.

Successful responses use `{ "data": ..., "error": null }`. List responses also include pagination metadata. Errors use `{ "data": null, "error": { "code": "...", "message": "...", "fields": {} } }` and an appropriate HTTP status.

- `GET /api/inventory?q=&category=&status=&page=1&pageSize=10` searches and paginates items. `pageSize` is capped at 100.
- `POST /api/inventory` creates an item and returns `201`.
- `GET /api/inventory/:id` retrieves an item.
- `PUT /api/inventory/:id` replaces an item's editable fields. `PATCH` remains supported for compatibility.
- `DELETE /api/inventory/:id` removes an item.
- `GET /api/dashboard` returns item count, units, stock value, stock alerts, and category counts.
- `GET /api/users` lists users; `POST /api/users` creates one.
- `GET /api/users/:id` retrieves a user; `PUT /api/users/:id` replaces their name and email; `DELETE /api/users/:id` removes them.

Create and update bodies use this shape:

```json
{
  "sku": "AUD-2048",
  "name": "Studio headphones",
  "category": "Audio",
  "supplier": "Northstar Supply",
  "quantity": 38,
  "reorderLevel": 12,
  "unitCost": 84.5,
  "location": "A-01-04"
}
```

User create and update bodies use this shape:

```json
{
  "name": "Alex Morgan",
  "email": "alex@example.com"
}
```

User names and email addresses are validated, and email addresses must be unique.
User records are stored in `data/users.json` and created on first access.
