import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { octalFetch } from "~/lib/octal";
import { EntityTable, type Entity } from "~/components/octal/EntityTable";
import { EntityForm } from "~/components/octal/EntityForm";
import * as React from "react";

export const Route = createFileRoute("/_authed/octal/entities")({
  component: OctalEntitiesPage,
});

function OctalEntitiesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [type, setType] = React.useState("");
  const [verified, setVerified] = React.useState<"true" | "false" | "">("");
  const [hasOrg, setHasOrg] = React.useState<"true" | "false" | "">("");
  const [page, setPage] = React.useState(1);
  const [editingEntity, setEditingEntity] = React.useState<Entity | null>(null);
  const [creating, setCreating] = React.useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["octal", "entities", { page, search, type, verified, hasOrg }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "50" });
      if (search) params.set("search", search);
      if (type) params.set("type", type);
      if (verified) params.set("verified", verified);
      if (hasOrg) params.set("hasOrg", hasOrg);
      return octalFetch<{
        entities: Entity[];
        pagination: { total: number; pages: number };
      }>(`/octal/entities?${params}`);
    },
  });

  const editMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Entity> }) => {
      return octalFetch(`/octal/entities/${id}`, {
        method: "POST",
        body: JSON.stringify({ operation: "update", data }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["octal", "entities"] });
      setEditingEntity(null);
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      return octalFetch(`/octal/entities`, {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["octal", "entities"] });
      setCreating(false);
    },
  });

  const actionMutation = useMutation({
    mutationFn: async ({ id, operation }: { id: string; operation: string }) => {
      return octalFetch(`/octal/entities/${id}`, {
        method: "POST",
        body: JSON.stringify({ operation, data: {} }),
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["octal", "entities"] }),
  });

  const entities = data?.entities ?? [];
  const total = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.pages ?? 1;

  const types = [
    "gov_agency",
    "private_company",
    "startup",
    "university",
    "research_lab",
    "media",
    "ngo",
    "international_org",
  ];

  const handleAction = (entity: Entity, action: string) => {
    if (action === "edit") {
      setEditingEntity(entity);
      return;
    }
    if (action === "view") {
      navigate({ to: "/octal/entities/$id", params: { id: entity.id } });
      return;
    }
    actionMutation.mutate({ id: entity.id, operation: action });
  };

  if (creating) {
    return (
      <EntityForm
        entity={null}
        onClose={() => setCreating(false)}
        onSubmit={(data) => createMutation.mutate(data as Record<string, unknown>)}
        isLoading={createMutation.isPending}
      />
    );
  }

  if (editingEntity) {
    return (
      <EntityForm
        entity={editingEntity}
        onClose={() => setEditingEntity(null)}
        onSubmit={(data) => editMutation.mutate({ id: editingEntity.id, data })}
        isLoading={editMutation.isPending}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Gestion des entites</h2>
        <button
          onClick={() => setCreating(true)}
          className="rounded-lg bg-stellar px-4 py-2 text-sm font-medium text-ink hover:bg-stellar/90"
        >
          + Nouvelle entite
        </button>
      </header>

      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap gap-4">
          <input
            type="text"
            placeholder="Rechercher (nom, acronyme...)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white placeholder:text-muted focus:border-stellar focus:outline-none"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
          >
            <option value="">Tous types</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={verified}
            onChange={(e) => setVerified(e.target.value as any)}
            className="rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
          >
            <option value="">Verification</option>
            <option value="true">Verifiees</option>
            <option value="false">Non verifiees</option>
          </select>
          <select
            value={hasOrg}
            onChange={(e) => setHasOrg(e.target.value as any)}
            className="rounded-lg border border-border bg-white/5 px-3 py-2 text-sm text-white focus:border-stellar focus:outline-none"
          >
            <option value="">Organisation</option>
            <option value="true">Avec org</option>
            <option value="false">Sans org</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-border bg-surface p-8 text-center text-muted">
          Chargement...
        </div>
      ) : (
        <div>
          <EntityTable entities={entities} onEdit={(e) => setEditingEntity(e)} onAction={handleAction} />
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-lg border border-border px-3 py-1.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/5"
              >
                Precedent
              </button>
              <span className="text-sm text-muted">
                Page {page} / {totalPages} ({total} total)
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-lg border border-border px-3 py-1.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/5"
              >
                Suivant
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}