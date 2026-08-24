'use client'

interface ToggleTabsProps {
  tabs: string[];
  activeTab: string;
  onChange: (tab: string) => void;
}

export const ToggleTabs = ({ tabs, activeTab, onChange }: ToggleTabsProps) => {
  return (
    <div className="inline-flex items-center gap-1 rounded-3xl border border-[#d8d8d8] bg-white p-1">
      {tabs.map((tab) => {
        const isActive = tab === activeTab;

        return (
          <button
            key={tab}
            type="button"
            onClick={() => onChange(tab)}
            className={`rounded-3xl px-5 py-2 font-manrope text-base font-medium transition-colors ${
              isActive
                ? "bg-[#298ee6] text-white"
                : "text-[#808080] hover:text-[#595959]"
            }`}
          >
            {tab}
          </button>
        );
      })}
    </div>
  );
};
