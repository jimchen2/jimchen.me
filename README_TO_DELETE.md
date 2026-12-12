# Temporary guide: PostgreSQL → Redis migration

This is a temporary, step-by-step runbook for moving the site's existing
PostgreSQL data to Redis. Delete this file after the migration is complete and
the old database has been safely decommissioned. The maintained storage notes
are in `README.md`.

> **Credential warning:** PostgreSQL and Redis credentials were shared in chat.
> Treat every credential shared there as compromised. Rotate the PostgreSQL
> password and the Redis credentials with their providers, then use only the
> replacement values. Do not add connection strings or passwords to this file,
> source code, Git, screenshots, or chat.

## What moves

The one-time script reads these PostgreSQL tables and copies their data to
Redis:

- `blogs` — post metadata and HTML body
- `blog_likes` — each post's liked-IP set
- `blog_views` — individual view records and per-day deduplication sets
- `comments` — comment records and threaded reply pointers

The running application has been changed to use Redis for all four. It no
longer needs a PostgreSQL connection at runtime. PostgreSQL is not modified by
the migration script, and the script does **not** drop or delete the source
database.

## Before starting

1. Rotate the PostgreSQL and Redis credentials that were shared, then confirm
   the replacement credentials work with your providers.
2. Take or confirm a restorable PostgreSQL backup using your provider's backup
   tools. Do not rely on the migration script as a backup.
3. Confirm that the Redis instance/database in `REDIS_URL` is the one the site
   should use. The migration updates blog records from PostgreSQL, removes
   Redis blog entries absent from PostgreSQL, replaces migrated likes and
   views for those blogs, and replaces the comments index/data it knows about.
   Do not point this at a Redis database containing unrelated applications'
   keys.
4. Install the project dependencies from the repository root:

   ```sh
   npm install
   ```

## Configure the one-time migration

The script uses `dotenv` to read `.env` from the repository root. `.env` is
ignored by Git. Copy the template and edit the local file:

```sh
cp .env.example .env
```

Set these values in `.env`, using the **newly rotated** credentials. Keep the
PostgreSQL value private and temporary; use the source connection string from
your PostgreSQL provider, with its SSL option intact. Use `rediss://` for a
Redis provider that requires TLS.

```dotenv
DATABASE_URL=postgresql://<user>:<password>@<postgres-host>/<database>?sslmode=require
REDIS_URL=rediss://<user>:<password>@<redis-host>:<port>
LIKES_SECRET_KEY=<long-random-application-secret>
```

Do not paste literal credential values into this guide or commit `.env`. The
migration accepts `POSTGRESQL_URL` and `POSTGRES_URL` as aliases for
`DATABASE_URL`, but prefer `DATABASE_URL` for this run.

## Run the migration

From the repository root, run:

```sh
npm run data:migrate
```

The compatibility alias `npm run blog:migrate` invokes the same script. The
migration reads the source tables, writes the Redis data, and prints the row
counts for blogs, likes, views, and comments. It verifies the blog ID, like,
view, and comment counts before reporting success. It is safe to rerun against
the same source and target if a previous run failed partway through, but inspect
the target and the printed output before rerunning against a Redis database
that may have received new production activity.

The migration utility needs the `pg` package, which is retained as a
**development-only** dependency. It is not imported by the running application.

## Verify before removing PostgreSQL

1. Require the migration command to finish successfully and record its summary.
2. Run a production build:

   ```sh
   npm run build
   ```
3. Deploy with the new `REDIS_URL` and `LIKES_SECRET_KEY` configured in the
   hosting provider. Do **not** configure `DATABASE_URL` in the running app.
4. Test representative existing posts, likes, daily view counts, comments, and
   comment replies in the site. Confirm APIs work after a fresh deploy/restart.
5. Keep PostgreSQL available until the application has been verified and you
   are satisfied the provider backup is restorable.

## Finish and decommission

After successful verification:

1. Remove `DATABASE_URL` (and any old `POSTGRESQL_URL` / `POSTGRES_URL`) from
   local files and deployment settings. The site needs only Redis at runtime.
2. Remove the PostgreSQL database or cancel its service using the provider's
   own dashboard only after confirming you no longer need it and the backup is
   safe. This repository's migration script intentionally does not do this.
3. Revoke any remaining old PostgreSQL and Redis credentials. Ensure the app's
   configured Redis URL is the rotated one.
4. Delete this temporary `README_TO_DELETE.md` runbook if it is no longer
   needed.
