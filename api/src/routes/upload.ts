/**
 * Routes upload :
 *   POST /upload/presign          URL presigned (auth)
 *   POST /upload/presign-public   URL presigned inscription
 *   POST /upload/direct-public    upload multipart inscription (proxy API)
 *   GET  /upload/local/*          fichiers stockés localement (fallback)
 *
 * Le flux `direct-public` évite le PUT navigateur → MinIO (CORS / MinIO down).
 * Si S3/MinIO est indisponible, fallback disque local en développement.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, normalize, sep } from "node:path";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import {
  getUploadUrl,
  buildEntityAssetKey,
  buildPublicUrl,
  putObject,
} from "../storage/r2";
import { requireAuth, type AuthedVars } from "../middleware/require-auth";
import { newId } from "../lib/ids";
import { badRequest } from "../lib/errors";
import { env, isDev } from "../env";
import type { SessionVars } from "../middleware/session";

const assetKind = z.enum(["logo", "banner", "claim-doc"]);

const presignSchema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.string().min(1).max(100),
  entityId: z.string().optional(),
  kind: assetKind.default("claim-doc"),
});

const publicPresignSchema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.string().min(1).max(100),
  kind: assetKind.default("claim-doc"),
});

const LOCAL_ROOT = join(process.cwd(), ".data", "uploads");

function extractExt(filename: string) {
  const part = filename.split(".").pop() || "bin";
  return part.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10) || "bin";
}

function apiPublicBase() {
  return env.BETTER_AUTH_URL.replace(/\/$/, "");
}

async function saveLocal(
  key: string,
  body: Buffer,
): Promise<string> {
  const abs = join(LOCAL_ROOT, key);
  const normalized = normalize(abs);
  if (!normalized.startsWith(normalize(LOCAL_ROOT) + sep) && normalized !== normalize(LOCAL_ROOT)) {
    throw badRequest("Chemin de fichier invalide.");
  }
  await mkdir(join(normalized, ".."), { recursive: true });
  await writeFile(normalized, body);
  return `${apiPublicBase()}/upload/local/${key}`;
}

async function storeRegisterAsset(
  kind: z.infer<typeof assetKind>,
  filename: string,
  contentType: string,
  body: Buffer,
): Promise<{ publicUrl: string; key: string; storage: "s3" | "local" }> {
  const fileId = newId("upload");
  const ext = extractExt(filename);
  const key = `uploads/register/${kind}/${fileId}.${ext}`;

  try {
    await putObject(key, body, contentType);
    return { publicUrl: buildPublicUrl(key), key, storage: "s3" };
  } catch (err) {
    if (!isDev) throw err;
    console.warn(
      "[upload] S3 indisponible, fallback local :",
      err instanceof Error ? err.message : err,
    );
    const publicUrl = await saveLocal(key, body);
    return { publicUrl, key, storage: "local" };
  }
}

export const uploadRoutes = new Hono<{
  Variables: SessionVars & AuthedVars;
}>()

  .post(
    "/presign",
    requireAuth,
    zValidator("json", presignSchema),
    async (c) => {
      const user = c.get("user");
      const { filename, contentType, entityId, kind } = c.req.valid("json");

      const fileId = newId("upload");
      const ext = extractExt(filename);

      const key = entityId
        ? buildEntityAssetKey(entityId, kind, fileId, ext)
        : `uploads/${user.id}/${kind}/${fileId}.${ext}`;

      const uploadUrl = await getUploadUrl(key, contentType);
      const publicUrl = buildPublicUrl(key);

      return c.json({
        uploadUrl,
        publicUrl,
        key,
        expiresIn: 900,
      });
    },
  )

  /** Upload anonyme — URL presigned (navigateur → MinIO). */
  .post(
    "/presign-public",
    zValidator("json", publicPresignSchema),
    async (c) => {
      const { filename, contentType, kind } = c.req.valid("json");

      const fileId = newId("upload");
      const ext = extractExt(filename);
      const key = `uploads/register/${kind}/${fileId}.${ext}`;

      const uploadUrl = await getUploadUrl(key, contentType);
      const publicUrl = buildPublicUrl(key);

      return c.json({
        uploadUrl,
        publicUrl,
        key,
        expiresIn: 900,
      });
    },
  )

  /**
   * Upload anonyme multipart via l'API (recommandé).
   * Évite CORS MinIO ; fallback disque local si S3 est down (dev only).
   */
  .post("/direct-public", async (c) => {
    const form = await c.req.parseBody({ all: true });
    const file = form.file;
    const kindRaw = typeof form.kind === "string" ? form.kind : "claim-doc";
    const kindParsed = assetKind.safeParse(kindRaw);
    if (!kindParsed.success) throw badRequest("Type de fichier invalide.");
    if (!(file instanceof File)) throw badRequest("Fichier manquant.");

    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) throw badRequest("Fichier trop volumineux (max 10 MB).");

    const buffer = Buffer.from(await file.arrayBuffer());
    const contentType = file.type || "application/octet-stream";
    const result = await storeRegisterAsset(
      kindParsed.data,
      file.name || "file",
      contentType,
      buffer,
    );

    return c.json(result, 201);
  })

  /** Sert les fichiers du fallback local. */
  .get("/local/*", async (c) => {
    const key = c.req.path.replace(/^\/upload\/local\//, "");
    if (!key || key.includes("..")) throw badRequest("Chemin invalide.");

    const abs = normalize(join(LOCAL_ROOT, key));
    if (!abs.startsWith(normalize(LOCAL_ROOT) + sep)) {
      throw badRequest("Chemin invalide.");
    }

    try {
      const data = await readFile(abs);
      const ext = key.split(".").pop()?.toLowerCase();
      const type =
        ext === "png"
          ? "image/png"
          : ext === "jpg" || ext === "jpeg"
            ? "image/jpeg"
            : ext === "webp"
              ? "image/webp"
              : ext === "pdf"
                ? "application/pdf"
                : "application/octet-stream";
      return c.body(data, 200, {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
      });
    } catch {
      return c.json({ error: { message: "Fichier introuvable." } }, 404);
    }
  });
