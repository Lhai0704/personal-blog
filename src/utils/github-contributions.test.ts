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
