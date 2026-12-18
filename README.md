# Healthcare Tracker

A full-stack healthcare management application built with Next.js 15, React 19, Prisma, and NextAuth v5.

## Features

- **Authentication**: Email/password credentials-based auth with JWT sessions
- **Role-Based Access**: Three user roles — User, Doctor, and Admin
- **User Dashboard**: Health checks, activity charts, calendar, and appointment management
- **Doctor Dashboard**: Patient appointments, stats, and appointment management
- **Admin Panel**: User management with record retention safeguards
- **Appointments**: Book, view, cancel and manage appointments by role
- **Health Checks**: Track health metrics with progress indicators
- **Responsive Design**: Mobile-friendly with collapsible sidebar

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| ORM | Prisma 6 |
| Database | PostgreSQL |
| Authentication | NextAuth.js v5 (beta) |
| Styling | Plain CSS with CSS custom properties |
| Icons | react-icons |

## Getting Started

### Local development

Use Node.js 24, npm and a running PostgreSQL server. Create a database owned by your local PostgreSQL role.

```bash
createdb healthcare_tracker
cp .env.example .env
openssl rand -base64 32
```

Set `AUTH_SECRET` in `.env` to the generated value. Adjust `DATABASE_URL` for your PostgreSQL user, password and port. Set `AUTH_URL` to the origin where you run the app.

```bash
npm ci
npm run db:migrate
npm run dev
```

Register at `/register`. An administrator can add doctors at `/admin`. For a fresh deployment, use Prisma Studio locally to promote your initial user to admin and sign in again.

### Existing databases

Back up the database and compare its schema to `prisma/migrations/0001_baseline/migration.sql`. For a matching database previously created with `db push`, run `npx prisma migrate resolve --applied 0001_baseline` once before `npm run db:migrate`. Resolve any schema differences first. Fresh databases use both migrations automatically.

The second migration keeps the UTC calendar date of each appointment. Start and end times are local clinic clock times. Orphaned doctor IDs are cleared while names are retained. Historical name-only bookings require explicit doctor assignment. Existing sessions require a new sign-in. Remove or rotate any prior public demo credentials before deployment.

### Disposable demo

Create a separate local database with `createdb healthcare_demo`. Point `DATABASE_URL` to that database on localhost with no query string. Run `npm run db:migrate`, then set `ALLOW_DEMO_SEED=yes` and a private `DEMO_PASSWORD` in your local environment. Run `npm run db:seed` and clear both variables afterwards. The seed skips databases containing users. Demo logins are `admin@example.test`, `doctor@example.test` and `user@example.test`.

### Record access

- Patients can edit scheduled appointments, cancel them and delete cancelled visits. Assigned doctors can complete or cancel scheduled visits. Completed records are retained.
- Accounts linked to appointments or health checks cannot be deleted. Resolve scheduled visits before removing a doctor role.
- Role and password changes revoke existing sessions. New passwords require at least 12 characters and at most 72 UTF-8 bytes. Each email has a 15-minute limit of 10 login attempts and 5 registration attempts.
- The audit table records actor, action, target and timestamp for account administration, appointment changes and health record changes.

### Checks

Run `npm run lint`, `npm run typecheck`, `npm run build` and `npm test`. To include HTTP integration tests, set `TEST_DATABASE_URL` to a disposable local PostgreSQL database with schema creation privileges. Tests start the built app on port 3157 and create and remove a unique test schema. CI runs the full suite using PostgreSQL.

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   ├── dashboard/         # User dashboard
│   ├── doctor/            # Doctor dashboard
│   ├── admin/             # Admin panel
│   ├── login/             # Login page
│   ├── register/          # Registration page
│   └── profile/           # User profile
├── components/            # React components
├── lib/                   # Utility functions
└── types/                 # TypeScript type definitions
prisma/
├── schema.prisma         # Database schema
└── seed.ts               # Database seeder
```


