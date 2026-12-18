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

The running application uses Redis for **all** persistent data. Set
`REDIS_URL` and `LIKES_SECRET_KEY` in local development and deployment.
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
`preview_image`, `preview_text`, `markdown_hash`, `unlisted`, `created_at`, and
`updated_at`.
The body is kept separately so list/archive/sitemap reads avoid loading full
HTML. Search fetches bodies as needed.

### Unlisted posts

A dot-prefixed Markdown filename (such as `.Weight-Loss.md`) or `unlisted: true`
in frontmatter marks a post as unlisted. The importer skips hidden directories
and strips leading dots from the post title. Posts still need a frontmatter ID.

Unlisted posts remain public by direct URL and appear in `/archive`, including its
tag counts. They are excluded from the home page, its search and tag counts,
RSS, and the sitemap. Their post pages emit `noindex, follow`.

### Likes, views, and comments

| Key pattern                         | Type   | Contents                                      |
| ----------------------------------- | ------ | --------------------------------------------- |
| `blog:{blogid}:likes`               | SET    | IPs that liked a post                         |
| `blog:{blogid}:views`               | HASH   | individual view records (JSON values)         |
| `blog:{blogid}:views:daily:{date}`  | SET    | IPs that viewed that post on that UTC date    |
| `comments`                          | SET    | all comment UUIDs                             |
| `comments:by_blog:{blogid}`         | SET    | UUIDs belonging to a blog                     |
| `comment:{uuid}`                    | STRING | comment and threaded-reply data as JSON       |

### Scripts

- `npm run blog:import` reads repository Markdown and inserts, updates, or
  removes blog entries in Redis.
