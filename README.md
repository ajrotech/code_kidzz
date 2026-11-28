# KIDEX

KIDEX offers live Scratch, AI, and robotics classes for ages 6–16. Parents and schools can submit requests without signing in. Staff use Google sign-in at `/admin` to follow up, record quotes, and manage confirmed students.

## Supabase PostgreSQL and Google sign-in

Use Node.js 24 and a dedicated Supabase project. The Prisma migration creates the private `kidex` schema. Leave it out of Supabase's exposed schemas. KIDEX reads and writes its tables through server-side PostgreSQL connections.

1. In Google Cloud, create a Web application OAuth client. Set its authorized redirect URI to the Google callback URL shown by Supabase in **Authentication → Sign In / Providers → Google**, typically `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Enable Google in Supabase and store the Google client ID and secret there. Set the Supabase Auth Site URL to `https://code-kidz.vercel.app` and add `https://code-kidz.vercel.app/api/auth/google` as an allowed redirect. Add the exact development callback separately when testing a non-production Supabase project. If the Google OAuth app is in Testing, add the staff accounts as test users.
3. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `APP_ORIGIN=https://code-kidz.vercel.app`, and the PostgreSQL `DATABASE_URL` in the Vercel production environment. Use the Supabase transaction pooler for runtime, with TLS certificate verification. Store the database URL as a sensitive server-only variable. The Google client secret stays in Supabase.
4. Use Supabase's direct or session-pooler URL for `DIRECT_URL` in the migration environment. Run `npm run db:deploy` against that database. Use a separate privileged credential for migrations and a runtime role limited to the `kidex` schema. If the chosen database already contains KIDEX tables, review its schema and migration history before applying the initial migration.
5. Run `npm run staff:create` with `KIDEX_STAFF_NAME` and the staff member's exact Google account email in `KIDEX_STAFF_EMAIL`. The role defaults to `ADMIN`. Set `KIDEX_STAFF_ROLE=TUTOR` for read-only access to student progress. The first successful login binds the authorized staff entry to its Supabase identity. Provision accounts before testing Google sign-in.
6. Configure any verified public `VITE_CONTACT_*` details, deploy, then verify a test trial from one browser and a staff sign-in and follow-up from another. Remove the test record before enabling real submissions.

Do not copy production credentials into source control or chat. Keep production and preview databases and OAuth redirects separate.

## Existing KIDEX production project

The dedicated Supabase project is `zljrfidlbgoigvybfitp`. Its migration history contains `kidex_initial_schema` and `kidex_runtime_permissions`. The initial Prisma SQL is already applied there. If using Prisma for future migrations against this project, baseline it with `npx prisma migrate resolve --applied 20261129000000_initial` using the direct or session-pooler migration connection.

Vercel production already has `APP_ORIGIN`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`. To finish connecting the database, enable login on the existing `kidex_runtime` role and assign a strong unique password in Supabase. In the Supabase **Connect** panel, choose the transaction pooler and use `kidex_runtime.<project-ref>` as its username. Set the resulting connection string as the sensitive production `DATABASE_URL` in Vercel. URL-encode the password in the connection string. The role has no superuser privileges and only has app-table permissions.

The Google OAuth Web application's authorized redirect URI is `https://zljrfidlbgoigvybfitp.supabase.co/auth/v1/callback`. In Supabase URL Configuration, allow `https://code-kidz.vercel.app/api/auth/google` as the KIDEX redirect. Store the Google OAuth client secret only in the Supabase Google provider settings.

## Local development

Copy `.env.example` to `.env` and fill in the database and OAuth variables for a test project. Use `npm run dev` for frontend-only work, or `vercel dev` to serve the API with the frontend.

```sh
npm ci
npm run db:generate
npm run db:deploy
npm test
npm run build
```

The previous browser-only dashboard does not transfer records to PostgreSQL automatically. Export records you intend to retain before switching. The old scheduling, resources, and notifications screens remain available as a development demo at `/internal/local-demo` with `VITE_ENABLE_LOCAL_DEMO=true`.

The staff workspace tracks quotes manually. Online payments and automated messages still need providers. Confirm the public privacy notice and retention policy before collecting real family data. Periodically remove expired entries from `kidex."RequestLimit"` and `kidex."StaffSession"`.
