import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  Check,
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "~/lib/api";
import { nicheQueryOptions } from "~/lib/niche";

export const Route = createFileRoute("/_authed/documents")({
  component: DocumentsPage,
});

type UploadedFile = {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
  uploadedAt: Date;
};

const FILE_ICONS: Record<string, typeof File> = {
  "image/": FileImage,
  "application/pdf": FileText,
  "application/vnd.openxmlformats-officedocument.wordprocessingml": FileText,
  "application/vnd.openxmlformats-officedocument.spreadsheetml": FileSpreadsheet,
  "text/": FileText,
};

function getFileIcon(type: string) {
  for (const [prefix, Icon] of Object.entries(FILE_ICONS)) {
    if (type.startsWith(prefix)) return Icon;
  }
  return File;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: niche } = useQuery(nicheQueryOptions());
  const entityId = niche?.id;

  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const res = await api.upload.presign.$post({
        json: {
          filename: file.name,
          contentType: file.type,
          entityId,
          kind: "document",
        },
      });
      if (!res.ok) throw new Error("Failed to get upload URL");
      const { uploadUrl, publicUrl } = await res.json();

      await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      return {
        id: crypto.randomUUID(),
        name: file.name,
        url: publicUrl,
        size: file.size,
        type: file.type,
        uploadedAt: new Date(),
      };
    },
    onSuccess: (uploadedFile) => {
      setFiles((prev) => [uploadedFile, ...prev]);
      qc.invalidateQueries({ queryKey: ["niche"] });
    },
  });

  const handleUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const fileList = e.target.files;
      if (!fileList?.length) return;

      setUploading(true);
      setUploadProgress(0);

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        try {
          await uploadMutation.mutateAsync(file);
        } catch (err) {
          console.error("Upload failed:", err);
        }
        setUploadProgress(((i + 1) / fileList.length) * 100);
      }

      setUploading(false);
      e.target.value = "";
    },
    [uploadMutation],
  );

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      const fileList = e.dataTransfer.files;
      if (!fileList?.length) return;

      setUploading(true);
      setUploadProgress(0);

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        try {
          await uploadMutation.mutateAsync(file);
        } catch (err) {
          console.error("Upload failed:", err);
        }
        setUploadProgress(((i + 1) / fileList.length) * 100);
      }

      setUploading(false);
    },
    [uploadMutation],
  );

  const handleDelete = (id: string) => {
    if (window.confirm(t("documents.delete_confirm"))) {
      setFiles((prev) => prev.filter((f) => f.id !== id));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t("documents.title")}</h1>
          <p className="mt-1 text-sm text-muted">
            {t("documents.subtitle", { count: files.length })}
          </p>
        </div>
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className={`mt-6 rounded-xl border-2 border-dashed p-12 text-center transition-colors ${
          uploading
            ? "border-solar/50 bg-solar/5"
            : "border-border hover:border-stellar/30 hover:bg-surface/50"
        }`}
      >
        {uploading ? (
          <div className="space-y-4">
            <Loader2 className="mx-auto size-8 animate-spin text-solar" />
            <p className="text-sm text-muted">
              {t("documents.uploading")} {Math.round(uploadProgress)}%
            </p>
            <div className="mx-auto h-2 w-48 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full bg-solar transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-surface-2">
              <Upload className="size-8 text-muted" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-ink">
              {t("documents.upload_title")}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {t("documents.upload_desc")}
            </p>
            <p className="mt-1 text-xs text-muted">
              {t("documents.upload_hint")}
            </p>
            <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-solar px-5 py-2.5 text-sm font-semibold text-night hover:bg-solar-dim">
              <Upload className="size-4" />
              {t("documents.select_files")}
              <input
                type="file"
                multiple
                onChange={handleUpload}
                className="hidden"
                accept=".pdf,.doc,.docx,.txt,.rtf,.jpg,.jpeg,.png,.gif,.svg,.webp,.xls,.xlsx,.csv,.ppt,.pptx,.zip,.rar"
              />
            </label>
          </>
        )}
      </div>

      {files.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-4 text-sm font-semibold text-ink">{t("documents.recent_files")}</h2>
          <div className="space-y-2">
            {files.map((file) => {
              const Icon = getFileIcon(file.type);
              return (
                <div
                  key={file.id}
                  className="group flex items-center justify-between rounded-xl border border-border bg-surface p-4 transition-colors hover:border-stellar/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-surface-2">
                      <Icon className="size-5 text-muted" />
                    </div>
                    <div>
                      <p className="font-medium text-ink line-clamp-1">{file.name}</p>
                      <p className="text-xs text-muted">
                        {formatFileSize(file.size)} · {file.uploadedAt.toLocaleDateString("fr")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg px-3 py-1.5 text-xs text-stellar hover:bg-stellar/10"
                    >
                      {t("documents.download")}
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(file.id)}
                      className="rounded-lg p-1.5 text-muted opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-400 transition-opacity"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {files.length === 0 && !uploading && (
        <div className="mt-8 text-center text-sm text-muted">
          {t("documents.no_files")}
        </div>
      )}
    </div>
  );
}
