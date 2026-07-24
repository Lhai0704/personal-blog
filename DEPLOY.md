# Deploy: Cloudflare Pages

Jimmy's Blog is a static Astro site. Production URL:

**https://personal-blog-8wd.pages.dev**

## Recommended Pages settings

| Setting          | Value                 |
| ---------------- | --------------------- |
| Framework preset | **Astro** or **None** |
| Install command  | `bun install`         |
| Build command    | `bun run build`       |
| Build output dir | `dist`                |
| Root directory   | `/` (repo root)       |
| Node.js version  | **22**                |

### Enable Bun on Cloudflare Pages

Cloudflare Pages supports Bun. In the project **Settings → Environment variables** (or Build configuration), ensure Bun is used for install/build. Typical setup:

```text
Install command:  bun install
Build command:    bun run build
Build output:     dist
```

Set environment variable (if required by your Pages version):

```text
NODE_VERSION=22
```

Some accounts also use:

```text
BUN_VERSION=1.2.x
```

(adjust to a current stable Bun if the dashboard documents it).

### If Bun is not available on the builder

Prefer fixing Bun on Pages. Fallbacks:

1. **Install Bun then use it**

   ```text
   Install command: npm install -g bun && bun install
   Build command:   bun run build
   ```

2. **npm only** (generate a lockfile first if needed)
   ```sh
   # local once, if you need package-lock.json
   npm install --package-lock-only
   ```
   ```text
   Install command: npm ci
   Build command:   npm run build
   ```

`package.json` `"build"` is `astro build`, so npm and bun both work for the production path.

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
