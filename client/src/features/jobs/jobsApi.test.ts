import { salaryText, timeAgo } from './jobsApi';

describe('job helpers', () => {
  it('formats salary ranges', () => {
    expect(salaryText({ salaryMin: 0, salaryMax: 0 })).toBe('Not disclosed');
    expect(salaryText({ salaryMin: 10, salaryMax: 18 })).toBe('₹10–18 LPA');
    expect(salaryText({ salaryMin: 12, salaryMax: 0 })).toBe('₹12+ LPA');
  });

  it('formats relative time', () => {
    expect(timeAgo(new Date().toISOString())).toBe('Today');
    expect(timeAgo(new Date(Date.now() - 3 * 86400000).toISOString())).toBe('3 days ago');
  });
});
