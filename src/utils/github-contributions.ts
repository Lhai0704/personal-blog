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
