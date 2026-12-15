# CRM Backend

REST API for a simple CRM. Counselors log in, see public enquiries submitted by
prospective students, and claim them so they become private.

Built with Node.js, Express, PostgreSQL and JWT.

## Setup

1. Install dependencies

   ```
   npm install
   ```

2. Create a Postgres database (e.g. `createdb crm`) and copy the env file

   ```
   cp .env.example .env
   ```

   Then edit `.env` with your database URL and a JWT secret.

3. Start the server (tables are created automatically on startup)

   ```
   npm start
   ```

## API

| Method | Endpoint                    | Auth | Description                         |
|--------|-----------------------------|------|-------------------------------------|
| POST   | /api/auth/register          | No   | Register an employee                |
| POST   | /api/auth/login             | No   | Login, returns JWT                  |
| POST   | /api/enquiries              | No   | Public enquiry form                 |
| GET    | /api/enquiries/unclaimed    | Yes  | All enquiries nobody has claimed    |
| POST   | /api/enquiries/:id/claim    | Yes  | Claim an enquiry                    |
| GET    | /api/enquiries/my           | Yes  | Enquiries claimed by logged in user |

Send the token as `Authorization: Bearer <token>`.

### Examples

Register

```
POST /api/auth/register
{ "name": "Asha", "email": "asha@company.com", "password": "secret123" }
```

Submit enquiry (public)

```
POST /api/enquiries
{ "name": "Priya", "email": "priya@mail.com", "phone": "9999999999", "course_interest": "Data Science", "message": "Want to know the fees" }
```

Claim

```
POST /api/enquiries/1/claim
Authorization: Bearer <token>
```

Responses: `200` claimed, `404` enquiry doesn't exist, `409` already claimed by someone.

## Design notes

- Passwords are hashed with bcrypt, never stored in plain text.
- An enquiry is "public" while `claimed_by` is NULL. Claiming sets `claimed_by` to
  the employee id, which removes it from the unclaimed list for everyone else.
- Claiming is a single `UPDATE ... WHERE claimed_by IS NULL`, so if two counselors
  claim the same lead at the same moment only one succeeds (the other gets 409).
- Login returns the same error for wrong email and wrong password.

## Structure

```
src/
  server.js            starts the server
  app.js               express setup
  db.js                postgres pool + table creation
  middleware/auth.js   JWT check
  routes/auth.js       register / login
  routes/enquiries.js  form, unclaimed, claim, my leads
schema.sql             table definitions
```
