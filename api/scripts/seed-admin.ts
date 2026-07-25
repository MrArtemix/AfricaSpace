/**
 * Seed du premier administrateur plateforme.
 *
 * Crée un utilisateur admin/asa + account email/password pour pouvoir
 * se connecter et gérer la plateforme.
 *
 *   bun run seed:admin
 *
 * Variables d'environnement (optionnelles, valeurs par défaut dev) :
 *   ADMIN_EMAIL    admin@africaspace.africa
 *   ADMIN_PASSWORD  SuperAdmin123!
 *   ADMIN_ROLE      asa
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { user, account } from "../src/db/schema/auth";

const email = process.env.ADMIN_EMAIL ?? "admin@africaspace.africa";
const password = process.env.ADMIN_PASSWORD ?? "SuperAdmin123!";
const role = process.env.ADMIN_ROLE ?? "asa";

// Hash du mot de passe via Better-Auth (argon2id)
async function hashPassword(pw: string): Promise<string> {
  const { hashPassword } = await import("better-auth/crypto");
  return hashPassword(pw);
}

async function main() {
  // Vérifie si l'utilisateur existe déjà
  const [existing] = await db
    .select({ id: user.id, email: user.email, role: user.role })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  if (existing) {
    console.log(`  ⚠ Utilisateur "${email}" existe déjà (role: ${existing.role}, id: ${existing.id}).`);
    console.log("  → Aucune action effectuée.");
    await pool.end();
    return;
  }

  const userId = randomUUID();
  const now = new Date();

  // 1. Crée l'utilisateur
  await db.insert(user).values({
    id: userId,
    name: "Admin AfricaSpace",
    email,
    emailVerified: true,
    role,
    createdAt: now,
    updatedAt: now,
  });
  console.log(`  [+] Utilisateur créé : ${email} (role: ${role})`);

  // 2. Crée le compte email/password
  const hashedPw = await hashPassword(password);
  await db.insert(account).values({
    id: randomUUID(),
    accountId: email,
    providerId: "credential",
    userId,
    password: hashedPw,
    createdAt: now,
    updatedAt: now,
  });
  console.log(`  [+] Compte email/password créé`);

  console.log("\n── Récapitulatif ──");
  console.log(`  Email    : ${email}`);
  console.log(`  Password : ${password}`);
  console.log(`  Role     : ${role}`);
  console.log(`  ID       : ${userId}`);
  console.log("\n  → Connectez-vous via /auth/signin avec Email + Mot de passe.");

  await pool.end();
}

main().catch(async (err) => {
  console.error("❌ Seed admin échoué :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
