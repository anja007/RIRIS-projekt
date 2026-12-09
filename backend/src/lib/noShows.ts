/** US-13: meja neprihodov za samodejno blokado (konstanta v kodi, ne nastavitev v bazi). */
export const NO_SHOW_BLOCK_LIMIT = 3;

export const BLOCKED_MESSAGE = `Spletna rezervacija je blokirana zaradi ${NO_SHOW_BLOCK_LIMIT} neprihodov. Pokličite salon.`;

/** Ali stranko s tem številom neprihodov blokiramo (US-13, kriterij 1). */
export function shouldBlock(noShowCount: number): boolean {
  return noShowCount >= NO_SHOW_BLOCK_LIMIT;
}
