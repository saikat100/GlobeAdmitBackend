# GlobeAdmitBackend — Context

REST API for **GlobeAdmit**, a multi-vendor service marketplace where students and guardians (USER) book study-abroad services (visa processing, university applications, legal support, document translation, immigration consultation, health insurance) offered by verified agencies (AGENCY), managed by platform admins (ADMIN).

This is one of three separate repos (each with its own git):

| Folder | What | Remote |
|---|---|---|
| `GlobeAdmitBackend` (this) | Express + Prisma + MySQL API | `saikat100/GlobeAdmitBackend` |
| `GlobeAdmitFrontend` | React + Vite web app | `saikat100/GlobeAdmitFrontend` |
| `GlobeAdmitMobileApp` | React Native app | — |

Both clients (web and mobile) consume this API. Production: `https://globeadmit.com/api/v1`.

## Business

**GlobeAdmit** is a multi-vendor marketplace for **students going abroad to study**. Students and guardians (USER) book services from verified agencies (AGENCY); admins (ADMIN) run the platform. Domain: globeadmit.

Service categories (seeded in `GlobeAdmitBackend/prisma/seed.ts`):

1. Visa Processing
2. University Application
3. Legal Support
4. Document Translation
5. Immigration Consultation
6. Health Insurance

Sister business: **Dayfuna** (stays & travel). It is a separate product with its own apps, databases, repos and deployments; none of its vocabulary belongs in GlobeAdmit.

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
| `npm run prisma:seed` | Idempotent: upsert the six categories and default settings (`prisma/seed.ts`) |
| `npm run seed:demo -- --yes` | LOCAL ONLY: `prisma/seed.demo.ts` is gitignored (not in the repo). It WIPES every table in the DB from `DATABASE_URL` (except `_prisma_migrations`) and reseeds a large realistic demo dataset (agencies, services, users, bookings, reviews, chats, blogs, ...). Refuses to run without `--yes`; one shared demo password documented in the file's header. |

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

Copy `.env.example` → `.env`. Variables: `PORT` (default 5000; local GlobeAdmit dev uses 8001), `NODE_ENV`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_SECRET`, `JWT_REFRESH_EXPIRES_IN`, `IMAGEBB_API_KEY` (uploads fall back to placeholders when empty), `CLIENT_URL` (CORS origin + reset-link base), `BCRYPT_ROUNDS` (12), `EMAIL_HOST/PORT/USER/PASSWORD/FROM`.

`.env` and `.env.production` hold real secrets — never commit or paste them.
CORS allows only `CLIENT_URL` (single origin) with credentials. In production `trust proxy` is set to 1.

## Deployment

**Check `.github/workflows/deploy.yml` before pushing to `main`.** It was copied from the Dayfuna project and SSHes to a host running `/root/deploy-backend.sh`; confirm the secrets and server point at GlobeAdmit (the script should run `prisma:migrate:deploy`, and `npm run prisma:seed` on first deploy).

Local DB: `globeAdmitDB` on the XAMPP MariaDB (`localhost:3306`). Seed categories/settings with `npm run prisma:seed`.

## Gotchas

- Frontend/mobile type unions are wider than the Prisma enums in places (e.g. frontend has `REJECTED`, `PAID`, `MOBILE_BANKING`); the DB only accepts the values above.
- Databases that predate migrations need `npx prisma migrate resolve --applied <migration>` once.
- Git identity for commits/pushes is `saikat100` — no Claude attribution.

## Brand & copy guide

**What GlobeAdmit is.** A marketplace for students going abroad to study: students and guardians book services from verified agencies (education consultancies, visa and immigration firms, law chambers, certified translation bureaus, insurance brokers). Admins run the platform.

- Tagline / hero heading: **Every step of studying abroad. One place.**
- Settings default tagline: "Everything you need to study abroad, in one place"
- Meta description: "Book verified agencies for student visas, university applications, legal support, document translation, immigration advice and health insurance — all in one place."
- Tone: plain, calm, reassuring and specific. Students are anxious and deadline-driven. Sentence case; buttons name their action ("Find a service", "Upload document"); errors name the problem and the recovery. Markets: Bangladeshi students (BDT) heading to UK, Canada, Australia, USA, Germany, Malaysia, Japan and similar.

| Use this | Never use that |
|---|---|
| service | listing, product, package |
| agency | host, vendor, company |
| student (or guardian) | client, guest, customer |
| booking | reservation, stay, trip |
| documents, status | files/attachments (in UI copy), stage names invented in copy |

Never use Dayfuna vocabulary (apartment, house rental, hotel, stay, trip, travel package, host, guest, check-in/check-out, per night). Internal API/type/DB names (`USER`, `AGENCY`, `/services`) stay as they are.

Categories (exactly six, seeded in `prisma/seed.ts`): Visa Processing, University Application, Legal Support, Document Translation, Immigration Consultation, Health Insurance.

Roles in UI labels: `USER` = Student/Guardian, `AGENCY` = Agency, `ADMIN` = Admin.

Features that exist: browse and search services and agencies, book a service, upload documents per booking, chat per booking, booking status stages (PENDING to COMPLETED/CANCELLED), reviews with agency replies, notifications, blog, admin management. Features that do NOT exist: an online payment gateway (the `/payments` endpoints only record a payment), guaranteed visa or admission outcomes, scholarships or loans, instant refunds, 24/7 live chat. Do not write invented statistics, testimonials or awards.

Where copy lives: `prisma/seed.ts` (category and settings text), `src/utils/mailer.util.ts` (password-reset email), `src/services/*.ts` and `src/middleware/*.ts` (error messages reaching users), `src/validators/*.ts` (validation messages). `prisma/seed.demo.ts` is local demo data only.

## Dead-code policy

Check with `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` and `npx -y knip`, then confirm each finding with grep before deleting. Do not remove endpoints or the controller/service functions behind a route. `form-data` is a direct dependency (used by `src/utils/upload.util.ts`); `knip` reports no other unused items.
