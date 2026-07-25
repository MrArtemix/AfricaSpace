/**
 * Post-traitement de `drizzle-kit generate`.
 *
 * drizzle-kit entoure les types custom de guillemets dans le SQL généré
 * (`"geography(Point, 4326)"`, `"vector(1536)"`), ce que Postgres refuse.
 * On retire ces guillemets sur tous les fichiers `drizzle/*.sql`.
 *
 * Si tu ajoutes un nouveau customType, étends les patterns ci-dessous.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "drizzle";
const patterns: RegExp[] = [
  /"(geography\([^"]*\))"/g,
  /"(geometry\([^"]*\))"/g,
  /"(vector\(\d+\))"/g,
];

let patched = 0;
for (const file of readdirSync(DIR).filter((f) => f.endsWith(".sql"))) {
  const path = join(DIR, file);
  const original = readFileSync(path, "utf-8");
  let sql = original;
  for (const re of patterns) sql = sql.replace(re, "$1");
  if (sql !== original) {
    writeFileSync(path, sql);
    patched++;
    console.log(`  fixé : ${file}`);
  }
}
console.log(`fix-custom-types : ${patched} fichier(s) corrigé(s).`);
