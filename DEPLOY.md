# Deploy: Cloudflare Pages

Jimmy's Blog is a static Astro site. Production URL:

**https://personal-blog-8wd.pages.dev**

## Recommended Pages settings

| Setting          | Value                                      |
| ---------------- | ------------------------------------------ |
| Framework preset | **Astro** or **None**                      |
| Install command  | `npm install` (default; uses package-lock) |
| Build command    | `npm run build`                            |
| Build output dir | `dist`                                     |
| Root directory   | `/` (repo root)                            |
| Node.js version  | **22**                                     |

Repo includes `.npmrc` with `legacy-peer-deps=true` and a committed `package-lock.json` so Cloudflare’s default **npm** install works.

```text
Install command:  npm install
Build command:    npm run build
Build output:     dist
```

Environment variable:

```text
NODE_VERSION=22
```

### Optional: Bun on Cloudflare Pages

If you prefer Bun:

```text
Install command:  bun install
Build command:    bun run build
```

`package.json` `"build"` is `astro build`, so either package manager works.

## Environment variables

Configure under **Pages → your project → Settings → Environment variables** for **Production** (and Preview if you want).

| Name           | Required    | Notes                                                                                                                                           |
| -------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `GITHUB_TOKEN` | Optional    | Read-only personal access token (or fine-grained token with public repo read). Improves GitHub contribution heatmap reliability vs HTML scrape. |
| `SITE_URL`     | Optional    | Defaults from `src/config/site.toml` / `astro.config`. Set if the built site URL must differ from config.                                       |
| `SITE_BASE`    | Optional    | Only if hosting under a subpath (not needed for `*.pages.dev` root).                                                                            |
| `NODE_VERSION` | Recommended | `22`                                                                                                                                            |

### GITHUB_TOKEN tips

- Scope: public data only is enough for the public heatmap GraphQL query.
- Do **not** commit the token; use Pages secrets / env vars.
- Without the token, the heatmap may still work via scrape fallback, or show a graceful error message on the homepage.

Copy the variable name from `.env.example`:

```bash
# Optional: GitHub GraphQL (more reliable than HTML scrape for heatmap)
GITHUB_TOKEN=
```

## Deploy trigger

- Connect the GitHub repository to Cloudflare Pages.
- **Push to `main`** (or your production branch) triggers a new deploy.
- Preview branches can use the same install/build commands.

## Local parity check

```sh
bun install
bun test
bun run build
bun run preview
```

Open http://localhost:4321 (or the URL Astro prints) and verify:

- [ ] Home shows Jimmy branding + GitHub heatmap (or graceful error)
- [ ] Nav: Home, Blog, Projects, Media, About only (no Vibe)
- [ ] No search button (search disabled)
- [ ] No comment UI
- [ ] Blog empty (or drafts only)
- [ ] `/about` loads

## Why not `build:full` on Pages?

```json
"build": "astro build",
"build:full": "bun run fonts:ui && astro build && pagefind ..."
```

- **Search is disabled** on this site → Pagefind index is not required.
- **UI subset font** is already checked in under `public/fonts/` → no Python/FontTools on CI.
- `build:full` is for local polish when regenerating fonts or re-enabling search.

## Troubleshooting

| Symptom                            | What to try                                                                |
| ---------------------------------- | -------------------------------------------------------------------------- |
| Build fails on `fonts:ui` / Python | Ensure build command is `bun run build` (not `build:full`)                 |
| Heatmap empty / error              | Set `GITHUB_TOKEN` in Pages env; redeploy                                  |
| Wrong canonical URL                | Set `SITE_URL=https://personal-blog-8wd.pages.dev`                         |
| Bun not found                      | Use `npm install -g bun && bun install` install command, or npm path above |
| Node version errors                | Set `NODE_VERSION=22`                                                      |

## Related files

- `package.json` — scripts
- `astro.config.mjs` — `SITE_URL` / `SITE_BASE`
- `src/config/site.toml` — site identity and module flags
- `.env.example` — local env template
