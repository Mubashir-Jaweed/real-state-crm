# HELLOWORLD CRM Backend
Pro-level Next.js API with MongoDB, JWT Auth, and complete CRUD routes for all modules.

## Setup
1. `npm install`
2. Rename `.env.example` to `.env.local` and add your keys.
3. `npm run dev`

All routes support:
- `GET /api/[module]` : Pagination (`?page=1&limit=10`), Sorting, Search, Filtering.
- `POST /api/[module]` : Create new record.
- `DELETE /api/[module]` : Delete all records (Admin only).
- `GET /api/[module]/[id]` : Get single record.
- `PUT /api/[module]/[id]` : Update single record.
- `DELETE /api/[module]/[id]` : Delete single record.
