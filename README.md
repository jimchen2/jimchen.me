Vercel, (Domain/CDN) Cloudflare

## CSS and themes

The original preference for natural link styling, instant state changes, sharp
edges, and system typography is a design direction, not a rule for every theme.
Themes can use their own link treatments, hover effects, transitions, rounded
corners, and font stacks. Keep links recognizable and keyboard focus visible.
Respect reduced-motion preferences when adding motion.

- Theme overrides live in `src/layout/themes/`: shared picker styles in
  `picker.css` and theme-specific styles in `brutalist.css` and `telegram.css`.
  Scope theme overrides under `html[data-theme="…"]` and keep a theme's tokens
  and component overrides in its own file.
- `src/pages/_app.js` imports these styles after Bootstrap, in cascade order;
  preserve that order when reorganizing them. Light uses the site's base
  styles; dark uses DarkReader plus the picker overrides in `picker.css`.
- Component and page base styles remain with their components (including CSS
  modules and embedded styles). Put new theme-specific overrides in the theme
  files rather than scattering them through components. The theme selection
  and persistence logic lives in `src/layout/theme.js`.

## Schema

### blogs (Redis)

Blogs are stored **only in Redis** (connection via `REDIS_URL`). The client
lives in `src/lib/redis.js`; all reads/writes go through `src/lib/blogs.js`.
Likes, views and comments remain in PostgreSQL (below).

**Keys:**

| Key                      | Type   | Contents                                        |
| ------------------------ | ------ | ----------------------------------------------- |
| `blogs`                  | SET    | every `blogid`                                  |
| `blog:{blogid}`          | HASH   | blog metadata (no body)                         |
| `blog:{blogid}:body`     | STRING | rendered HTML body                              |
| `blogs:by_date`          | ZSET   | `blogid` → date epoch ms (`0` if undated)       |
| `blogs:by_words`         | ZSET   | `blogid` → word count                           |
| `blogs:by_type:{type}`   | SET    | `blogid`s carrying that tag                     |
| `blogs:types`            | SET    | every tag currently in use                      |

**`blog:{blogid}` hash fields:**

| Field           | Format                                     |
| --------------- | ------------------------------------------ |
| `blogid`        | string (identity — there is no serial id)  |
| `title`         | string                                     |
| `date`          | ISO-8601 string or `""` (9999 = "current") |
| `type`          | JSON array string, e.g. `["ml","systems"]` |
| `word_count`    | integer as string                          |
| `preview_image` | string                                     |
| `preview_text`  | string (~35-word excerpt)                  |
| `markdown_hash` | sha256 hex (drives skip/update on import)  |
| `created_at`    | ISO-8601 string                            |
| `updated_at`    | ISO-8601 string                            |

The `body` lives in its own key so list/archive/sitemap reads never fetch
full HTML. Search fetches all bodies in one pipeline and scans in memory.

**Scripts:**

- `npm run blog:import` (`scripts/import-blogs.js`) — walks the repo for
  markdown files and inserts/updates/deletes Redis posts by `markdown_hash`
  (same behavior as the original Postgres import script).
- `npm run blog:migrate` (`scripts/migrate-postgres-to-redis.js`) — one-time
  copy of the existing Postgres `blogs` table into Redis (preserves
  `created_at`/`updated_at`, verifies counts). The Postgres `blogs` table is
  left untouched as a backup; drop it yourself once you're confident.

### blog_likes

| Column     | Type                        | Collation | Nullable | Default                                |
| ---------- | --------------------------- | --------- | -------- | -------------------------------------- |
| id         | integer                     |           | not null | nextval('blog_likes_id_seq'::regclass) |
| blogid     | character varying(36)       |           | not null |                                        |
| user_ip    | inet                        |           |          |                                        |
| created_at | timestamp without time zone |           |          | CURRENT_TIMESTAMP                      |

**Indexes:**

- `blog_likes_pkey` PRIMARY KEY, btree (id)
- `blog_likes_blogid_ip` UNIQUE CONSTRAINT, btree (blogid, user_ip)

**Foreign Keys:**

- `blogid` → blogs(blogid) ON DELETE CASCADE

### blog_views

| Column    | Type                        | Collation | Nullable | Default                                |
| --------- | --------------------------- | --------- | -------- | -------------------------------------- |
| id        | integer                     |           | not null | nextval('blog_views_id_seq'::regclass) |
| blogid    | character varying(36)       |           | not null |                                        |
| user_ip   | inet                        |           |          |                                        |
| referrer  | text                        |           |          |                                        |
| viewed_at | timestamp without time zone |           |          | CURRENT_TIMESTAMP                      |

**Indexes:**

- `blog_views_pkey` PRIMARY KEY, btree (id)
- `blog_views_blogid_idx` btree (blogid)
- `idx_blog_views_check` btree (blogid, user_ip, (viewed_at::date))

**Foreign Keys:**

- `blogid` → blogs(blogid) ON DELETE CASCADE

### comment

| Column     | Type                        | Collation | Nullable | Default           |
| ---------- | --------------------------- | --------- | -------- | ----------------- |
| uuid       | text                        |           | not null |                   |
| user_name  | text                        |           |          |                   |
| text       | text                        |           |          |                   |
| blog_id    | text                        |           |          |                   |
| uppointer  | text[]                      |           |          | '{}'::text[]      |
| date       | timestamp without time zone |           |          | CURRENT_TIMESTAMP |
| updated_at | timestamp without time zone |           |          | CURRENT_TIMESTAMP |

**Indexes:**

- "comments_pkey" PRIMARY KEY, btree (uuid)
