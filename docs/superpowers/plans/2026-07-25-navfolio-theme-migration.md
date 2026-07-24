# Navfolio Theme Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current Astro blog with Navfolio (visual + structure), personalize as Jimmy's Blog, keep Blog/Projects/Media/About, and show a real GitHub contribution heatmap for `Lhai0704`.

**Architecture:** Swap the application tree for `dodolalorc/astro-navfolio@v1` inside the existing git remote / Cloudflare Pages project. Personalize via `src/config/site.toml` and minimal code patches: disable Vibe/search/comments in config + nav, clear demo content, replace `BlogHeatmap` with a build-time GraphQL-backed `GitHubHeatmap`. Adapt the production build so Cloudflare Pages can deploy `dist/`.

**Tech Stack:** Astro 7, Tailwind 4, Bun (preferred), `@navfolio/*` packages, GitHub GraphQL API, Cloudflare Pages static hosting.

**Spec:** `docs/superpowers/specs/2026-07-25-navfolio-theme-migration-design.md`

---

## File map (after migration)

| Path | Responsibility |
|---|---|
| `src/config/site.toml` | Site identity, nav, theme, comments/search flags, home cards |
| `navfolio.config.ts` | Enable `projects` + `media` modules; **omit** `vibe` |
| `src/pages/index.astro` | Dashboard; use `GitHubHeatmap` instead of `BlogHeatmap` |
| `src/utils/github-contributions.ts` | Fetch + normalize contribution calendar |
| `src/utils/github-contributions.test.ts` | Unit tests for level mapping / calendar shaping |
| `src/components/widgets/GitHubHeatmap.astro` | UI card styled like Navfolio heatmap |
| `src/i18n/zh-CN.json` (and en if needed) | Heatmap labels for GitHub (not “posts”) |
| `src/content/**` | About + empty/minimal blog/projects/media |
| `package.json` | Scripts; Cloudflare-friendly build variant |
| `README.md` / `DEPLOY.md` | Jimmy's Blog ops: write posts, `GITHUB_TOKEN` |
| `docs/superpowers/**` | Keep design/plan docs; never delete |

**Do not commit:** `.env` with tokens, `.superpowers/` brainstorm sessions (gitignored).

---

### Task 1: Replace application source with Navfolio v1

**Files:**
- Replace almost all project files except `.git`, `docs/superpowers/**`, and a temporary backup of design/plan if needed
- Preserve: `docs/superpowers/specs/2026-07-25-navfolio-theme-migration-design.md`, this plan file

- [ ] **Step 1: Confirm clean-enough git state**

Run:

```powershell
cd D:\Projects\personal-blog-cloudflare-pages
git status
git branch --show-current
```

Expected: on `main`; only expected local commits (design doc ok). Stash or commit any unrelated dirty files first.

- [ ] **Step 2: Snapshot design docs outside the wipe**

```powershell
$backup = "$env:TEMP\jimmy-blog-docs-backup"
New-Item -ItemType Directory -Force -Path $backup | Out-Null
Copy-Item -Recurse -Force docs\superpowers $backup\superpowers
```

- [ ] **Step 3: Clone Navfolio v1 into a sibling temp directory**

```powershell
$tmp = "$env:TEMP\astro-navfolio-v1"
if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
git clone --depth 1 --branch v1 https://github.com/dodolalorc/astro-navfolio.git $tmp
```

Expected: clone succeeds; `$tmp\package.json` exists with name `astro-navfolio`.

- [ ] **Step 4: Remove old application files from the repo root (keep git + docs backup restore path)**

Delete (do **not** delete `.git`):

```powershell
# From repo root — remove old Astro app pieces
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue `
  src, public, dist, node_modules, .astro, scripts, .husky, .vscode, .agents, `
  package.json, package-lock.json, bun.lock, astro.config.mjs, tsconfig.json, `
  ec.config.mjs, eslint.config.js, pagefind.yml, navfolio.config.ts, vercel.json, `
  .editorconfig, .npmrc, .nvmrc, .prettierignore, .prettierrc, .gitmodules, `
  AGENTS.md, AGENT.md, CLAUDE.md, README.md, DEPLOY.md, README.en.md
