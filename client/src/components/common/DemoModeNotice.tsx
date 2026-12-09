import React from 'react';
import { Info } from 'lucide-react';
import { isDemoModeActive } from '../../services/api';

interface DemoModeNoticeProps {
  compact?: boolean;
}

export const DemoModeNotice: React.FC<DemoModeNoticeProps> = ({ compact = false }) => {
  if (!isDemoModeActive()) return null;

  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 text-amber-900 ${
        compact ? 'px-3 py-2 text-[11px]' : 'px-4 py-2.5 text-xs mb-4'
      }`}
    >
      <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
      <p className="leading-relaxed">
        <span className="font-bold">Interactive Browser Demo Mode:</span>{' '}
        Data and GramSure verifications are saved locally in your browser storage for demonstration and do not represent a live official Gram Panchayat server record.
      </p>
    </div>
  );
};
