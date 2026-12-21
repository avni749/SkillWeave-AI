export function formatExperience(raw) {
  if (raw === null || raw === undefined) return '';
  const trimmed = String(raw).trim();
  if (!trimmed) return '';

  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    return `${num} ${num === 1 ? 'year' : 'years'}`;
  }

  return trimmed
    .replace(/\b(\d+)\s+months?\b/gi, (_, n) => `${n} ${Number(n) === 1 ? 'month' : 'months'}`)
    .replace(/\b(\d+)\s+years?\b/gi, (_, n) => `${n} ${Number(n) === 1 ? 'year' : 'years'}`);
}
