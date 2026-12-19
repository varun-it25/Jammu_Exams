# Jammu Archive

A calm, searchable archive of previous year question papers (PYQs) for colleges
affiliated with universities in Jammu and Kashmir. Students can browse by
college, filter papers by subject, semester, exam type, course category, and
year, preview papers in the browser, and download PDFs.

Built with **Next.js 16** (App Router, Cache Components), **React 19**,
**Tailwind CSS v4**, **MongoDB**, **Better Auth**, and **pdf.js**.

## Features

- **Public paper browser** — search colleges by name, code, or location, then
  filter papers with URL-synced filters (shareable links, browser back/forward).
- **In-browser preview** — render PDF pages client-side with `pdfjs-dist`, page
  through results, and download the original file.
- **Accounts** — email/password sign up and sign in via Better Auth, with a
  personal dashboard for regular users.
- **Admin dashboard** — analytics (papers, downloads, views by university,
  college, subject, year, type, semester) plus CRUD for universities, colleges,
  subjects, papers, and user management. All admin pages and mutation/analytics
  API routes are role-guarded server-side.
- **Design system** — warm paper surfaces, ink typography, a single primary
  blue for actions, and a decorative sticker palette, with automatic dark-mode
  variables. See `DESIGN.md`.
- **Resilient UX** — loading skeletons, empty/error states, a 404 page, an error
  boundary with retry, and keyboard-dismissable preview modal.

## Getting started

### 1. Prerequisites

- Node.js 20+ and npm
- A MongoDB instance (local or MongoDB Atlas)
- Optional: a Cloudinary unsigned upload preset for image uploads

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. The app fails fast at import time if missing. |
| `MONGODB_DB_NAME` | Recommended | Database name for papers and auth collections. |
| `BETTER_AUTH_SECRET` | Yes (production) | Signing secret for sessions. Generate with `npx @better-auth/cli secret`. |
| `BETTER_AUTH_URL` | Recommended | Public origin of the app for Better Auth callbacks/cookies. |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical URL used in metadata/open graph tags. |
| `NEXT_PUBLIC_API_BASE_URL` | Optional | API origin for client fetches. Leave empty for same-origin. |
| `API_BASE_URL` | Optional | Server-side API origin fallback. |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud for admin image uploads. |
| `CLOUDINARY_UPLOAD_PRESET` | Optional | Unsigned upload preset used by the uploader widget. |

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

An admin account is a regular user whose `role` field is set to `"admin"` in
the `user` collection (create the account through `/auth/signup`, then update
the document in MongoDB).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server with Turbopack. |
| `npm run build` | Production build (requires the environment variables above). |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint. |
| `npx tsc --noEmit` | Type-check the project. |

## Routes

### Pages

| Route | Description |
| --- | --- |
| `/` | Landing page with hero, features, and how it works. |
| `/about`, `/faq` | Project information and common questions. |
| `/pyq` | College directory / search. |
| `/pyq/[collegeCode]` | Question papers for a college with filters and preview modal. |
| `/auth/signin`, `/auth/signup` | Authentication. |
| `/user`, `/user/profile` | Regular user dashboard. |
| `/admin` | Admin analytics overview. |
| `/admin/universities`, `/admin/colleges`, `/admin/subjects`, `/admin/pyqs`, `/admin/users` | Admin management. |

### API

- `GET /api/papers`, `GET /api/papers/college/[collegeCode]`, `GET /api/papers/[paperId]`
- `POST /api/papers/create`, `PUT/PATCH/DELETE /api/papers/[paperId]`
- `GET /api/colleges`, `POST /api/colleges/create`, `PATCH/DELETE /api/colleges/[collegeId]`
- `GET /api/universities`, `POST /api/universities/create`, `PATCH/DELETE /api/universities/[universityId]`
- `GET /api/subjects`, `POST /api/subjects/create`, `PATCH/DELETE /api/subjects/[subjectId]`
- `GET /api/analytics/papers`, `/api/analytics/downloads`, `/api/analytics/views`
- `GET /api/admin/users`
- `/api/auth/[...all]` — Better Auth handler

Admin mutations and analytics/user endpoints call `requireAdmin()` from
`src/lib/api-auth.ts` and return `401`/`403` when unauthenticated or not an
admin.

## Project structure

```
src/
  app/
    (dashboard)/      # Authenticated dashboard routes (admin + user)
    api/              # Route handlers (public reads, admin-guarded writes)
    auth/             # Sign in / sign up pages
    about/, faq/, pyq/
    components/       # Navbar, footer, cards, modals, skeletons, admin UIs
    hooks/            # Client data hooks (colleges, papers)
    services/         # Fetch wrappers for the API
    types/            # Shared TypeScript types
    globals.css       # Tailwind v4 theme tokens + light/dark variables
    layout.tsx        # Root layout, fonts, metadata
    page.tsx          # Landing page
    error.tsx         # Route error boundary
    not-found.tsx     # 404 page
  lib/
    auth.ts           # Better Auth server config (Mongo adapter)
    auth-client.ts    # Better Auth browser client
    api-auth.ts       # requireAdmin() guard
    db.ts             # MongoDB client singleton
```

## Notes

- **Next.js 16 specifics**: the project uses `cacheComponents` and
  `partialPrefetching`. Server components that read request headers (e.g. auth
  sessions) opt out with `export const instant = false`; client components that
  read `useSearchParams` are wrapped in `<Suspense>`.
- **Database indexes**: for production use, add indexes on `papers.col_code`,
  `papers.sub_code`, `papers.acd_year`, and `colleges.code`.
- **PDF preview** uses `pdfjs-dist` v6 and loads the worker from the bundled
  `pdf.worker.min.mjs` via `import.meta.url`.
