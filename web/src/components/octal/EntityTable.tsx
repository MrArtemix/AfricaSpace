import { forwardRef } from "react";
import { useTranslation } from "react-i18next";

export interface Entity {
  id: string;
  slug: string;
  name: string;
  acronym: string | null;
  country: string;
  type: string;
  verified: boolean;
  asaCertified: boolean;
  organizationId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EntityTableProps {
  entities: Entity[];
  onEdit: (entity: Entity) => void;
  onAction: (entity: Entity, action: string) => void;
}

export const EntityTable = forwardRef<HTMLTableElement, EntityTableProps>(
  ({ entities, onEdit, onAction }, ref) => {
    const { t } = useTranslation();

    const typeLabels: Record<string, string> = {
      gov_agency: "Agence gov.",
      private_company: "Entreprise",
      startup: "Startup",
      university: "Univ.",
      research_lab: "Labo",
      media: "Média",
      ngo: "ONG",
      international_org: "Org. int.",
    };

    const countryFlags: Record<string, string> = {
      US: "🇺🇸",
      FR: "🇫🇷",
      GB: "🇬🇧",
      DE: "🇩🇪",
      CN: "🇨🇳",
      JP: "🇯🇵",
      IN: "🇮🇳",
      ZA: "🇿🇦",
      CI: "🇨🇮",
      IT: "🇮🇹",
      CA: "🇨🇦",
      AU: "🇦🇺",
      KR: "🇰🇷",
      NL: "🇳🇱",
      XX: "🌐",
    };

    if (entities.length === 0) {
      return (
        <div className="rounded-xl border border-border bg-surface p-8 text-center text-muted">
          Aucune entité trouvée
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        <table ref={ref} className="w-full">
          <thead>
            <tr className="border-b border-border bg-white/5">
              <th className="px-4 py-3 text-left text-sm font-medium text-muted">Entité</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-muted">Type</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-muted">Pays</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-muted">Statut</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-muted">Org</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-muted">MAJ</th>
              <th className="px-4 py-3 text-right text-sm font-medium text-muted">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {entities.map((entity) => (
              <tr key={entity.id} className="hover:bg-white/5 transition-colors">
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium text-white truncate max-w-xs">
                      {entity.name}
                    </p>
                    <p className="text-xs text-muted truncate max-w-xs">
                      {entity.acronym ? `@${entity.acronym}` : entity.slug}
                    </p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-full bg-white/5 px-2 py-0.5 text-xs text-muted">
                    {typeLabels[entity.type] ?? entity.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-white">
                  {countryFlags[entity.country] ?? "🏳️"} {entity.country}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    {entity.verified && (
                      <span className="rounded-full bg-green-500/20 px-2 py-0.5 text-xs font-medium text-green-400">
                        ✓ Vérifiée
                      </span>
                    )}
                    {entity.asaCertified && (
                      <span className="rounded-full bg-yellow-500/20 px-2 py-0.5 text-xs font-medium text-yellow-400">
                        ★ AfSA
                      </span>
                    )}
                    {!entity.verified && !entity.asaCertified && (
                      <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-xs font-medium text-red-400">
                        Non vérifiée
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-sm">
                  {entity.organizationId ? (
                    <span className="text-green-400">✓ Liée</span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-sm text-muted">
                  {new Date(entity.updatedAt).toLocaleDateString("fr-FR")}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => onAction(entity, "view")}
                      className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-white transition"
                      title="Voir détails"
                    >
                      👁
                    </button>
                    <button
                      onClick={() => onEdit(entity)}
                      className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-white transition"
                      title="Éditer"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => onAction(entity, "verify")}
                      disabled={entity.verified}
                      className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-green-400 transition disabled:opacity-50"
                      title="Vérifier"
                    >
                      ✓
                    </button>
                    <button
                      onClick={() => onAction(entity, "certify")}
                      disabled={entity.asaCertified}
                      className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-yellow-400 transition disabled:opacity-50"
                      title="Certifier AfSA"
                    >
                      ★
                    </button>
                    <button
                      onClick={() => onAction(entity, "link-org")}
                      disabled={!!entity.organizationId}
                      className="rounded-lg p-1.5 text-muted hover:bg-white/5 hover:text-blue-400 transition disabled:opacity-50"
                      title="Lier organisation"
                    >
                      🔗
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
);

EntityTable.displayName = "EntityTable";