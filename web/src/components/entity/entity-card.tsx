import { Link } from "@tanstack/react-router";
import { BadgeCheck, UserPlus, UserCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useMagneticTilt } from "~/hooks/use-magnetic-tilt";
import type { EntityListItem } from "~/lib/entities";
import { isoToFlag } from "~/lib/flag";
import { useFollowToggle } from "~/hooks/use-follow-toggle";
import { useSession } from "~/lib/auth";
import { cn } from "~/lib/utils";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function EntityCard({ entity }: { entity: EntityListItem }) {
  const { t } = useTranslation();
  const tilt = useMagneticTilt(4);
  const { data: session } = useSession();
  const { isFollowing, toggle, isLoading: followLoading } = useFollowToggle(entity.id);

  return (
    <div
      ref={tilt.ref}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
      className="magnetic-tilt entity-card specular-surface group rounded-2xl border border-border/80 bg-surface/50"
    >
      <Link
        to="/entity/$slug"
        params={{ slug: entity.slug }}
        className="flex flex-col gap-3 p-5"
      >
        <div className="flex items-start gap-3">
          {entity.logoUrl ? (
            <img
              src={entity.logoUrl}
              alt=""
              className="size-12 shrink-0 rounded-xl object-cover ring-1 ring-white/5 transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-sm font-bold text-stellar-dim ring-1 ring-white/5 transition-colors group-hover:bg-stellar/15">
              {initials(entity.name)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate font-semibold text-ink transition-colors group-hover:text-solar-dim">
                {entity.acronym || entity.name}
              </h3>
              {entity.asaCertified && (
                <BadgeCheck
                  className="size-4 shrink-0 text-solar"
                  aria-label="Certifiée AfSA"
                />
              )}
            </div>
            <p className="truncate text-sm text-muted">
              {isoToFlag(entity.country)} {t(`entityType.${entity.type}`)}
            </p>
          </div>
        </div>
        {entity.shortBio && (
          <p className="line-clamp-2 text-sm text-muted">{entity.shortBio}</p>
        )}
      </Link>
      {session && (
        <div className="px-5 pb-4">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggle();
            }}
            disabled={followLoading}
            className={cn(
              "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-150",
              isFollowing
                ? "border-solar/30 bg-solar/10 text-solar"
                : "border-border text-muted hover:text-ink hover:bg-surface-2",
              followLoading && "opacity-50 cursor-not-allowed",
            )}
          >
            {isFollowing ? (
              <>
                <UserCheck className="size-3" />
                {t("follow.following")}
              </>
            ) : (
              <>
                <UserPlus className="size-3" />
                {t("follow.follow")}
              </>
            )}
          </button>
        </div>
      )}
      <span className="entity-card-trail" aria-hidden />
    </div>
  );
}
