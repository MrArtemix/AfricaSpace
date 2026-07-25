/**
 * Génération de slug pour les entités (RM-ANN-11).
 *
 * Minuscules, décomposition NFD (suppression des accents), tirets à la place
 * des espaces et caractères spéciaux, pas de tirets en doublon ni aux bords.
 * L'unicité est garantie par l'appelant via un suffixe numérique en cas de
 * conflit (voir `ensureUniqueSlug`).
 */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // diacritiques (marques combinantes)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80);
}

/**
 * Renvoie un slug unique à partir d'un slug de base, en testant l'existence
 * via `exists`. Ajoute `-2`, `-3`, ... jusqu'à trouver un libre.
 */
export async function ensureUniqueSlug(
  base: string,
  exists: (candidate: string) => Promise<boolean>,
): Promise<string> {
  const root = slugify(base) || "entite";
  if (!(await exists(root))) return root;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${root}-${i}`;
    if (!(await exists(candidate))) return candidate;
  }
  // Extrêmement improbable : fallback horodaté.
  return `${root}-${Date.now()}`;
}
