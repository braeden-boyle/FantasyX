import { describe, expect, it } from 'vitest';
import { shortName } from './player-format';

describe('shortName', () => {
  it('keeps the first initial and the rest of the name', () => {
    expect(shortName({ fullName: 'Christian McCaffrey' })).toBe('C. McCaffrey');
    expect(shortName({ fullName: "Ja'Marr Chase" })).toBe('J. Chase');
  });

  it('keeps multi-word last names and suffixes', () => {
    expect(shortName({ fullName: 'Amon-Ra St. Brown' })).toBe('A. St. Brown');
    expect(shortName({ fullName: 'Kenneth Walker III' })).toBe('K. Walker III');
  });

  it("leaves a D/ST and a single-word name whole", () => {
    expect(shortName({ fullName: 'Buccaneers', isTeamLogo: true })).toBe('Buccaneers');
    expect(shortName({ fullName: 'San Francisco 49ers', isTeamLogo: true })).toBe('San Francisco 49ers');
    expect(shortName({ fullName: 'Pelé' })).toBe('Pelé');
  });
});
