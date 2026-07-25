import { useState } from "react";
import { Check, Facebook, Link2, Linkedin, Share2, Twitter } from "lucide-react";
import { cn } from "~/lib/utils";

type ShareButtonProps = {
  title: string;
  url: string;
  description?: string;
  className?: string;
  variant?: "default" | "minimal";
};

export function ShareButton({ title, url, description, className, variant = "default" }: ShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareLinks = [
    {
      name: "Copier le lien",
      icon: copied ? Check : Link2,
      action: async () => {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
    },
    {
      name: "Twitter",
      icon: Twitter,
      action: () => {
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
          "_blank",
        );
      },
    },
    {
      name: "LinkedIn",
      icon: Linkedin,
      action: () => {
        window.open(
          `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
          "_blank",
        );
      },
    },
    {
      name: "Facebook",
      icon: Facebook,
      action: () => {
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
          "_blank",
        );
      },
    },
  ];

  if (variant === "minimal") {
    return (
      <div className={cn("relative", className)}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink transition-colors"
        >
          <Share2 className="size-5" />
        </button>
        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
              onKeyDown={(e) => { if (e.key === "Escape") setIsOpen(false); }}
              role="button"
              tabIndex={-1}
              aria-label="Fermer"
            />
            <div className="absolute right-0 bottom-full z-50 mb-2 w-48 rounded-xl border border-border bg-surface py-1 shadow-lg">
              {shareLinks.map((link) => (
                <button
                  key={link.name}
                  type="button"
                  onClick={() => {
                    link.action();
                    setIsOpen(false);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2 text-sm text-muted hover:bg-surface-2 hover:text-ink"
                >
                  <link.icon className="size-4" />
                  {link.name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2",
          "text-sm font-medium text-muted hover:text-ink hover:bg-surface-2",
          "transition-colors duration-150",
        )}
      >
        <Share2 className="size-4" />
        Partager
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
            onKeyDown={(e) => { if (e.key === "Escape") setIsOpen(false); }}
            role="button"
            tabIndex={-1}
            aria-label="Fermer"
          />
          <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-border bg-surface py-2 shadow-lg">
            {shareLinks.map((link) => (
              <button
                key={link.name}
                type="button"
                onClick={() => {
                  link.action();
                  setIsOpen(false);
                }}
                className="flex w-full items-center gap-3 px-4 py-2 text-sm text-muted hover:bg-surface-2 hover:text-ink"
              >
                <link.icon className="size-4" />
                {link.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