```

If some paths do not exist, ignore. **Keep** `docs\` if still present.

- [ ] **Step 5: Copy Navfolio files into the repo**

```powershell
$tmp = "$env:TEMP\astro-navfolio-v1"
$root = "D:\Projects\personal-blog-cloudflare-pages"
robocopy $tmp $root /E /XD .git /NFL /NDL /NJH /NJS /nc /ns /np
# Restore design/plan docs
$backup = "$env:TEMP\jimmy-blog-docs-backup"
New-Item -ItemType Directory -Force -Path "$root\docs\superpowers" | Out-Null
Copy-Item -Recurse -Force "$backup\superpowers\*" "$root\docs\superpowers\"
```

- [ ] **Step 6: Ensure `.gitignore` includes secrets and brainstorm**

Merge into `.gitignore` (create if missing) at least:

```gitignore
node_modules/
dist/
.astro/
.env
.env.*
!.env.example
.superpowers/
.venv/
```

- [ ] **Step 7: Commit the base template drop**

```powershell
git add -A
git status
git commit -m "chore: replace app with astro-navfolio v1 base"
```

Expected: large commit; `docs/superpowers/**` still present.

---

### Task 2: Install dependencies and smoke-run dev/build

**Files:**
- Local only: `node_modules/`, lockfile
- Possibly modify: `package.json` scripts if fonts build blocks CI later (prefer later task)

- [ ] **Step 1: Check tooling**

```powershell
node -v
bun -v
```

Expected: Node `>=22.12.0`. If Bun missing, install Bun (https://bun.sh) or use documented fallback after evaluating `npm install` against `github:` deps.

- [ ] **Step 2: Install**

```powershell
cd D:\Projects\personal-blog-cloudflare-pages
bun install
```

Expected: exit 0. If husky prepare fails on Windows, set `"prepare": "node -e \"process.exit(0)\""` temporarily or `bun install --ignore-scripts` then install once scripts fixed.

- [ ] **Step 3: Dev server smoke**

```powershell
bun run dev
```

Open the printed localhost URL. Expected: Navfolio demo homepage loads (still demo content).

Stop the server after smoke check.

- [ ] **Step 4: Production build smoke (note font deps)**

```powershell
bun run build
```

If build fails on Python/FontTools (`fonts:ui`):

1. Create venv and install fonttools (per upstream README), **or**
2. Temporarily change build script to skip fonts:

```json
"build": "astro build",
"build:full": "bun run fonts:ui && astro build && pagefind --site dist --output-subdir pagefind --root-selector main --exclude-selectors \"[data-pagefind-ignore]\""
```

Prefer making `build` Cloudflare-safe in Task 7; for local smoke, either path is fine as long as `astro build` succeeds.

- [ ] **Step 5: Commit lockfile / script fixes only if changed**

```powershell
git add package.json bun.lock .gitignore
git commit -m "chore: install navfolio deps and stabilize install/build"
```

Skip commit if nothing changed.

---

### Task 3: Personalize site identity and home copy

**Files:**
- Modify: `src/config/site.toml`
- Modify: `src/content/about.mdx` (or whatever about content path upstream uses — locate with search)

- [ ] **Step 1: Locate about content path**

```powershell
Get-ChildItem -Recurse -Path src -Filter "about*" | Select-Object FullName
```

- [ ] **Step 2: Edit `src/config/site.toml` identity blocks**

Set at minimum (adjust surrounding keys to match schema; do not invent invalid keys — if Zod fails on build, fix field names to match `src/content.config.ts`):

```toml
[config.site]
title = "Jimmy's Blog"
description = "Jimmy 的个人博客：笔记、项目与日常记录。"
pageTitle = "Jimmy's Blog"
pageDescription = "Jimmy 的个人发布空间。"
url = "https://personal-blog-8wd.pages.dev"
repository = "https://github.com/Lhai0704"
footerNote = "Built with Astro + Navfolio."

[config.theme]
palette = "green-soft"
lang = "zh-CN"

[config.comments]
enabled = false
provider = "none"
show_on_posts = false

[config.search]
enabled = false

[config.profile]
name = "Jimmy"
handle = "@Lhai0704"
role = "Developer"
website = "https://personal-blog-8wd.pages.dev/"
github = "https://github.com/Lhai0704"
avatar = "/images/logo-thin.webp"
```

Top nav (remove Vibe; keep Media/Projects):

```toml
[[config.topNav.links]]
label = "Home"
href = "/"

[[config.topNav.links]]
label = "Blog"
href = "/blog"

[[config.topNav.links]]
label = "Projects"
module = "projects"

[[config.topNav.links]]
label = "Media"
module = "media"

[[config.topNav.links]]
label = "About"
href = "/about"
```

Home intro / quote / links / navigation / doing: rewrite for Jimmy in Chinese or short bilingual text. Keep GitHub + RSS links; clear unused social tooltips so they hide per template rules.

Home latest section can keep heatmap weeks config (used by our GitHub heatmap later):

```toml
[config.home.latest]
count = 1
heatmapWeeks = 24
showHeatmapLatest = false
excludeDraft = true
```

- [ ] **Step 3: Rewrite About page body** briefly for Jimmy + link to GitHub.

- [ ] **Step 4: Verify config loads**

```powershell
bun run build
```

Expected: no Zod/site config validation errors.

- [ ] **Step 5: Commit**

```powershell
git add src/config/site.toml src/content
git commit -m "feat: personalize site as Jimmy's Blog"
```

---

### Task 4: Disable Vibe module; keep Projects + Media

**Files:**
- Modify: `navfolio.config.ts`
- Modify: `src/config/site.toml` (nav already without Vibe)

- [ ] **Step 1: Update module registration**

Replace `navfolio.config.ts` modules list with:

```ts
import { mediaModule, pages, projectsModule } from '@navfolio/pages';
import { markdownPlugin } from '@navfolio/plugin-markdown';

import { defineNavfolioConfig } from './src/plugins/config';

export default defineNavfolioConfig({
  modules: [projectsModule(), mediaModule()],
  plugins: [
    markdownPlugin({
      expressiveCode: true,
      layouts: true,
      math: {
        enabled: true,
      },
      mermaid: true,
      responsiveTables: true,
    }),
    pages(),
  ],
});
```

- [ ] **Step 2: Remove or leave vibe content directory**

If `src/content/vibe` exists and build fails without it, keep empty collection sources required by schema; if vibe is fully modular and gone when module omitted, delete vibe content and nav entries.

- [ ] **Step 3: Build and check routes**

```powershell
bun run build
```

Expected: `/projects` and `/media` routes exist if modules register pages; `/vibe` should not be in active nav. If `/vibe` still generates, ensure no topNav entry and no module registration.

- [ ] **Step 4: Commit**

```powershell
git add navfolio.config.ts src/config/site.toml src/content
git commit -m "feat: enable projects/media only; drop vibe module"
```

---

### Task 5: Clear demo blog/project/media content

**Files:**
- Delete demo posts under content collections
- Keep schema-valid empty or minimal placeholders

- [ ] **Step 1: Inventory content**

```powershell
Get-ChildItem -Recurse src\content -File | Select-Object FullName
```

- [ ] **Step 2: Remove template handbook / demo blog posts**

Delete all demo markdown/mdx under blog (and old `welcome` / `cloudflare-pages` if any reappeared). Goal: **zero published blog posts** unless schema requires ≥1 — then add one `draft: true` stub only if build requires it.

- [ ] **Step 3: Clear projects & media demos**

Same rule: empty shelves preferred; if build requires entries, one draft or clearly labeled placeholder.

- [ ] **Step 4: Build**

```powershell
bun run build
```

Expected: success; `/blog` shows empty state without demo handbook posts.

- [ ] **Step 5: Commit**

```powershell
git add -A src/content
git commit -m "chore: remove demo content for empty personal start"
```

---

### Task 6: GitHub contributions data layer (TDD)

**Files:**
- Create: `src/utils/github-contributions.ts`
- Create: `src/utils/github-contributions.test.ts`

- [ ] **Step 1: Write failing unit tests for pure helpers**

Create `src/utils/github-contributions.test.ts`:

```ts
import { describe, expect, test } from 'bun:test';
import {
  contributionLevel,
  flattenContributionWeeks,
  type GithubContributionDay,
} from './github-contributions';

describe('contributionLevel', () => {
  test('maps GitHub levels 0-4', () => {
    expect(contributionLevel(0)).toBe(0);
    expect(contributionLevel(1)).toBe(1);
    expect(contributionLevel(4)).toBe(4);
    expect(contributionLevel(99)).toBe(4);
    expect(contributionLevel(-1)).toBe(0);
  });
});

describe('flattenContributionWeeks', () => {
  test('flattens weeks into day list with counts', () => {
    const weeks = [
      {
        contributionDays: [
          { date: '2026-01-01', contributionCount: 0, contributionLevel: 0 },
          { date: '2026-01-02', contributionCount: 3, contributionLevel: 2 },
        ],
      },
    ];
    const days = flattenContributionWeeks(weeks);
    expect(days).toHaveLength(2);
    expect(days[1]).toEqual({
      date: '2026-01-02',
      count: 3,
      level: 2,
    } satisfies GithubContributionDay);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```powershell
bun test src/utils/github-contributions.test.ts
```

Expected: fail (module not found / exports missing).

- [ ] **Step 3: Implement `src/utils/github-contributions.ts`**

```ts
export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface GithubContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface GithubContributionWeek {
  contributionDays: Array<{
    date: string;
    contributionCount: number;
    contributionLevel: number;
  }>;
}

export interface GithubContributionsResult {
  totalContributions: number;
  days: GithubContributionDay[];
  weeks: number;
  activeDays: number;
  login: string;
  error?: string;
}

export function contributionLevel(value: number): ContributionLevel {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value >= 4) return 4;
  return value as ContributionLevel;
}

export function flattenContributionWeeks(
  weeks: GithubContributionWeek[],
): GithubContributionDay[] {
  return weeks.flatMap((week) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: contributionLevel(day.contributionLevel),
    })),
  );
}

const CONTRIBUTIONS_QUERY = `
  query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

export async function fetchGithubContributions(
  login: string,
  options: { token?: string; fetchImpl?: typeof fetch } = {},
): Promise<GithubContributionsResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': 'jimmys-blog-navfolio',
  };
  const token = options.token ?? process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetchImpl('https://api.github.com/graphql', {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: CONTRIBUTIONS_QUERY, variables: { login } }),
    });

    if (!response.ok) {
      return {
        totalContributions: 0,
        days: [],
        weeks: 0,
        activeDays: 0,
        login,
        error: `GitHub GraphQL HTTP ${response.status}`,
      };
    }

    const json = (await response.json()) as {
      data?: {
        user?: {
          contributionsCollection?: {
            contributionCalendar?: {
              totalContributions: number;
              weeks: GithubContributionWeek[];
            };
          };
        };
      };
      errors?: Array<{ message: string }>;
    };

    if (json.errors?.length || !json.data?.user?.contributionsCollection) {
      return {
        totalContributions: 0,
        days: [],
        weeks: 0,
        activeDays: 0,
        login,
        error: json.errors?.[0]?.message ?? 'User or contributions unavailable',
      };
    }

    const calendar = json.data.user.contributionsCollection.contributionCalendar!;
    const days = flattenContributionWeeks(calendar.weeks);
    return {
      totalContributions: calendar.totalContributions,
      days,
      weeks: calendar.weeks.length,
      activeDays: days.filter((d) => d.count > 0).length,
      login,
    };
  } catch (error) {
    return {
      totalContributions: 0,
      days: [],
      weeks: 0,
      activeDays: 0,
      login,
      error: error instanceof Error ? error.message : 'Unknown fetch error',
    };
  }
}
```

- [ ] **Step 4: Run tests — expect PASS**

```powershell
bun test src/utils/github-contributions.test.ts
```

- [ ] **Step 5: Optional live fetch smoke (network)**

```powershell
bun -e "import { fetchGithubContributions } from './src/utils/github-contributions.ts'; const r = await fetchGithubContributions('Lhai0704'); console.log(r.totalContributions, r.error, r.days.length);"
```

Expected: either non-zero contributions without error, or a clear `error` string (rate limit) without throw.

- [ ] **Step 6: Commit**

```powershell
git add src/utils/github-contributions.ts src/utils/github-contributions.test.ts
git commit -m "feat: add GitHub contributions fetch helpers"
```

---

### Task 7: GitHubHeatmap component + wire homepage

**Files:**
- Create: `src/components/widgets/GitHubHeatmap.astro`
- Modify: `src/pages/index.astro`
- Modify: `src/i18n/zh-CN.json` and `src/i18n/en.json` (add github heatmap strings if needed; can hardcode Chinese/English in component first to reduce churn)

- [ ] **Step 1: Create component**

Create `src/components/widgets/GitHubHeatmap.astro` reusing CSS structure from `BlogHeatmap.astro` (copy styles for `.heatmap-card`, `.heatmap-cell`, `.level-0`…`.level-4`, grid). Frontmatter:

```astro
---
import { fetchGithubContributions } from '../../utils/github-contributions';
import { getSiteConfig } from '../../data/site';

const { profile, home } = await getSiteConfig();
const login =
  (profile.github && String(profile.github).match(/github\.com\/([^/]+)/i)?.[1]) ||
  'Lhai0704';

const data = await fetchGithubContributions(login);
const profileUrl = `https://github.com/${login}`;
// Optionally slice last N weeks from home.latest.heatmapWeeks if days are full-year
const weekCount = home.latest?.heatmapWeeks ?? data.weeks;
const days =
  weekCount && data.weeks > weekCount
    ? data.days.slice(-(weekCount * 7))
    : data.days;
const weeks = Math.ceil(days.length / 7) || weekCount || data.weeks;
---

<article class="glass-card heatmap-card">
  <div class="stats-row">
    <div class="stat-item">
      <strong>{data.totalContributions}</strong>
      <span>贡献</span>
    </div>
    <div class="stat-item">
      <strong>{data.activeDays}</strong>
      <span>活跃天</span>
    </div>
    <div class="stat-item">
      <strong>
        <a href={profileUrl} target="_blank" rel="noreferrer">@{login}</a>
      </strong>
      <span>GitHub</span>
    </div>
  </div>

  {data.error ? (
    <p class="heatmap-error">暂时无法加载 GitHub 贡献数据。可在 Cloudflare 配置 GITHUB_TOKEN 后重新部署。</p>
  ) : (
    <div class="rhythm-grid" aria-label={`GitHub contributions for ${login}`}>
      <div class="heatmap-cells" style={`--week-count: ${weeks};`}>
        {days.map((day) => (
          <span
            class={`heatmap-cell level-${day.level}`}
            title={`${day.date}: ${day.count} contributions`}
          />
        ))}
      </div>
    </div>
  )}

  <footer>
    <span>Less</span>
    {[0, 1, 2, 3, 4].map((level) => <i class={`heatmap-cell level-${level}`} />)}
    <span>More</span>
  </footer>
</article>

<style>
  /* Copy relevant styles from BlogHeatmap.astro — heatmap-card, cells, levels, footer */
