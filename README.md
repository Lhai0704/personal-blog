# Jimmy's Blog

Personal site built with [Astro](https://astro.build) + [Navfolio](https://github.com/navfolio), deployed on **Cloudflare Pages**.

- **Live site:** https://personal-blog-8wd.pages.dev
- **Stack:** Astro (static) · Bun · Tailwind · Navfolio theme modules
- **Author:** Jimmy (`Lhai0704`)

## Features (this site)

| Module   | Route       | Notes                                       |
| -------- | ----------- | ------------------------------------------- |
| Home     | `/`         | Profile, intro, GitHub contribution heatmap |
| Blog     | `/blog`     | Empty starter archive (add posts anytime)   |
| Projects | `/projects` | Project docs                                |
| Media    | `/media`    | Books / films / music                       |
| About    | `/about`    | About page                                  |

**Not enabled:** Vibe, site search (Pagefind), comments.

The homepage GitHub heatmap uses username **Lhai0704**. Set optional `GITHUB_TOKEN` for more reliable GraphQL fetches during build (see [DEPLOY.md](./DEPLOY.md)).

## Quick start

### Requirements

- [Bun](https://bun.sh) (preferred)
- Node.js **≥ 22.12** (engines field; also used by Cloudflare Pages)

```sh
bun install
bun run dev
```

### Commands

| Command              | Description                                     |
| -------------------- | ----------------------------------------------- |
| `bun install`        | Install dependencies                            |
| `bun run dev`        | Local dev server                                |
| `bun run build`      | Production build → `dist/` (Cloudflare default) |
| `bun run preview`    | Preview the `dist/` build                       |
| `bun test`           | Run unit tests                                  |
| `bun run build:full` | Optional: UI font subset + Pagefind index       |

`bun run build` is plain `astro build`. Pre-subset fonts already live under `public/fonts/`, so Python / FontTools are **not** required for deploys. Use `build:full` only when regenerating the UI font subset or re-enabling search.

### Create content

```sh
bun run post:new my-first-post
bun run project:new my-project
```

## Content & config paths

```text
src/config/site.toml     Site title, profile, nav, theme, comments/search flags
src/content/blog/        Blog posts (Markdown / MDX)
src/content/projects/    Project pages
src/content/media/       Media entries
src/content/about.mdx    About page
public/images/           Logos and static assets
```

Key site settings live in `src/config/site.toml`:

- `[config.site]` — title, description, URL
- `[config.profile]` — name, GitHub (`Lhai0704`), avatar, links
- `[[config.topNav.links]]` — Home, Blog, Projects, Media, About
- `[config.search]` — `enabled = false`
- `[config.comments]` — `enabled = false`
- `[config.home.githubHeatmap]` — contribution heatmap for `Lhai0704`

## Environment variables

Copy `.env.example` when developing locally:

```sh
cp .env.example .env
```

| Variable       | Required | Purpose                                              |
| -------------- | -------- | ---------------------------------------------------- |
| `GITHUB_TOKEN` | No       | GitHub GraphQL for contribution heatmap reliability  |
| `SITE_URL`     | No       | Override site URL at build time (see `astro.config`) |

Never commit real tokens. On Cloudflare Pages, set secrets under **Settings → Environment variables**.

## Deploy (Cloudflare Pages)

See **[DEPLOY.md](./DEPLOY.md)** for full dashboard settings.

Short version:

- **Install:** `bun install`
- **Build:** `bun run build`
- **Output:** `dist`
- **Node version:** 22
- Push to `main` triggers deploy → https://personal-blog-8wd.pages.dev

## Routes

```text
/                 Home dashboard + GitHub heatmap
/blog             Blog archive
/blog/[slug]      Post
/projects         Projects index
/projects/[slug]  Project detail
/media            Media shelf
/about            About
/rss.xml          RSS feed
```

## Optional: docs content source

For Navfolio docs-submodule preview (not used for this personal site deploy):

```sh
bun run docs:dev
bun run docs:build
```

## License

See [LICENSE](./LICENSE).
