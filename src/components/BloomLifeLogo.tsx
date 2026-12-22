import React from 'react';

export const BloomLifeLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div className="flex flex-col items-start select-none shrink-0">
      <img
        src="/bloomlife-logo.png"
        alt="BloomLife Hospital"
        className={compact ? 'h-8 w-auto object-contain' : 'h-9 w-auto object-contain'}
      />
      {!compact && (
        <p className="text-[8.5px] font-semibold tracking-[0.14em] text-[#475569] uppercase mt-0.5 pl-[42px]">
          GENERAL MEDICINE &amp; SURGERIES
        </p>
      )}
    </div>
  );
};