</style>
```

Copy the actual `<style>` block from `BlogHeatmap.astro` so visuals match.

- [ ] **Step 2: Wire `src/pages/index.astro`**

Replace:

```astro
import BlogHeatmap from '../components/widgets/BlogHeatmap.astro';
```

with:

```astro
import GitHubHeatmap from '../components/widgets/GitHubHeatmap.astro';
```

Replace the `BlogHeatmap` usage in the `latest` slot with:

```astro
<Fragment slot="latest">
  <GitHubHeatmap />
</Fragment>
```

- [ ] **Step 3: Dev verify**

```powershell
bun run dev
```

Open homepage: expect green/gray contribution grid for `Lhai0704`, or the error placeholder if API blocked.

- [ ] **Step 4: Build verify**

```powershell
bun run build
```

Expected: success even when API fails (degraded card).

- [ ] **Step 5: Commit**

```powershell
git add src/components/widgets/GitHubHeatmap.astro src/pages/index.astro
git commit -m "feat: show GitHub contribution heatmap on homepage"
```

---

### Task 8: Cloudflare Pages build + docs

**Files:**
- Modify: `package.json` scripts
- Create: `.env.example`
- Modify: `README.md`, `DEPLOY.md` (rewrite for Jimmy's Blog + Navfolio)
- Optionally: `public/_headers` if needed (skip unless required)

- [ ] **Step 1: Define Cloudflare-friendly scripts**

In `package.json`:

```json
"scripts": {
  "dev": "astro dev",
  "fonts:ui": "bun scripts/fonts/subset-ui-font.ts",
  "build": "astro build",
  "build:full": "bun run fonts:ui && astro build && pagefind --site dist --output-subdir pagefind --root-selector main --exclude-selectors \"[data-pagefind-ignore]\"",
  "preview": "astro preview",
  "test": "bun test",
  "astro": "astro"
}
```

Rationale: search disabled → Pagefind optional; fonts subset may need Python on CI. Prefer green deploys first; document `build:full` for local polish.

If Astro build still requires font files that only `fonts:ui` generates, keep a minimal font strategy that does not hard-fail CI (use already-vendored fonts under `public/fonts` / `src/assets`).

- [ ] **Step 2: `.env.example`**

```bash
# Optional: improves GitHub contributions API reliability during build
GITHUB_TOKEN=
```

- [ ] **Step 3: Rewrite README/DEPLOY**

Include:

1. `bun install` / `bun run dev` / `bun run build`
2. Content paths: blog / projects / media / about / `site.toml`
3. Cloudflare: build command `bun run build` (or `npm run build` if using npm), output `dist`, Node 22
4. Optional `GITHUB_TOKEN` in Pages → Settings → Environment variables (Production)
5. Site URL `https://personal-blog-8wd.pages.dev`

