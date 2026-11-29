Vercel, (Domain/CDN) Cloudflare

## CSS and themes

The original preference for natural link styling, instant state changes, sharp
edges, and system typography is a design direction, not a rule for every theme.
Themes can use their own link treatments, hover effects, transitions, rounded
corners, and font stacks. Keep links recognizable and keyboard focus visible.
Respect reduced-motion preferences when adding motion.

- Theme overrides live in `src/layout/themes/`: shared picker styles in
  `picker.css` and theme-specific styles in `brutalist.css`, `telegram.css`,
  `doomer.css`, and `dnipro.css` (with Dnipro's theme-scoped backdrop and
  Kobzar literary plaques in `DniproCanvas.js` and `DniproKobzarPlaque.js`).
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

### blogs

| Column        | Type                        | Collation | Nullable | Default                           |
| ------------- | --------------------------- | --------- | -------- | --------------------------------- |
| id            | integer                     |           | not null | nextval('blogs_id_seq'::regclass) |
| blogid        | character varying(36)       |           | not null |                                   |
| title         | text                        |           | not null |                                   |
| date          | timestamp without time zone |           |          |                                   |
| type          | text[]                      |           |          |                                   |
| body          | text                        |           |          |                                   |
| word_count    | integer                     |           |          |                                   |
| created_at    | timestamp without time zone |           |          | CURRENT_TIMESTAMP                 |
| updated_at    | timestamp without time zone |           |          | CURRENT_TIMESTAMP                 |
| preview_image | text                        |           |          |                                   |
| preview_text  | text                        |           |          |                                   |
| markdown_hash | character varying(64)       |           |          |                                   |

**Indexes:**

- `blogs_pkey` PRIMARY KEY, btree (id)
- `blogs_blogid_key` UNIQUE CONSTRAINT, btree (blogid)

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
