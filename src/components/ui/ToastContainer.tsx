import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useClinicalStore } from '../../store/useClinicalStore';

export const ToastContainer: React.FC = () => {
  const toasts = useClinicalStore((s) => s.toasts);
  const dismissToast = useClinicalStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const styles =
          t.type === 'success'
            ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#14532D]'
            : t.type === 'error'
              ? 'bg-[#FEE2E2] border-[#FECACA] text-[#991B1B]'
              : 'bg-[#E0F2FE] border-[#7DD3FC] text-[#0C4A6E]';
        const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-md backdrop-blur-md text-[13px] font-medium ${styles}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{t.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
