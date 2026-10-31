/**
 * Capitalizes every word of a user's name to ensure a clean, unified format across the platform.
 * E.g. "kenneth arpon" -> "Kenneth Arpon"
 *      "MARIA SANTOS" -> "Maria Santos"
 *      "juan dela cruz" -> "Juan Dela Cruz"
 */
export function formatCapitalizedName(name?: string | null): string {
  if (!name || typeof name !== 'string') return '';
  const trimmed = name.trim();
  if (!trimmed) return '';

  return trimmed
    .split(/\s+/)
    .map(word => {
      if (!word) return '';
      if (word.includes('-')) {
        return word
          .split('-')
          .map(part => part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : '')
          .join('-');
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}
