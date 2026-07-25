/**
 * Seed des comptes de démo liés aux entités partenaires + 1 entité standard.
 *
 * Idempotent : crée user/org/member si absents, sinon met à jour le mot de passe.
 *
 *   bun run seed:demo-accounts
 *
 * Mot de passe commun (dev only) : Demo123!
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { account, member, organization, user } from "../src/db/schema/auth";
import { entity } from "../src/db/schema/business";
import { slugify } from "../src/lib/slug";

const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "Demo123!";

type DemoAccount = {
  label: string;
  email: string;
  name: string;
  /** Rôle plateforme (user.role). */
  role: "member" | "admin" | "asa";
  /** Slug de l'entité à lier (doit exister). */
  entitySlug: string;
};

const ACCOUNTS: DemoAccount[] = [
  {
    label: "Eburnie Space",
    email: "admin@eburniespace.org",
    name: "Fondation Eburnie Space",
    role: "admin",
    entitySlug: "fes",
  },
  {
    label: "ASPEX",
    email: "admin@aspex.com",
    name: "Aspex Admin",
    role: "admin",
    entitySlug: "aspex",
  },
  {
    label: "AfSA",
    email: "admin@africanspaceagency.org",
    name: "African Space Agency",
    role: "asa",
    entitySlug: "afsa",
  },
  {
    label: "OCTAL 360",
    email: "admin@octal360.com",
    name: "Octal 360 Admin",
    role: "admin",
    entitySlug: "octal360",
  },
  {
    label: "Entité standard",
    email: "demo@aadyah.space",
    name: "AADYAH Demo",
    role: "member",
    entitySlug: "aadyah",
  },
];

async function hashPassword(pw: string): Promise<string> {
  const { hashPassword } = await import("better-auth/crypto");
  return hashPassword(pw);
}

async function upsertCredential(userId: string, email: string, hashedPw: string) {
  const now = new Date();
  const [existing] = await db
    .select({ id: account.id })
    .from(account)
    .where(eq(account.userId, userId))
    .limit(1);

  if (existing) {
    await db
      .update(account)
      .set({ password: hashedPw, providerId: "credential", accountId: email, updatedAt: now })
      .where(eq(account.id, existing.id));
    return "password updated";
  }

  await db.insert(account).values({
    id: randomUUID(),
    accountId: email,
    providerId: "credential",
    userId,
    password: hashedPw,
    createdAt: now,
    updatedAt: now,
  });
  return "credential created";
}

async function ensureOrgLink(opts: {
  userId: string;
  entityId: string;
  entityName: string;
  entitySlug: string;
}) {
  const { userId, entityId, entityName, entitySlug } = opts;
  const now = new Date();

  // Org déjà liée à l'entité ?
  const [byEntity] = await db
    .select()
    .from(organization)
    .where(eq(organization.entityId, entityId))
    .limit(1);

  let orgId = byEntity?.id;

  if (!orgId) {
    const [ent] = await db
      .select({ organizationId: entity.organizationId })
      .from(entity)
      .where(eq(entity.id, entityId))
      .limit(1);
    orgId = ent?.organizationId ?? undefined;
  }

  if (!orgId) {
    orgId = randomUUID();
    const orgSlug = slugify(entitySlug) || slugify(entityName) || randomUUID().slice(0, 12);
    await db.insert(organization).values({
      id: orgId,
      name: entityName,
      slug: orgSlug,
      entityId,
      plan: "free",
      createdAt: now,
    });
  } else if (!byEntity) {
    await db
      .update(organization)
      .set({ entityId })
      .where(eq(organization.id, orgId));
  }

  await db
    .update(entity)
    .set({ organizationId: orgId, updatedAt: now })
    .where(eq(entity.id, entityId));

  const [membership] = await db
    .select({ id: member.id })
    .from(member)
    .where(eq(member.userId, userId))
    .limit(1);

  if (!membership) {
    await db.insert(member).values({
      id: randomUUID(),
      organizationId: orgId,
      userId,
      role: "entity_manager",
      createdAt: now,
    });
    return { orgId, member: "created" };
  }

  await db
    .update(member)
    .set({ organizationId: orgId, role: "entity_manager" })
    .where(eq(member.id, membership.id));
  return { orgId, member: "updated" };
}

async function seedOne(acc: DemoAccount, hashedPw: string) {
  const [ent] = await db
    .select({ id: entity.id, name: entity.name, slug: entity.slug })
    .from(entity)
    .where(eq(entity.slug, acc.entitySlug))
    .limit(1);

  if (!ent) {
    console.log(`  ✗ ${acc.label}: entité slug="${acc.entitySlug}" introuvable — skip`);
    return null;
  }

  const now = new Date();
  let [u] = await db
    .select({ id: user.id, email: user.email })
    .from(user)
    .where(eq(user.email, acc.email))
    .limit(1);

  let userAction = "exists";
  if (!u) {
    const userId = randomUUID();
    await db.insert(user).values({
      id: userId,
      name: acc.name,
      email: acc.email,
      emailVerified: true,
      role: acc.role,
      createdAt: now,
      updatedAt: now,
    });
    u = { id: userId, email: acc.email };
    userAction = "created";
  } else {
    await db
      .update(user)
      .set({ name: acc.name, role: acc.role, emailVerified: true, updatedAt: now })
      .where(eq(user.id, u.id));
  }

  const credAction = await upsertCredential(u.id, acc.email, hashedPw);
  const link = await ensureOrgLink({
    userId: u.id,
    entityId: ent.id,
    entityName: ent.name,
    entitySlug: ent.slug,
  });

  return {
    label: acc.label,
    email: acc.email,
    password: DEMO_PASSWORD,
    role: acc.role,
    entity: ent.name,
    entitySlug: ent.slug,
    userAction,
    credAction,
    member: link.member,
  };
}

async function main() {
  console.log("\n🔐 Seed comptes démo entités\n");
  const hashedPw = await hashPassword(DEMO_PASSWORD);
  const results = [];

  for (const acc of ACCOUNTS) {
    const row = await seedOne(acc, hashedPw);
    if (row) {
      results.push(row);
      console.log(
        `  [+] ${row.label} — ${row.email} (user:${row.userAction}, ${row.credAction}, member:${row.member})`,
      );
    }
  }

  console.log("\n── Credentials ──\n");
  console.log(
    "  " +
      ["Entité", "Email", "Password", "Rôle", "Slug"].map((h) => h.padEnd(22)).join(""),
  );
  console.log("  " + "─".repeat(110));
  for (const r of results) {
    console.log(
      "  " +
        [r.label, r.email, r.password, r.role, r.entitySlug]
          .map((c) => String(c).padEnd(22))
          .join(""),
    );
  }
  console.log("\n  → Connexion : /auth/signin (Email + Mot de passe)\n");

  await pool.end();
}

main().catch(async (err) => {
  console.error("❌ Seed demo accounts échoué :", err);
  await pool.end().catch(() => {});
  process.exit(1);
});
