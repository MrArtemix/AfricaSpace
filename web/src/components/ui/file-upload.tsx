/**
 * Composant d'upload de fichiers avec R2 presigned URLs.
 *
 * Props:
 *   onUpload: (url: string) => void  - Callback avec l'URL publique
 *   accept?: string                  - Types MIME acceptes
 *   maxSize?: number                 - Taille max en MB
 *   kind?: "logo" | "banner" | "claim-doc"
 *   entityId?: string                - ID de l'entite (pour uploads specifiques)
 *   anonymous?: boolean              - Upload public (inscription) via /upload/direct-public
 */
import { useCallback, useState, useRef } from "react";
import { Upload, X, FileText, ImageIcon, Loader2 } from "lucide-react";
import { api } from "~/lib/api";
import { env } from "~/lib/env";
import { cn } from "~/lib/utils";

type FileUploadProps = {
  onUpload: (url: string) => void;
  accept?: string;
  maxSize?: number; // in MB
  kind?: "logo" | "banner" | "claim-doc";
  entityId?: string;
  label?: string;
  hint?: string;
  error?: string;
  /** Pour les formulaires publics (inscription) sans session. */
  anonymous?: boolean;
  required?: boolean;
};

export function FileUpload({
  onUpload,
  accept = ".pdf,.doc,.docx,.png,.jpg,.jpeg",
  maxSize = 10,
  kind = "claim-doc",
  entityId,
  label,
  hint,
  error,
  anonymous = false,
  required = false,
}: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isImage = kind === "logo" || kind === "banner";

  const handleUpload = useCallback(
    async (file: File) => {
      if (file.size > maxSize * 1024 * 1024) {
        setUploadError(`Fichier trop volumineux (max ${maxSize} MB)`);
        return;
      }

      setUploading(true);
      setUploadError(null);

      try {
        if (anonymous) {
          // Proxy via API — évite le PUT navigateur → MinIO (CORS / MinIO down).
          const form = new FormData();
          form.append("file", file);
          form.append("kind", kind);

          const res = await fetch(`${env.API_URL}/upload/direct-public`, {
            method: "POST",
            body: form,
            credentials: "include",
          });

          if (!res.ok) {
            const body = (await res.json().catch(() => null)) as {
              error?: { message?: string };
            } | null;
            throw new Error(
              body?.error?.message ?? "Erreur lors de l'upload du fichier",
            );
          }

          const data = (await res.json()) as { publicUrl: string };
          setUploadedUrl(data.publicUrl);
          setFileName(file.name);
          onUpload(data.publicUrl);
          return;
        }

        const payload = {
          filename: file.name,
          contentType: file.type,
          kind,
          entityId,
        };

        const presignRes = await api.upload.presign.$post({ json: payload });

        if (!presignRes.ok) {
          throw new Error("Erreur lors de la génération de l'URL d'upload");
        }

        const { uploadUrl, publicUrl } = await presignRes.json();

        const uploadRes = await fetch(uploadUrl, {
          method: "PUT",
          body: file,
          headers: {
            "Content-Type": file.type,
          },
        });

        if (!uploadRes.ok) {
          throw new Error("Erreur lors de l'upload du fichier");
        }

        setUploadedUrl(publicUrl);
        setFileName(file.name);
        onUpload(publicUrl);
      } catch (err) {
        const message =
          err instanceof TypeError
            ? "Impossible de joindre le serveur. Vérifiez que l'API tourne."
            : err instanceof Error
              ? err.message
              : "Erreur inconnue";
        setUploadError(message);
      } finally {
        setUploading(false);
      }
    },
    [anonymous, entityId, kind, maxSize, onUpload],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const dropped = e.dataTransfer.files[0];
      if (dropped) handleUpload(dropped);
    },
    [handleUpload],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files?.[0];
      if (selected) handleUpload(selected);
    },
    [handleUpload],
  );

  const removeFile = useCallback(() => {
    setUploadedUrl(null);
    setFileName(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onUpload("");
  }, [onUpload]);

  const displayError = error || uploadError;
  const inputId = `file-upload-${kind}-${anonymous ? "public" : "auth"}`;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
          {required ? " *" : ""}
        </label>
      )}
      {hint && <p className="mb-2 text-xs text-muted">{hint}</p>}

      {!uploadedUrl ? (
        <button
          type="button"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            "flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-surface/50 p-6 transition-colors hover:border-stellar/40 hover:bg-surface",
            kind === "banner" && "min-h-28",
            uploading && "pointer-events-none opacity-60",
          )}
        >
          {uploading ? (
            <Loader2 className="mb-2 size-8 animate-spin text-stellar" />
          ) : isImage ? (
            <ImageIcon className="mb-2 size-8 text-muted" />
          ) : (
            <Upload className="mb-2 size-8 text-muted" />
          )}
          <p className="text-sm text-muted">
            {uploading
              ? "Upload en cours..."
              : "Glissez un fichier ou cliquez pour sélectionner"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {accept.replace(/\./g, "").toUpperCase().replace(/,/g, ", ")} — Max{" "}
            {maxSize} MB
          </p>
          <input
            id={inputId}
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </button>
      ) : (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
          {isImage && uploadedUrl ? (
            <img
              src={uploadedUrl}
              alt=""
              className={cn(
                "shrink-0 rounded-lg object-cover",
                kind === "logo" ? "size-12" : "h-12 w-20",
              )}
            />
          ) : (
            <FileText className="size-8 shrink-0 text-stellar" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{fileName}</p>
            <p className="text-xs text-muted">Upload réussi</p>
          </div>
          <button
            type="button"
            onClick={removeFile}
            className="rounded-lg p-1 text-muted hover:bg-red-500/10 hover:text-red-400"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {displayError && (
        <p className="mt-1.5 text-xs text-red-400">{displayError}</p>
      )}
    </div>
  );
}
