# GlobeAdmitBackend

Express + Prisma + MySQL REST API for [GlobeAdmit](https://github.com/saikat100/GlobeAdmitFrontend) — a multi-vendor marketplace for students studying abroad, connecting students and guardians with verified agencies for visa processing, university applications, legal support, document translation, immigration consultation and health insurance.

The frontend lives in a separate repository: [saikat100/GlobeAdmitFrontend](https://github.com/saikat100/GlobeAdmitFrontend).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js, Express 5, TypeScript 6 |
| ORM | Prisma 5 |
| Database | MySQL |
| Auth | JWT (jsonwebtoken + bcryptjs), access + refresh token rotation |
| Validation | Zod |
| File uploads | Multer + ImgBB |
| Email | Nodemailer (SMTP) |
| Security | Helmet, express-rate-limit, xss, CORS |
| Logging | Winston, Morgan |

---

## Project Structure

```
GlobeAdmitBackend/
├── prisma/
│   ├── schema.prisma        # Data model — source of truth
│   └── migrations/          # Versioned migration history
├── src/
│   ├── config/              # Env loading, database connection
│   ├── controllers/         # Request handlers
│   ├── middleware/           # Auth, role guards, validation, rate limiting, uploads
│   ├── routes/               # Route definitions
│   ├── services/             # Business logic / Prisma queries
│   ├── utils/                 # Shared helpers (JWT, slugs, pagination, logging…)
│   ├── validators/           # Zod schemas
│   ├── types/                # Shared TypeScript types
│   └── app.ts / index.ts     # Express app & server bootstrap
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- MySQL 8+

### Setup

```bash
git clone https://github.com/saikat100/GlobeAdmitBackend.git
cd GlobeAdmitBackend
npm install

# Copy the environment template and fill in real values
cp .env.example .env
```

**Required environment variables** (`.env`):

| Variable | Description |
|---|---|
| `PORT` | Port the server listens on (e.g. `8001` locally) |
| `NODE_ENV` | `development` or `production` |
| `DATABASE_URL` | MySQL connection string — percent-encode any special characters in the password |
| `JWT_SECRET` | Access token signing secret — long, random, unique per environment |
| `JWT_EXPIRES_IN` | Access token lifetime (e.g. `15m`) — keep short; refresh tokens handle renewal |
| `JWT_REFRESH_SECRET` | Refresh token signing secret — must differ from `JWT_SECRET` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime (e.g. `30d`) |
| `IMAGEBB_API_KEY` | ImgBB API key for image uploads; omit and uploads fall back to placeholder URLs |
| `CLIENT_URL` | Exact origin of the frontend, used for CORS and building password-reset links (e.g. `https://globeadmit.com`) |
| `BCRYPT_ROUNDS` | Password hashing cost factor (e.g. `12`) |
| `EMAIL_HOST` | SMTP host for sending password-reset emails (e.g. `smtp.gmail.com`) |
| `EMAIL_PORT` | SMTP port (`587` for TLS) |
| `EMAIL_USER` | SMTP account email — for Gmail, the full `@gmail.com` address |
| `EMAIL_PASSWORD` | SMTP account password — for Gmail, a 16-character [App Password](https://myaccount.google.com/apppasswords), not your normal login password |
| `EMAIL_FROM` | "From" header on sent emails (e.g. `GlobeAdmit <no-reply@globeadmit.com>`) |

If `EMAIL_USER`/`EMAIL_PASSWORD` are left blank, password-reset emails aren't sent — the reset link is logged to the console instead, which is convenient for local development without setting up SMTP.

Generate strong secrets with:

```bash
openssl rand -base64 64
```

```bash
# Generate the Prisma client
npm run prisma:generate

# Apply migrations (creates a fresh dev DB from prisma/migrations/)
npm run prisma:migrate

# Start the dev server (http://localhost:8001)
npm run dev
```

> **Already have a populated local database from before migrations existed?** Running `prisma:migrate` will fail with "table already exists". Instead, tell Prisma the baseline migration is already satisfied: `npx prisma migrate resolve --applied <migration_folder_name>`. Only needed once, on databases that predate `prisma/migrations/`.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the API with ts-node-dev (hot reload) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled production server |
| `npm run prisma:generate` | Regenerate the Prisma client |
| `npm run prisma:migrate` | Create & apply a migration (development only) |
| `npm run prisma:migrate:deploy` | Apply pending migrations non-interactively (use in production/CI) |
| `npm run prisma:studio` | Open Prisma Studio GUI |
| `npm run prisma:seed` | Upsert the six service categories and default settings |

---

## API Overview

All routes are mounted under `/api/v1`. Roles: `USER`, `AGENCY`, `ADMIN`.

| Resource | Base path | Notes |
|---|---|---|
| Auth | `/auth` | Register, login, refresh, logout, current user, forgot/reset password |
| Users | `/users` | Own profile & dashboard |
| Agencies | `/agencies` | Public listing/detail, agency dashboard & bookings, admin verify |
| Services | `/services` | Public listing/detail, agency CRUD, admin featured/active toggles |
| Categories | `/categories` | Public listing/detail, admin CRUD |
| Bookings | `/bookings` | Role-scoped listing (own / agency's / all), status updates |
| Payments | `/payments` | Create & retrieve payments for a booking |
| Reviews | `/reviews` | Public listing per service/agency, create, agency reply |
| Notifications | `/notifications` | Own notifications, unread count, mark read |
| Chats | `/chats` | Per-booking chat threads and messages |
| Documents | `/documents` | Upload/list/delete booking documents |
| Blogs | `/blogs` | Public listing/detail, admin CRUD |
| Banners | `/banners` | Public active banners, admin CRUD |
| Uploads | `/uploads` | Generic authenticated image upload |
| Admin | `/admin` | Dashboard stats, users, agencies, services, bookings, commissions |

Health check: `GET /api/health`.

---

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which SSHes into the production host and runs `/root/deploy-backend.sh`. Configure these repository secrets under **Settings → Secrets and variables → Actions**:

- `SSH_HOST`
- `SSH_USER`
- `SSH_PRIVATE_KEY`

In production, set `NODE_ENV=production` — this also enables `trust proxy`, required for correct client IPs and rate limiting behind a reverse proxy/load balancer.

`/root/deploy-backend.sh` should include `npm run prisma:migrate:deploy` (not `prisma:migrate`, which is interactive) before restarting the server, so schema changes are applied automatically on deploy.

---

## License

Private — all rights reserved.
