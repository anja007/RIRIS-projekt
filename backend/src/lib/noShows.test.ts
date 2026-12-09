import { describe, expect, it } from 'vitest';
import { BLOCKED_MESSAGE, NO_SHOW_BLOCK_LIMIT, shouldBlock } from './noShows';

describe('no-show block', () => {
  it('does not block below the limit', () => {
    expect(shouldBlock(0)).toBe(false);
    expect(shouldBlock(2)).toBe(false);
  });

  it('blocks at and above the limit', () => {
    expect(NO_SHOW_BLOCK_LIMIT).toBe(3);
    expect(shouldBlock(3)).toBe(true);
    expect(shouldBlock(4)).toBe(true);
  });

  it('message names the limit and tells the client to call', () => {
    expect(BLOCKED_MESSAGE).toBe('Spletna rezervacija je blokirana zaradi 3 neprihodov. Pokličite salon.');
  });
});
