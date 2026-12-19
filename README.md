# Classified Ads API

Backend REST API for a classified ads app built with Node.js, Express, SQLite (`sql.js`), JWT auth, and Zod validation.

**Live URL:** `https://YOUR-SERVICE.onrender.com`  
**Health Check:** `https://YOUR-SERVICE.onrender.com/api/health`  
**Postman Collection:** [postman/Classified-Ads-API.postman_collection.json](postman/Classified-Ads-API.postman_collection.json)

## Features

- User signup/login with `bcryptjs` password hashing and JWT Bearer authentication
- Profile management (view, update, password change, public seller profile, user's listings)
- Categories and nested subcategories (public read, admin-only create/edit/delete)
- Ads CRUD with owner/admin checks, ad status updates (`active`, `sold`, `inactive`), and view counts
- Favorites (add, remove, check status, paginated list)
- Search and filters: keyword (`q`), category/subcategory (ID or slug), min/max price, location, condition, sorting, and pagination
- Input validation with Zod, rate limiting, Helmet/CORS headers, and consistent JSON error responses

## Project Structure

```text
├── postman/
│   └── Classified-Ads-API.postman_collection.json
├── scripts/
│   └── set-postman-url.js
├── src/
│   ├── config/         # env loader & sql.js database wrapper
│   ├── controllers/    # auth, user, category, ad, favorite handlers
│   ├── db/             # schema.sql and seed scripts
│   ├── middleware/     # auth, validate, error handler, rate limiter
│   ├── routes/         # Express route definitions
│   ├── utils/          # ApiError, jwt, response helpers, serializers
│   ├── validators/     # Zod schemas
│   ├── app.js
│   └── server.js
├── tests/
│   └── api.test.js
├── Dockerfile
├── render.yaml
└── .env.example
```

## Getting Started

Requirements: Node.js 18+

```bash
git clone https://github.com/Ayyan24/ads-api.git
cd ads-api
npm install
cp .env.example .env
```

Start the server:

```bash
# development (watch mode)
npm run dev

# production
npm start
```

On first startup the app creates the SQLite database file (`./data/classifieds.db`) and seeds 6 categories, subcategories, 10 sample ads, and two demo accounts so you can test right away:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@classifieds.dev` | `Admin@12345` |
| User | `demo@classifieds.dev` | `Demo@12345` |

Run the test suite (uses an in-memory SQLite DB):

```bash
npm test
```

## Endpoints

### System
- `GET /` — API info and route list
- `GET /api/health` — health and DB status

### Auth
- `POST /api/auth/register` — create account, returns user + JWT
- `POST /api/auth/login` — login, returns user + JWT
- `GET /api/auth/me` — current logged-in user *(Bearer)*

### Users
- `GET /api/users/profile` — own profile and counts *(Bearer)*
- `PUT /api/users/profile` / `PATCH /api/users/profile` — update profile *(Bearer)*
- `PUT /api/users/change-password` — change password *(Bearer)*
- `GET /api/users/me/ads` — own ads, paginated *(Bearer)*
- `GET /api/users/:id` — public seller profile
- `GET /api/users/:id/ads` — seller's active ads, paginated

### Categories & Subcategories
- `GET /api/categories` — all categories with nested subcategories
- `GET /api/categories/:id` — single category by ID or slug
- `POST /api/categories` — create category *(Admin)*
- `PUT /api/categories/:id` — update category *(Admin)*
- `DELETE /api/categories/:id` — delete category *(Admin)*
- `GET /api/categories/:categoryId/subcategories` — list subcategories
- `POST /api/categories/:categoryId/subcategories` — create subcategory *(Admin)*
- `PUT /api/categories/:categoryId/subcategories/:subcategoryId` — update subcategory *(Admin)*
- `DELETE /api/categories/:categoryId/subcategories/:subcategoryId` — delete subcategory *(Admin)*

### Ads & Search
- `GET /api/ads` — list ads with filters/pagination
- `GET /api/ads/search` — alias for `/api/ads`
- `GET /api/ads/:id` — ad details (increments view count)
- `POST /api/ads` — create ad *(Bearer)*
- `PUT /api/ads/:id` — update ad *(Owner/Admin)*
- `PATCH /api/ads/:id/status` — mark `active` / `sold` / `inactive` *(Owner/Admin)*
- `DELETE /api/ads/:id` — delete ad *(Owner/Admin)*

Supported query params on `/api/ads` and `/api/ads/search`:
`q`, `category`, `subcategory`, `minPrice`, `maxPrice`, `location`, `condition` (`new`, `like_new`, `used`, `refurbished`), `status` (`active`, `sold`, `inactive`), `sort` (`newest`, `oldest`, `price_asc`, `price_desc`, `popular`), `page`, `limit` (max `50`).

### Favorites *(all Bearer protected)*
- `GET /api/favorites` — saved ads, paginated
- `POST /api/favorites/:adId` — save an ad
- `DELETE /api/favorites/:adId` — remove from saved ads
- `GET /api/favorites/:adId/check` — returns `{ isFavorited }`

## Deployment (Render)

The repo includes a `render.yaml` and `Dockerfile`.

1. Push the code to GitHub and create a Blueprint / Web Service on Render.
2. Render runs `npm install` and `npm start`, sets `JWT_SECRET`, and checks `/api/health`.
3. Update the Postman collection with the live URL:
   ```bash
   npm run postman:url -- https://YOUR-SERVICE.onrender.com
   ```

Since Render's free tier uses ephemeral disk storage, the SQLite database resets on redeploy and automatically re-seeds the initial sample data on boot.

## License

MIT
