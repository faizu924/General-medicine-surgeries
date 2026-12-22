import React from 'react';

type BadgeTone = 'blue' | 'green' | 'red' | 'amber' | 'gray';

const TONE_CLASSES: Record<BadgeTone, string> = {
  blue: 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]',
  green: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
  red: 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]',
  amber: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  gray: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
};

const STATUS_MAP: Record<string, BadgeTone> = {
  Completed: 'green',
  Reviewed: 'green',
  Ready: 'green',
  'Cleared for Surgery': 'green',
  Stable: 'green',
  Improving: 'green',
  Normal: 'green',
  Signed: 'green',
  'Discharge Ready': 'green',
  'In Progress': 'blue',
  'In Consultation': 'blue',
  Arrived: 'blue',
  Scheduled: 'blue',
  Processed: 'blue',
  OPD: 'blue',
  Upcoming: 'blue',
  'Post-Op': 'blue',
  'Post-op Care': 'blue',
  IPD: 'blue',
  Admitted: 'blue',
  Draft: 'gray',
  'Pre-op Pending': 'amber',
  Pending: 'amber',
  Waiting: 'amber',
  'Pending Collection': 'amber',
  Requested: 'amber',
  'Requires Review': 'amber',
  Guarded: 'amber',
  Urgent: 'amber',
  High: 'red',
  Abnormal: 'red',
  Significant: 'red',
  Overdue: 'red',
  Critical: 'red',
  Emergency: 'red',
  Cancelled: 'gray',
  Discharged: 'gray',
  Routine: 'gray',
};

export const StatusBadge: React.FC<{
  status: string;
  tone?: BadgeTone;
  className?: string;
}> = ({ status, tone, className = '' }) => {
  const resolvedTone = tone ?? STATUS_MAP[status] ?? 'gray';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border whitespace-nowrap ${TONE_CLASSES[resolvedTone]} ${className}`}
    >
      {status}
    </span>
  );
};
