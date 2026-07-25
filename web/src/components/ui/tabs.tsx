import { type ReactNode, useState } from "react";
import { cn } from "~/lib/utils";

type Tab = {
  id: string;
  label: string;
  content: ReactNode;
};

type TabsProps = {
  tabs: Tab[];
  defaultTab?: string;
  className?: string;
};

export function Tabs({ tabs, defaultTab, className }: TabsProps) {
  const [activeId, setActiveId] = useState(defaultTab ?? tabs[0]?.id);

  return (
    <div className={cn(className)}>
      <div className="flex gap-1 border-b border-border" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeId === tab.id}
            onClick={() => setActiveId(tab.id)}
            className={cn(
              "relative px-4 py-2.5 text-sm font-medium transition-colors duration-150",
              activeId === tab.id ? "text-ink" : "text-muted hover:text-ink",
            )}
          >
            {tab.label}
            {activeId === tab.id && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-solar" />
            )}
          </button>
        ))}
      </div>
      <div className="pt-4" role="tabpanel">
        {tabs.find((t) => t.id === activeId)?.content}
      </div>
    </div>
  );
}
