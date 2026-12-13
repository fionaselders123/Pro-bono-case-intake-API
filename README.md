# Case Intake API

A REST API for tracking legal aid case intake: clients, volunteer attorneys, and cases.
Built with Node.js, Express, Sequelize, and SQLite. All sample data is fictional and AI-generated.

## Setup

Requires Node.js 18 or later.

```bash
npm install
cp .env.example .env
npm run setup   # create tables (erases existing data)
npm run seed    # load sample data (erases existing data)
npm start       # http://localhost:3000
npm test        # runs against an in-memory database
```

## Data model

- A **client** has many cases. Deleting a client deletes their cases.
- An **attorney** has many cases. Deleting an attorney leaves their cases unassigned.
- A **case** belongs to one client and, optionally, one attorney.

| Resource | Field | Type | Rules |
|---|---|---|---|
| Client | name, county | string | required |
| Client | householdSize | integer | required, at least 1 |
| Client | householdIncome | integer | required, annual dollars, 0 or more |
| Attorney | name, practiceArea | string | required |
| Attorney | email | string | required, valid, unique |
| Attorney | acceptingCases | boolean | defaults to true |
| Case | caseType | string | required: Housing, Family, Consumer, Public Benefits, Employment |
| Case | status | string | intake (default), open, referred, closed |
| Case | clientId | integer | required, existing client |
| Case | attorneyId | integer | optional, existing attorney |
| Case | dateOpened | YYYY-MM-DD | defaults to today |
| Case | dateClosed | YYYY-MM-DD | optional, not before dateOpened |
| Case | notes | text | optional |

## Endpoints

Each resource (`clients`, `attorneys`, `cases`) supports:

| Method | URL | Body | Success |
|---|---|---|---|
| GET | `/api/{resource}` | none | 200, array |
| GET | `/api/{resource}/:id` | none | 200, object with related records |
| POST | `/api/{resource}` | required fields | 201, created object |
| PUT | `/api/{resource}/:id` | fields to change | 200, updated object |
| DELETE | `/api/{resource}/:id` | none | 204, empty |

PUT updates only the fields you send.

### Example requests

```http
POST /api/clients
{ "name": "Sample Person", "county": "Chatham", "householdSize": 2, "householdIncome": 22000 }

POST /api/attorneys
{ "name": "Sample Attorney", "email": "sample@example.org", "practiceArea": "Housing" }

POST /api/cases
{ "caseType": "Housing", "clientId": 1, "attorneyId": 1, "notes": "Eviction notice" }
```

Example response (`201 Created` for the client above; timestamps will differ):

```json
{
  "id": 11,
  "name": "Sample Person",
  "county": "Chatham",
  "householdSize": 2,
  "householdIncome": 22000,
  "updatedAt": "2026-12-12T12:00:00.000Z",
  "createdAt": "2026-12-12T12:00:00.000Z"
}
```

## Errors

Errors are returned as JSON: `{ "error": "message", "details": ["..."] }` (`details` appears for validation errors).

| Status | Meaning |
|---|---|
| 400 | Invalid id, invalid JSON, failed validation, or unknown clientId/attorneyId |
| 404 | Record or route not found |
| 503 | Database unavailable |
| 500 | Unexpected server error |
