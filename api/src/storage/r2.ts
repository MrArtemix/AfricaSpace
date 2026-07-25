/**
 * Client S3-compatible (Cloudflare R2 en prod, MinIO en dev).
 * Helpers pour générer des URLs presigned upload/lecture et des clés.
 */
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../env";

export const s3 = new S3Client({
  endpoint: env.S3_ENDPOINT,
  region: env.S3_REGION,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  },
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
});

/**
 * Clé S3 hiérarchique pour un asset d'entité :
 * `entities/${entityId}/${kind}/${id}.${ext}` (logo, banner, doc justificatif).
 */
export const buildEntityAssetKey = (
  entityId: string,
  kind: "logo" | "banner" | "claim-doc",
  id: string,
  ext: string,
) => `entities/${entityId}/${kind}/${id}.${ext}`;

/** URL presigned pour PUT direct du client (15 min). */
export const getUploadUrl = (
  key: string,
  contentType: string,
  expiresIn = 60 * 15,
): Promise<string> =>
  getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn },
  );

/** URL presigned pour GET (1h) — pour les buckets/objets privés. */
export const getReadUrl = (key: string, expiresIn = 60 * 60): Promise<string> =>
  getSignedUrl(s3, new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }), {
    expiresIn,
  });

/** URL publique (pour les assets à lecture anonyme : logos, bannières). */
export const buildPublicUrl = (key: string) =>
  `${env.S3_PUBLIC_URL.replace(/\/$/, "")}/${key}`;

/** Upload serveur → S3 avec timeout (évite de bloquer si MinIO est down). */
export async function putObject(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string,
  timeoutMs = 8_000,
): Promise<void> {
  const abort = AbortSignal.timeout(timeoutMs);
  await s3.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
    { abortSignal: abort },
  );
}
