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
  source?: 'graphql' | 'html';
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

function emptyResult(login: string, error: string): GithubContributionsResult {
  return {
    totalContributions: 0,
    days: [],
    weeks: 0,
    activeDays: 0,
    login,
    error,
  };
}

function toResult(
  login: string,
  days: GithubContributionDay[],
  totalContributions: number,
  source: 'graphql' | 'html',
): GithubContributionsResult {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  return {
    totalContributions,
    days: sorted,
    weeks: Math.ceil(sorted.length / 7),
    activeDays: sorted.filter((d) => d.count > 0 || d.level > 0).length,
    login,
    source,
  };
}

/**
 * Parse GitHub's public contributions calendar HTML
 * (`https://github.com/users/{login}/contributions`).
 * Pure helper — safe to unit-test with fixtures.
 */
export function parseGithubContributionsHtml(html: string): {
  totalContributions: number;
  days: GithubContributionDay[];
} {
  const tooltipById = new Map<string, number>();
  const tooltipRegex =
    /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/gi;
  let tooltipMatch: RegExpExecArray | null;
  while ((tooltipMatch = tooltipRegex.exec(html)) !== null) {
    tooltipById.set(tooltipMatch[1], countFromTooltipText(tooltipMatch[2]));
  }

  // Also accept aria-label tooltips / titles if present
  const daysByDate = new Map<string, GithubContributionDay>();
  const tagRegex = /<(?:td|rect)\b[^>]*>/gi;
  let tagMatch: RegExpExecArray | null;
  while ((tagMatch = tagRegex.exec(html)) !== null) {
    const tag = tagMatch[0];
    const dateMatch = tag.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/);
    if (!dateMatch) continue;

    const levelMatch = tag.match(/\bdata-level="([0-4])"/);
    const level = contributionLevel(levelMatch ? Number(levelMatch[1]) : 0);
    const idMatch = tag.match(/\bid="([^"]+)"/);
    const ariaMatch = tag.match(/\b(?:aria-label|title)="([^"]*)"/);

    let count = 0;
    if (idMatch && tooltipById.has(idMatch[1])) {
      count = tooltipById.get(idMatch[1])!;
    } else if (ariaMatch) {
      count = countFromTooltipText(ariaMatch[1]);
    } else if (level > 0) {
      // Level-only fallback when tooltip text is unavailable
      count = level;
    }

    daysByDate.set(dateMatch[1], {
      date: dateMatch[1],
      count,
      level,
    });
  }

  const days = [...daysByDate.values()].sort((a, b) => a.date.localeCompare(b.date));

  const totalFromText = parseTotalContributionsFromHtml(html);
  const summed = days.reduce((sum, day) => sum + day.count, 0);
  const activeDays = days.filter((d) => d.level > 0 || d.count > 0).length;

  let totalContributions = totalFromText;
  if (totalContributions == null) {
    totalContributions = summed > 0 ? summed : activeDays;
  }

  return { totalContributions, days };
}

function countFromTooltipText(text: string): number {
  const trimmed = text.trim();
  if (!trimmed || /^No contributions/i.test(trimmed)) return 0;
  const match = trimmed.match(/(\d+)\s+contributions?/i);
  return match ? Number(match[1]) : 0;
}

function parseTotalContributionsFromHtml(html: string): number | null {
  // e.g. "25 contributions in the last year" (may include newlines / commas)
  const match = html.match(
    /([\d,]+)\s*contributions?\s+in\s+the\s+last\s+year/i,
  );
  if (!match) return null;
  const n = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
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

const LEVEL_ENUM_MAP: Record<string, number> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function normalizeGraphqlLevel(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    if (value in LEVEL_ENUM_MAP) return LEVEL_ENUM_MAP[value];
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

async function fetchViaGraphql(
  login: string,
  fetchImpl: typeof fetch,
  token: string | undefined,
): Promise<GithubContributionsResult> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': 'jimmys-blog-navfolio',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetchImpl('https://api.github.com/graphql', {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: CONTRIBUTIONS_QUERY, variables: { login } }),
    });

    if (!response.ok) {
      return emptyResult(login, `GitHub GraphQL HTTP ${response.status}`);
    }

    const json = (await response.json()) as {
      data?: {
        user?: {
          contributionsCollection?: {
            contributionCalendar?: {
              totalContributions: number;
              weeks: Array<{
                contributionDays: Array<{
                  date: string;
                  contributionCount: number;
                  contributionLevel: number | string;
                }>;
              }>;
            };
          };
        };
      };
      errors?: Array<{ message: string }>;
    };

    if (json.errors?.length || !json.data?.user?.contributionsCollection) {
      return emptyResult(
        login,
        json.errors?.[0]?.message ?? 'User or contributions unavailable',
      );
    }

    const calendar = json.data.user.contributionsCollection.contributionCalendar!;
    const days = calendar.weeks.flatMap((week) =>
      week.contributionDays.map((day) => ({
        date: day.date,
        count: day.contributionCount,
        level: contributionLevel(normalizeGraphqlLevel(day.contributionLevel)),
      })),
    );

    return {
      ...toResult(login, days, calendar.totalContributions, 'graphql'),
    };
  } catch (error) {
    return emptyResult(
      login,
      error instanceof Error ? error.message : 'Unknown fetch error',
    );
  }
}

async function fetchViaHtmlScrape(
  login: string,
  fetchImpl: typeof fetch,
): Promise<GithubContributionsResult> {
  try {
    const response = await fetchImpl(
      `https://github.com/users/${encodeURIComponent(login)}/contributions`,
      {
        headers: {
          Accept: 'text/html',
          'User-Agent': 'jimmys-blog-navfolio',
        },
      },
    );

    if (!response.ok) {
      return emptyResult(login, `GitHub contributions HTML HTTP ${response.status}`);
    }

    const html = await response.text();
    const parsed = parseGithubContributionsHtml(html);

    if (parsed.days.length === 0) {
      return emptyResult(login, 'No contribution days found in GitHub HTML');
    }

    return toResult(login, parsed.days, parsed.totalContributions, 'html');
  } catch (error) {
    return emptyResult(
      login,
      error instanceof Error ? error.message : 'Unknown scrape error',
    );
  }
}

/**
 * Fetch contribution calendar for a user.
 * Prefers GraphQL (with optional token). Falls back to public HTML scrape
 * when GraphQL fails so no-token builds can still show a heatmap.
 * Never throws — errors are returned on the result object.
 */
export async function fetchGithubContributions(
  login: string,
  options: { token?: string; fetchImpl?: typeof fetch } = {},
): Promise<GithubContributionsResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const token = options.token ?? process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;

  const graphql = await fetchViaGraphql(login, fetchImpl, token);
  if (!graphql.error && graphql.days.length > 0) {
    return graphql;
  }

  const scrape = await fetchViaHtmlScrape(login, fetchImpl);
  if (!scrape.error && scrape.days.length > 0) {
    return scrape;
  }

  // Both failed — surface the most useful error
  return emptyResult(
    login,
    [graphql.error, scrape.error].filter(Boolean).join('; ') ||
      'Failed to load GitHub contributions',
  );
}