- [ ] **Step 4: Final local verification checklist**

```powershell
bun test
bun run build
bun run preview
```

Manual:

- [ ] Home shows Jimmy branding + GitHub heatmap (or graceful error)
- [ ] Nav: Home, Blog, Projects, Media, About only
- [ ] No search button when search disabled
- [ ] No comment UI on posts
- [ ] No Vibe in nav
- [ ] Blog empty (or only drafts)
- [ ] `/about` ok

- [ ] **Step 5: Commit**

```powershell
git add package.json .env.example README.md DEPLOY.md
git commit -m "docs: Cloudflare deploy notes and simplified build"
```

- [ ] **Step 6: Push for Pages deploy (only when user asked or after explicit go)**

```powershell
git push origin main
```

Then open https://personal-blog-8wd.pages.dev and verify. If build fails in Cloudflare, fix install/build commands in dashboard to match README.

---

## Self-review vs spec

| Spec requirement | Task |
|---|---|
| Full Navfolio replace in existing repo | Task 1–2 |
| Jimmy's Blog / Jimmy / Lhai0704 | Task 3 |
| Keep Blog, Projects, Media, About | Task 3–5 |
| Drop Vibe, comments, search | Task 3–4, Task 8 |
| GitHub contribution heatmap (not writing heatmap) | Task 6–7 |
| Empty demo content | Task 5 |
| Cloudflare Pages deploy | Task 8 |
| Optional GITHUB_TOKEN explained | Task 8 + component error copy |
| No comments / no search UI | Task 3 config |

**Placeholder scan:** none intentional; font/CI branch has concrete fallback scripts.

**Type consistency:** `GithubContributionDay`, `fetchGithubContributions`, `contributionLevel`, `flattenContributionWeeks` shared across Task 6–7.

---

## Execution handoff

Plan complete and saved to `docs/superpowers/plans/2026-07-25-navfolio-theme-migration.md`.

Two execution options:

1. **Subagent-Driven (recommended)** — fresh subagent per task, review between tasks  
2. **Inline Execution** — same session, batch with checkpoints  

Which approach?
