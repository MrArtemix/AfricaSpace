import { useTranslation } from "react-i18next";
import { Inbox } from "lucide-react";

type EmptyStateProps = {
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  action?: React.ReactNode;
};

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-surface text-muted">
        {icon ?? <Inbox className="size-7" />}
      </div>
      {title && (
        <h3 className="mb-2 text-lg font-semibold text-ink">{title}</h3>
      )}
      {description && (
        <p className="mb-6 max-w-sm text-sm text-muted">{description}</p>
      )}
      {action}
    </div>
  );
}
