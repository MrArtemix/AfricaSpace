import { queryOptions } from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono/client";
import { api } from "./api";

export type Niche = InferResponseType<typeof api.niche.$get>;
export type NichePatch = InferRequestType<typeof api.niche.$patch>["json"];

export function nicheQueryOptions() {
  return queryOptions({
    queryKey: ["niche"],
    queryFn: async () => {
      const res = await api.niche.$get();
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Échec du chargement de la niche.");
      return res.json();
    },
    retry: false,
  });
}

export async function saveNiche(patch: NichePatch) {
  const res = await api.niche.$patch({ json: patch });
  if (!res.ok) throw new Error("Échec de l'enregistrement.");
  return res.json();
}

/** Upload d'un asset (logo/bannière) : URL presignée puis PUT direct sur R2. */
export async function uploadNicheAsset(
  kind: "logo" | "banner",
  file: File,
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const res = await api.niche["logo-upload-url"].$post({
    json: { kind, contentType: file.type, ext },
  });
  if (!res.ok) throw new Error("Échec de la préparation de l'upload.");
  const { url, publicUrl } = await res.json();
  const put = await fetch(url, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type },
  });
  if (!put.ok) throw new Error("Échec de l'upload.");
  return publicUrl;
}
