import React from 'react';
import {
  ComplaintCredibility,
  CredibilityLevel,
  GramSureVerificationStatus,
} from '../../types';
import {
  ShieldCheck,
  Users,
  HelpCircle,
  ClipboardCheck,
  Clock,
} from 'lucide-react';
import {
  computeComplaintCredibility,
  normalizeVerificationStatus,
  VERIFICATION_STATUS_META,
} from '../../utils/credibility';
import { useLanguage } from '../../i18n/LanguageContext';

const CREDIBILITY_LABEL_KEYS: Record<CredibilityLevel, string> = {
  HIGH: 'det.vs.COMMUNITY_CORROBORATED.label',
  MEDIUM: 'det.cred.partial',
  LOW: 'det.vs.AWAITING_COMMUNITY_INPUT.label',
};

interface CredibilityBadgeProps {
  credibility?: ComplaintCredibility | null;
  verificationStatus?: GramSureVerificationStatus | string | null;
  voteCount?: number;
  imageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status?: string;
  size?: 'sm' | 'md';
}

export const VerificationStatusBadge: React.FC<{
  verificationStatus?: GramSureVerificationStatus | string | null;
  size?: 'sm' | 'md';
}> = ({ verificationStatus, size = 'sm' }) => {
  const { t } = useLanguage();
  const normalized = normalizeVerificationStatus(verificationStatus);
  const meta = VERIFICATION_STATUS_META[normalized];

  const icons: Record<GramSureVerificationStatus, React.ReactNode> = {
    AWAITING_COMMUNITY_INPUT: <Clock className="w-3.5 h-3.5 flex-shrink-0" />,
    COMMUNITY_CORROBORATED: <Users className="w-3.5 h-3.5 flex-shrink-0" />,
    FIELD_VERIFICATION_REQUIRED: <ClipboardCheck className="w-3.5 h-3.5 flex-shrink-0" />,
    OFFICIALLY_VERIFIED: <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />,
  };

  const sizeCls =
    size === 'md'
      ? 'text-xs px-2.5 py-1 gap-1.5 font-semibold'
      : 'text-[11px] px-2 py-0.5 gap-1 font-semibold';

  return (
    <span
      title={t(`det.vs.${normalized}.desc`)}
      className={`inline-flex items-center rounded-full border whitespace-nowrap ${meta.bg} ${meta.text} ${meta.border} ${sizeCls}`}
    >
      {icons[normalized]}
      <span>{t(`det.vs.${normalized}.label`)}</span>
    </span>
  );
};

export const CredibilityBadge: React.FC<CredibilityBadgeProps> = ({
  credibility,
  verificationStatus,
  voteCount,
  imageUrl,
  latitude,
  longitude,
  status,
  size = 'sm',
}) => {
  const { t } = useLanguage();
  if (verificationStatus) {
    return <VerificationStatusBadge verificationStatus={verificationStatus} size={size} />;
  }

  const resolved =
    credibility ||
    computeComplaintCredibility({
      voteCount,
      imageUrl,
      latitude,
      longitude,
      status,
    });

  const configs: Record<
    CredibilityLevel,
    { bg: string; text: string; border: string; icon: React.ReactNode }
  > = {
    HIGH: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      icon: <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />,
    },
    MEDIUM: {
      bg: 'bg-cyan-50',
      text: 'text-cyber-blue',
      border: 'border-cyan-200',
      icon: <Users className="w-3.5 h-3.5 flex-shrink-0" />,
    },
    LOW: {
      bg: 'bg-slate-100',
      text: 'text-slate-600',
      border: 'border-slate-200',
      icon: <HelpCircle className="w-3.5 h-3.5 flex-shrink-0" />,
    },
  };

  const cfg = configs[resolved.level];

  // Rebuild the tooltip from the signals so it follows the chosen language.
  const signals: string[] = [
    resolved.voteCount > 0
      ? t(resolved.voteCount === 1 ? 'det.cred.responses.one' : 'det.cred.responses.many', {
          count: resolved.voteCount,
        })
      : t('det.cred.noResponses'),
  ];
  if (resolved.hasPhoto) signals.push(t('det.cred.photo'));
  if (resolved.hasGps) signals.push(t('det.cred.gps'));
  const sizeCls =
    size === 'md'
      ? 'text-xs px-2.5 py-1 gap-1.5 font-semibold'
      : 'text-[11px] px-2 py-0.5 gap-1 font-semibold';

  return (
    <span
      title={signals.join(' • ')}
      className={`inline-flex items-center rounded-full border whitespace-nowrap ${cfg.bg} ${cfg.text} ${cfg.border} ${sizeCls}`}
    >
      {cfg.icon}
      <span>{t(CREDIBILITY_LABEL_KEYS[resolved.level])}</span>
    </span>
  );
};
