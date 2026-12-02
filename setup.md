# Backend Setup — Module 2 (Resume Builder & ATS Checker)
**Version for a native PostgreSQL install (no Docker)**

## Steps 1–3 (you've already done these)

1. `nest new backend` and `cd backend`
2. Installed dependencies (Prisma, JWT/passport, bcrypt, class-validator, multer, pdf-parse, mammoth)
3. `npx prisma init`

### One check before continuing: Prisma version
Newer Prisma (v7+) changed the config format (`prisma.config.ts`, no `url` inside `schema.prisma`), which does not match the provided `schema.prisma`. Pin to v6 so the schema works as written:

```bash
npm uninstall prisma @prisma/client
npm install -D prisma@6
npm install @prisma/client@6
```

Check with `npx prisma -v` — it should show 6.x. If `npx prisma init` already generated a `prisma.config.ts` file, delete it.

---

## Step 4 — Create the database in your local PostgreSQL

Pick ONE method.

**Option A — pgAdmin (GUI)**
1. Open pgAdmin and connect to your server (the password you set during install).
2. Right-click **Databases → Create → Database**.
3. Name: `resume_ats` → Save.

**Option B — psql (terminal)**

Windows: open **SQL Shell (psql)** from the Start menu and press Enter through the defaults (server, database, port, username `postgres`), then enter your password. On macOS/Linux: `psql -U postgres`.

```sql
CREATE DATABASE resume_ats;
\l          -- confirm resume_ats is in the list
\q
```

---

## Step 5 — Configure `.env`

In the `backend/` folder, put this in `.env` (replace `YOUR_PASSWORD` with the password you set during PostgreSQL install):

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/resume_ats?schema=public"

JWT_SECRET="replace-with-a-long-random-string"
JWT_EXPIRES_IN="1d"

PORT=3000
```

Notes:
- Default PostgreSQL port is `5432`. If you chose a different one during install, use that.
- If your password has special characters (`@ : / # ? %`), URL-encode them (e.g. `@` → `%40`), or the connection will fail.
- Make sure `.env` is listed in `.gitignore` (Nest's default `.gitignore` may not include it). Never commit it.

---

## Step 6 — Add the schema

Replace the contents of `backend/prisma/schema.prisma` with the provided `schema.prisma` file.

---

## Step 7 — Run the migration

```bash
npx prisma migrate dev --name init
npx prisma generate
```

This creates all 11 tables (`users` + the 10 from the spec) and generates the typed Prisma client. A new `prisma/migrations/` folder appears — commit it.

---

## Step 8 — Verify

```bash
npx prisma studio
```

Opens in the browser. Confirm these tables exist:
`users, resumes, resume_education, resume_experience, resume_projects, resume_skills, resume_certifications, resume_versions, ats_reports, ats_report_sections, ats_suggestions`

(Alternative: in pgAdmin, open resume_ats → Schemas → public → Tables.)

---

## Troubleshooting

| Error | Cause / fix |
|---|---|
| `P1000 Authentication failed` | Wrong password in `DATABASE_URL`, or special characters not URL-encoded |
| `P1001 Can't reach database server` | PostgreSQL service not running (Windows: `services.msc` → postgresql-x64-NN → Start), or wrong port |
| `P1003 Database does not exist` | Step 4 not done, or name in URL doesn't match `resume_ats` |
| `Environment variable not found: DATABASE_URL` | `.env` not in `backend/` root, or file saved with wrong name (e.g. `.env.txt`) |
| `datasource property url is no longer supported` | You're on Prisma 7+. Re-do the version pin above |
| `P3014` / shadow database error | Postgres user lacks CREATEDB permission. Use the `postgres` superuser in the URL |

---

### Note for your mentor
Since no Module 1 codebase was provided, the `users` model and JWT auth are **built fresh** to match the spec's conventions. If Module 1 exists elsewhere, its real `users` table/auth should replace these.