import React from 'react';

export interface PatientQueueItem {
  id: string;
  name: string;
  subtitle: string;
}

interface PatientQueueSidebarProps {
  title?: string;
  items: PatientQueueItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/**
 * Shared numbered patient list sidebar used across clinical queue pages.
 */
export const PatientQueueSidebar: React.FC<PatientQueueSidebarProps> = ({
  title = 'Patient List',
  items,
  selectedId,
  onSelect,
}) => {
  return (
    <aside className="lg:col-span-3 glass-card rounded-[22px] p-4 space-y-2.5">
      <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#64748B] px-1">
        {title} ({items.length})
      </h2>
      <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-0.5">
        {items.map((item, idx) => {
          const active = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                active
                  ? 'bg-[#DCFCE7]/75 border-[#22C55E] shadow-xs'
                  : 'bg-white/80 border-[#EEF2F6] hover:bg-[#E0F2FE]/60 hover:border-[#7DD3FC]'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                  active
                    ? 'bg-[#16A34A] text-white'
                    : 'bg-white border border-[#E5E7EB] text-[#475569]'
                }`}
              >
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[#172033] truncate">{item.name}</p>
                <p className="text-[11px] text-[#64748B] truncate">{item.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
};
