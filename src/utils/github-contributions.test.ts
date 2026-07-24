import { describe, expect, test } from 'bun:test';
import {
  contributionLevel,
  flattenContributionWeeks,
  parseGithubContributionsHtml,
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

describe('parseGithubContributionsHtml', () => {
  const fixture = `
    <h2 class="f4 text-normal mb-2">
      42 contributions
      in the last year
    </h2>
    <table class="ContributionCalendar-grid">
      <tr>
        <td tabindex="0" data-date="2025-07-20" id="contribution-day-component-0-0"
          data-level="0" role="gridcell" class="ContributionCalendar-day"></td>
        <tool-tip for="contribution-day-component-0-0" class="sr-only">No contributions on July 20th.</tool-tip>
        <td tabindex="0" data-date="2025-07-21" id="contribution-day-component-1-0"
          data-level="3" role="gridcell" class="ContributionCalendar-day"></td>
        <tool-tip for="contribution-day-component-1-0" class="sr-only">4 contributions on July 21st.</tool-tip>
        <td tabindex="0" data-date="2025-07-22" id="contribution-day-component-2-0"
          data-level="2" role="gridcell" class="ContributionCalendar-day"></td>
        <tool-tip for="contribution-day-component-2-0" class="sr-only">2 contributions on July 22nd.</tool-tip>
      </tr>
    </table>
  `;

  test('extracts days sorted by date with levels and tooltip counts', () => {
    const { days, totalContributions } = parseGithubContributionsHtml(fixture);

    expect(totalContributions).toBe(42);
    expect(days).toHaveLength(3);
    expect(days.map((d) => d.date)).toEqual([
      '2025-07-20',
      '2025-07-21',
      '2025-07-22',
    ]);
    expect(days[0]).toEqual({ date: '2025-07-20', count: 0, level: 0 });
    expect(days[1]).toEqual({ date: '2025-07-21', count: 4, level: 3 });
    expect(days[2]).toEqual({ date: '2025-07-22', count: 2, level: 2 });
  });

  test('handles reversed attribute order and level-only fallback', () => {
    const html = `
      <rect data-level="1" data-date="2026-01-05" class="ContributionCalendar-day"></rect>
      <td data-level="0" data-date="2026-01-04" class="ContributionCalendar-day"></td>
    `;
    const { days, totalContributions } = parseGithubContributionsHtml(html);
    expect(days).toHaveLength(2);
    expect(days[0]).toEqual({ date: '2026-01-04', count: 0, level: 0 });
    expect(days[1]).toEqual({ date: '2026-01-05', count: 1, level: 1 });
    // No page total → sum/estimate from active days
    expect(totalContributions).toBe(1);
  });

  test('returns empty days for unrelated HTML', () => {
    const { days, totalContributions } = parseGithubContributionsHtml(
      '<html><body>nothing here</body></html>',
    );
    expect(days).toEqual([]);
    expect(totalContributions).toBe(0);
  });
});
