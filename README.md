Vercel (hosting), Cloudflare (domain/CDN)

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

## Storage: Redis only

The running application uses Redis for **all** persistent data. It does not
need a PostgreSQL connection or `POSTGRESQL_URL`/`DATABASE_URL` at runtime.
Set `REDIS_URL` and `LIKES_SECRET_KEY` in local development and deployment.
Use a `rediss://` Redis URL when your provider requires TLS.

The shared client is `src/lib/redis.js`. Blog operations are in
`src/lib/blogs.js`, while likes, view counters, and threaded comments use
`src/lib/interactions.js`.

### Blog keys

| Key                    | Type   | Contents                                      |
| ---------------------- | ------ | --------------------------------------------- |
| `blogs`                | SET    | every `blogid`                                |
| `blog:{blogid}`        | HASH   | metadata and preview (body stored separately) |
| `blog:{blogid}:body`   | STRING | rendered HTML body                            |
| `blogs:by_date`        | ZSET   | `blogid` → date epoch ms                      |
| `blogs:by_words`       | ZSET   | `blogid` → word count                         |
| `blogs:by_type:{type}` | SET    | blogids carrying that tag                     |
| `blogs:types`          | SET    | every tag currently in use                    |

`blog:{blogid}` contains `blogid`, `title`, `date`, `type`, `word_count`,
`preview_image`, `preview_text`, `markdown_hash`, `created_at`, and `updated_at`.
The body is kept separately so list/archive/sitemap reads avoid loading full
HTML. Search fetches bodies as needed.

### Likes, views, and comments

| Key pattern                         | Type   | Contents                                      |
| ----------------------------------- | ------ | --------------------------------------------- |
| `blog:{blogid}:likes`               | SET    | IPs that liked a post                         |
| `blog:{blogid}:views`               | HASH   | individual view records (JSON values)         |
| `blog:{blogid}:views:daily:{date}`  | SET    | IPs that viewed that post on that UTC date    |
| `comments`                          | SET    | all comment UUIDs                             |
| `comments:by_blog:{blogid}`         | SET    | UUIDs belonging to a blog                     |
| `comment:{uuid}`                    | STRING | comment and threaded-reply data as JSON       |

### Scripts and PostgreSQL migration

- `npm run blog:import` reads repository Markdown and inserts, updates, or
  removes blog entries in Redis.
- `npm run data:migrate` copies the legacy PostgreSQL `blogs`, `blog_likes`,
  `blog_views`, and `comments` tables into Redis. It requires `REDIS_URL` and
  a temporary source connection string in `DATABASE_URL` (also accepts
  `POSTGRESQL_URL` or `POSTGRES_URL`). The migration is copy-only: it does not
  modify or drop the PostgreSQL tables. It verifies blog and comment counts.
  `pg` is retained as a development dependency solely for this migration
  utility; the deployed app does not import it or connect to PostgreSQL.

**Safe migration procedure:** first configure the Redis URL and source
`DATABASE_URL` in a local `.env` file (never commit it), install dependencies,
then run `npm run data:migrate`. Confirm the summary and inspect the site using
Redis. Only after confirming the migration, remove or shut down the old
PostgreSQL database and remove the temporary source URL from `.env`.

Do not copy database credentials into source files, commit them, or paste them
into chat. If a credential has been exposed, rotate it with its provider and
update the deployment environment before use.
