/**
 * Construit une requête tsquery « préfixe » sûre à partir d'une saisie libre.
 * Chaque mot devient `mot:*` (recherche as-you-type), les caractères spéciaux
 * sont retirés (plainto/websearch échapperaient mais sans préfixe).
 * La chaîne est passée en paramètre lié → aucune injection possible.
 *
 * Renvoie null si la saisie utile fait moins de 2 caractères (RM-ANN A2).
 */
export function toPrefixTsQuery(input: string | undefined): string | null {
  if (!input) return null;
  const cleaned = input.trim().toLowerCase();
  if (cleaned.length < 2) return null;
  const terms = cleaned
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (terms.length === 0) return null;
  return terms.map((t) => `${t}:*`).join(" & ");
}
