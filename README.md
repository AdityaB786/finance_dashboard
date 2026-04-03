# Finance Dashboard Backend + Simple Frontend
This is a simple backend assignment project for finance data processing.
It has API endpoints + multi-page frontend (`login`, `signup`, `home`, `admin`).

## Features implemented

- Token-based authentication (JWT)
- Role-based access control (`viewer`, `analyst`, `admin`)
- User create/list with status (`active`, `inactive`)
- Duplicate email check
- Optional single-admin mode using env flag
- Record create/list/update/delete
- Soft delete + restore record
- User-owned records (non-admin users can only access their own records)
- Record filters (`type`, `category`, `from`, `to`)
- Search support (`search` in category/note)
- Summary API with:
  - total income
  - total expense
  - balance
  - category-wise totals
  - recent activity (latest 5)

## Tech stack

- Node.js
- Express
- MongoDB
- Mongoose
- HTML/CSS/Vanilla JS
- JWT (`jsonwebtoken`)
- `bcryptjs`
- `express-rate-limit`

## Project structure

```text
src/
  controllers/
  middleware/
  models/
  routes/
  index.js
public/
  index.html (redirect)
  login.html
  signup.html
  home.html
  admin.html
  style.css
  auth.js
  login.js
  signup.js
  home.js
  admin.js
```

## Run locally

1. Install dependencies

```bash
npm install
```

2. Create env file

```bash
cp .env.example .env
```

3. Set values in `.env`

```env
PORT=5000
MONGO_URL=mongodb://127.0.0.1:27017/finance_dashboard
JWT_SECRET=simple_secret
SINGLE_ADMIN=false
```

If using MongoDB Atlas, put your Atlas URL in `MONGO_URL`.

4. Start server

```bash
npm run dev
```

Open browser:

- `http://localhost:5000` (opens login page)

## Auth flow

1. Sign up from frontend (or `POST /auth/signup`)
2. Login using email + password (`POST /auth/login`)
3. Use returned token as:

`Authorization: Bearer <token>`

4. Logout using `POST /auth/logout` (session is revoked)

## Access control

- `viewer`: can read own records and own summary
- `analyst`: can create/update/delete own records and read summary
- `admin`: full access (create/update/delete users and records)
- inactive users cannot access protected APIs

## API endpoints

### Auth

- `POST /auth/signup`
- `POST /auth/login`
- `POST /auth/logout`
- `GET /auth/me`

### Users

- `POST /users`
- `GET /users`

### Records

- `POST /records`
- `GET /records`
- `PUT /records/:id`
- `DELETE /records/:id` (soft delete)
- `PUT /records/:id/restore`


### Summary

- `GET /summary`

## Assumptions made

- Password-based login is used with bcrypt hash
- First signup becomes `admin` automatically
- Next signups can be `viewer` or `analyst` from signup form
- Admin can still create users directly from user API
- This is an MVP and not production-ready
- Frontend is intentionally simple and for manual checks

