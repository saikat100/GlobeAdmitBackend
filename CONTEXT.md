# DayfunaBackend — Context

REST API for **Dayfuna**, a multi-vendor service marketplace where clients (USER) book services (visa processing, apartment rentals, university applications, legal support, etc.) offered by verified agencies (AGENCY), managed by platform admins (ADMIN).

This is one of three separate repos (each with its own git):

| Folder | What | Remote |
|---|---|---|
| `DayfunaBackend` (this) | Express + Prisma + MySQL API | `saikat100/DayfunaAPI` |
| `DayfunaFrontend` | React + Vite web app | `saikat100/Dayfuna-new` |
| `DayfunaMobileApp` | React Native app | — |

Both clients consume this API. Production: `https://dayfuna.com/api/v1`.

## Stack

Node.js, Express 5, TypeScript 6 (CommonJS output to `dist/`), Prisma 5 + MySQL, Zod validation, JWT (access + refresh) with bcryptjs, Multer + ImgBB for uploads, Nodemailer (SMTP), Helmet / CORS / express-rate-limit / xss, Winston + Morgan logging.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | ts-node-dev with hot reload (`src/index.ts`) |
| `npm run build` / `npm start` | Compile to `dist/` / run compiled server |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Create + apply migration (dev, interactive) |
| `npm run prisma:migrate:deploy` | Apply migrations non-interactively (prod/CI) |
| `npm run prisma:studio` | DB GUI |

There is no test suite and no lint script.

## Layout

```
prisma/
  schema.prisma          # source of truth for the data model
  migrations/            # init, add_password_reset
src/
  index.ts               # server bootstrap
  app.ts                 # Express app: helmet, cors, body parsers, sanitize, morgan, rate limit, /api/health, /api/v1 router, 404, error handler
  config/                # env.ts (typed config, requires JWT_SECRET + DATABASE_URL), database.ts (Prisma client)
  routes/                # one *.routes.ts per resource, wired in routes/index.ts
  controllers/           # HTTP handlers (thin)
  services/              # business logic + Prisma queries
  validators/            # Zod schemas (agency, auth, blog, booking, category, payment, review, service)
  middleware/            # auth, role, validate, rateLimiter, sanitize, upload, error, notFound
  utils/                 # jwt, hash, mailer, logger, pagination, response, slug, upload, booking (booking number)
  types/                 # shared types, express.d.ts (req.user augmentation)
logs/                    # winston output (combined.log, error.log)
```

Request flow: `route → (authenticateToken → requireRole → validate(zod)) → controller → service → Prisma`.

## Roles & auth

- Roles: `USER`, `AGENCY`, `ADMIN`.
- Login/register return `accessToken` + `refreshToken`. Access token is short-lived (default 15m), refresh default 7d; refresh token is stored on the user row (`User.refreshToken`).
- `authenticateToken` guards protected routes; `requireRole(...)` restricts by role.
- Password reset: `forgot-password` emails a link built from `CLIENT_URL`; token stored in `passwordResetToken` / `passwordResetExpires`. If SMTP is not configured the link is logged to the console.
- The auth middleware returns **403** for a bad/expired bearer token on the common path, while the global error handler returns **401** for JWT errors elsewhere. Clients treat both as "try refresh".

## API (all under `/api/v1`)

Health check: `GET /api/health`.

| Base | Notes |
|---|---|
| `/auth` | register, login, refresh, logout, me, forgot-password, reset-password (auth endpoints rate-limited) |
| `/users` | own profile and dashboard |
| `/agencies` | public list + `/:slug`; AGENCY: `/dashboard`, `/bookings`, `PUT /:id`; ADMIN: `POST /:id/verify` (`/dashboard` and `/bookings` are declared before `/:slug` on purpose) |
| `/services` | public list/detail, agency CRUD, admin featured/active toggles |
| `/categories` | public list/detail, admin CRUD |
| `/bookings` | USER creates; list is role-scoped (own / agency's / all); `PATCH /:id/status` |
| `/payments` | USER: `GET /my`, `POST /bookings/:bookingId`; all roles: `GET /bookings/:bookingId` |
| `/reviews` | public list per service/agency, create, agency reply |
| `/notifications` | own notifications, unread count, mark read |
| `/chats` | `GET /my` (USER), `GET /agency` (AGENCY), `POST /booking/:bookingId`, `GET/POST /:chatId/messages`, `PATCH /:chatId/read` |
| `/documents` | `POST/GET /booking/:bookingId`, `DELETE /:id` (multipart field `document`, 10 MB; PDF/DOC/DOCX/PNG/JPEG) |
| `/blogs`, `/banners` | public read, admin CRUD |
| `/uploads` | `POST /` authenticated image upload (field `image`, 5 MB; JPEG/PNG/WebP/GIF) → ImgBB |
| `/admin` | ADMIN only: `dashboard`, `users`, `users/:id/status`, `agencies`, `services`, `bookings`, `commissions` |

Note: comments inside route files say `/api/auth`, `/api/chat` etc.; the real mount prefix is `/api/v1` and chat is `/chats` (plural).

## Data model (Prisma, MySQL)

Tables: `users`, `agencies` (1:1 with an AGENCY user), `service_categories`, `services`, `bookings`, `payments` (1:1 booking), `booking_documents`, `chats` (1:1 booking) + `messages`, `reviews` (1:1 booking), `notifications`, `support_tickets` + `ticket_replies`, `blogs`, `banners`, `commissions` (1:1 booking), `settings` (key/value).

Key enums:
- `BookingStatus`: PENDING, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED, REFUNDED
- `BookingPriority`: LOW, NORMAL, HIGH, URGENT
- `PaymentMethod`: CARD, BANK_TRANSFER, CASH, ONLINE · `PaymentStatus`: PENDING, COMPLETED, FAILED, REFUNDED
- `PriceType`: FIXED, HOURLY, CUSTOM
- `BlogStatus`: DRAFT, PUBLISHED, ARCHIVED · `BannerPosition`: HOME_HERO, HOME_MID, SERVICES_TOP
- `CommissionStatus`: PENDING, PAID

Conventions: integer autoincrement ids; `slug` on agencies/services/categories/blogs; soft delete via `deletedAt` on users, agencies, services, blogs; denormalized counters (`rating`, `totalReviews`, `totalBookings`) on agencies and services; bookings get a unique `bookingNumber`.

## Environment

Copy `.env.example` → `.env`. Variables: `PORT` (default 5000, README uses 8000), `NODE_ENV`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN`, `IMAGEBB_API_KEY` (uploads fall back to placeholders when empty), `CLIENT_URL` (CORS origin + reset-link base), `BCRYPT_ROUNDS` (12), `EMAIL_HOST/PORT/USER/PASSWORD/FROM`.

`.env` and `.env.production` hold real secrets — never commit or paste them.
CORS allows only `CLIENT_URL` (single origin) with credentials. In production `trust proxy` is set to 1.

## Deployment

Push to `main` → `.github/workflows/deploy.yml` SSHes to the server and runs `/root/deploy-backend.sh` (should run `prisma:migrate:deploy` before restart). Secrets: `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY`.

## Gotchas

- Frontend/mobile type unions are wider than the Prisma enums in places (e.g. frontend has `REJECTED`, `PAID`, `MOBILE_BANKING`); the DB only accepts the values above.
- Databases that predate migrations need `npx prisma migrate resolve --applied <migration>` once.
- Git identity for commits/pushes is `saikat100` — no Claude attribution.
