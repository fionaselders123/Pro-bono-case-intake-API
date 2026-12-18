# Case Intake API

A REST API for legal aid case intake: clients, volunteer attorneys, and cases, with JWT login and role-based access.
Built with Node.js, Express, Sequelize, SQLite (local), and PostgreSQL (production). All sample data is fictional and AI-generated.

**Live API:** https://www.postman.com/fionaselders123-6963525/workspace/pro-bono-case-intake-api/collection/60217188-b173f6a0-0744-4260-b00f-10bc826c9970?action=share&creator=60217188
**API documentation:** https://pro-bono-case-intake-api.onrender.com

## Features

- CRUD for clients, attorneys, and cases
- Registration, login, logout, bcrypt password hashing, one-hour JWTs
- Two roles (staff and attorney) with ownership checks
- Case filtering and search, paginated lists, and a case summary report
- Validation, JSON error messages, request logging, login rate limiting
- Jest and Supertest tests

## Local setup

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env     # then fill in JWT_SECRET and SEED_PASSWORD
npm run seed             # creates tables and sample data (erases existing data)
npm start                # http://localhost:3000
npm test                 # uses an in-memory database
```

| Script | What it does |
|---|---|
| `npm run setup` | Recreates empty tables (erases data) |
| `npm run seed` | Recreates tables and loads sample data (erases data) |
| `npm run db:init` | Creates missing tables and seeds only if there are no users |

`db:init` does not change the columns of tables that already exist.

## Environment variables

| Name | Purpose |
|---|---|
| `JWT_SECRET` | Required. At least 32 random characters |
| `SEED_PASSWORD` | Password for the demo accounts, at least 8 characters |
| `DATABASE_URL` | PostgreSQL connection string. If unset, SQLite is used |
| `DB_SSL` | Set to `true` if the PostgreSQL connection requires SSL |
| `DB_PATH` | SQLite file location |
| `PORT` | Defaults to 3000 |

## Authentication

Demo accounts (password is your `SEED_PASSWORD`):

| Email | Role |
|---|---|
| staff@example.org | staff |
| jordan.lee@example.org | attorney |
| simone.watts@example.org | attorney |

| Method | URL | Auth | Body | Success |
|---|---|---|---|---|
| POST | `/api/auth/register` | none | name, email, password (8 to 72), practiceArea | 201 `{ user, token }` |
| POST | `/api/auth/login` | none | email, password | 200 `{ user, token }` |
| POST | `/api/auth/logout` | token | none | 204 |
| GET | `/api/auth/me` | token | none | 200 user |

Registration always creates an attorney account. Staff accounts are created only by the seed script.
Send the token on every other request: `Authorization: Bearer <token>`.
Logout invalidates all of that user's tokens.

## Roles and permissions

| Action | Staff | Attorney |
|---|---|---|
| View clients | all | only clients with a case assigned to them |
| View attorneys | all | own profile |
| View cases | all | own assigned cases |
| Update cases | any field | `status`, `notes`, `dateClosed` on own cases |
| Create or delete anything | yes | no |
| Update clients or attorneys | yes | no |
| Case summary | yes | no |

Records an attorney is not allowed to see return 404, so their existence is not revealed.

## Endpoints

Each of `clients`, `attorneys`, and `cases` supports:

| Method | URL | Success |
|---|---|---|
| GET | `/api/{resource}?page=&limit=` | 200 paginated list |
| GET | `/api/{resource}/:id` | 200 record with related records |
| POST | `/api/{resource}` | 201 created record |
| PUT | `/api/{resource}/:id` | 200 updated record (only sent fields change) |
| DELETE | `/api/{resource}/:id` | 204 |

`page` defaults to 1. `limit` defaults to 10, maximum 100. List response:

```json
{ "data": [], "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
```

### Filters and report

| URL | Parameters |
|---|---|
| `GET /api/clients` | `county` |
| `GET /api/cases` | `status`, `caseType`, `attorneyId`, `county`, `q` (searches notes) |
| `GET /api/cases/summary` (staff) | `county`, `maxIncome` |

Summary response:

```json
{ "totalCases": 2, "byType": [{ "caseType": "Housing", "count": 1, "averageDaysOpen": 80 }] }
```

## Data model

| Resource | Fields and rules |
|---|---|
| Client | name, county (required); householdSize (1 or more); householdIncome (annual dollars, 0 or more) |
| Attorney | name, practiceArea (required); email (unique); acceptingCases (default true) |
| Case | caseType (Housing, Family, Consumer, Public Benefits, Employment); status (intake, open, referred, closed); clientId (required); attorneyId, notes (optional); dateOpened (defaults to today); dateClosed |
| User | email (unique), password hash, role, optional attorney profile |

- A closed case needs a `dateClosed`; other statuses cannot have one. To reopen, send `"dateClosed": null`.
- Attorneys who are not accepting cases cannot be newly assigned.
- Deleting a client deletes their cases. Deleting an attorney unassigns their cases and removes their login.

## Errors

`{ "error": "message", "details": ["..."] }` (`details` appears for validation errors).

| Status | Meaning |
|---|---|
| 400 | Invalid input |
| 401 | Missing, invalid, or expired token, or wrong login |
| 403 | Your role does not allow this |
| 404 | Not found |
| 409 | Email already in use, or attorney not accepting cases |
| 429 | Too many login or registration attempts |
| 500 / 503 | Server or database error |

## Deploying to Render

1. Create a PostgreSQL database.
2. Create a Web Service from this repository. Build command: `npm ci`. Start command: `npm run db:init && npm start`.
3. Set `DATABASE_URL` (the database's internal URL), `JWT_SECRET`, `SEED_PASSWORD`, and `NODE_ENV=production`.
