import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Loader2,
  Sparkles,
  Cpu,
  Wand2,
  Trash2,
} from 'lucide-react';
import { Button } from '../common/Button';
import { useLanguage } from '../../i18n/LanguageContext';
import { checkPhoto, photoMatchesCategory, PhotoCheckResult } from '../../ai/photoCheck';
import { aiApi, AiPhotoAnalysis } from '../../services/api';
import type { ComplaintCategory } from '../../types';

interface PhotoCheckPanelProps {
  file: File;
  category: ComplaintCategory;
  title: string;
  description: string;
  onCategoryChange: (category: ComplaintCategory) => void;
  onApplySuggestion: (title: string, description: string) => void;
  onRemovePhoto: () => void;
}

type LocalState =
  | { kind: 'loading'; percent: number | null }
  | { kind: 'done'; result: PhotoCheckResult }
  | { kind: 'error' };

const SEVERITY_STYLE: Record<AiPhotoAnalysis['severity'], string> = {
  low: 'bg-slate-100 text-slate-700 border-slate-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  high: 'bg-orange-50 text-orange-700 border-orange-200',
  critical: 'bg-rose-50 text-rose-700 border-rose-200',
};

/** Checks that a complaint photo really shows the reported problem. */
export const PhotoCheckPanel: React.FC<PhotoCheckPanelProps> = ({
  file,
  category,
  title,
  description,
  onCategoryChange,
  onApplySuggestion,
  onRemovePhoto,
}) => {
  const { t, lang } = useLanguage();
  const [local, setLocal] = useState<LocalState>({ kind: 'loading', percent: null });
  const [dismissed, setDismissed] = useState(false);

  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiRunning, setAiRunning] = useState(false);
  const [aiResult, setAiResult] = useState<AiPhotoAnalysis | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // On-device check whenever the photo changes.
  useEffect(() => {
    let active = true;
    setLocal({ kind: 'loading', percent: null });
    setDismissed(false);
    setAiResult(null);
    setAiError(null);
    checkPhoto(file, (percent) => active && setLocal({ kind: 'loading', percent }))
      .then((result) => active && setLocal({ kind: 'done', result }))
      .catch((err) => {
        console.warn('[Photo check] On-device check failed:', err);
        if (active) setLocal({ kind: 'error' });
      });
    return () => {
      active = false;
    };
  }, [file]);

  useEffect(() => {
    aiApi
      .getStatus()
      .then((res) => setAiEnabled(Boolean(res.data?.enabled)))
      .catch(() => setAiEnabled(false));
  }, []);

  const runAi = async () => {
    setAiRunning(true);
    setAiError(null);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('category', category);
      fd.append('title', title);
      fd.append('description', description);
      fd.append('lang', lang);
      const res = await aiApi.analyzePhoto(fd);
      if (res.success && res.data) setAiResult(res.data);
      else setAiError(res.message || t('photo.ai.failed'));
    } catch (err: any) {
      setAiError(err.message || t('photo.ai.failed'));
    } finally {
      setAiRunning(false);
    }
  };

  const groupLabel = (group: string) =>
    group in { indoor: 1, person: 1, food: 1, screen: 1, animal: 1, other: 1 }
      ? t(`photo.group.${group}`)
      : t(`category.${group}`);

  return (
    <div className="space-y-3" aria-live="polite">
      {/* On-device result */}
      {local.kind === 'loading' && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
          <Loader2 className="w-4 h-4 text-cyber-blue animate-spin flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-slate-800">{t('photo.checking')}</p>
            {local.percent !== null && local.percent < 100 && (
              <p className="text-[11px] text-slate-500 mt-0.5">
                {t('photo.downloadingModel', { percent: local.percent })}
              </p>
            )}
          </div>
        </div>
      )}

      {local.kind === 'error' && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500">
          <Cpu className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{t('photo.checkUnavailable')}</span>
        </div>
      )}

      {local.kind === 'done' && !dismissed && (() => {
        const r = local.result;
        if (!r.isCivic) {
          return (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-rose-800">{t('photo.notCivic.title')}</p>
                  <p className="text-[11px] text-rose-700 mt-0.5">
                    {t('photo.notCivic.desc', { subject: groupLabel(r.topGroup) })}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pl-7">
                <Button type="button" size="sm" variant="outline" onClick={onRemovePhoto} leftIcon={<Trash2 className="w-3.5 h-3.5" />}>
                  {t('photo.removePhoto')}
                </Button>
                <button
                  type="button"
                  onClick={() => setDismissed(true)}
                  className="text-[11px] font-semibold text-rose-700 hover:underline px-2"
                >
                  {t('photo.keepAnyway')}
                </button>
              </div>
            </div>
          );
        }
        if (!photoMatchesCategory(r, category)) {
          return (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <div>
                  <p className="text-xs font-bold text-amber-900">{t('photo.mismatch.title')}</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    {t('photo.mismatch.desc', {
                      detected: t(`category.${r.suggestedCategory}`),
                      chosen: t(`category.${category}`),
                    })}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pl-7">
                <Button type="button" size="sm" variant="primary" onClick={() => onCategoryChange(r.suggestedCategory)}>
                  {t('photo.mismatch.switch', { category: t(`category.${r.suggestedCategory}`) })}
                </Button>
                <button
                  type="button"
                  onClick={() => setDismissed(true)}
                  className="text-[11px] font-semibold text-amber-800 hover:underline px-2"
                >
                  {t('photo.keepCategory')}
                </button>
              </div>
            </div>
          );
        }
        return (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <div>
              <p className="text-xs font-bold text-emerald-800">
                {t('photo.verified.title', { category: t(`category.${r.suggestedCategory}`) })}
              </p>
              <p className="text-[11px] text-emerald-700 mt-0.5">
                {t('photo.verified.desc', { percent: Math.round(r.suggestedScore * 100) })}
              </p>
            </div>
          </div>
        );
      })()}

      {local.kind === 'done' && (
        <p className="text-[10px] text-slate-400 flex items-center gap-1">
          <Cpu className="w-3 h-3" />
          {t('photo.onDeviceNote')}
        </p>
      )}

      {/* Optional server-side Claude analysis */}
      {aiEnabled && !aiResult && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-violet-200 bg-violet-50/60">
          <div className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-violet-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-violet-900">{t('photo.ai.title')}</p>
              <p className="text-[11px] text-violet-700">{t('photo.ai.desc')}</p>
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" isLoading={aiRunning} onClick={runAi} className="flex-shrink-0">
            {t('photo.ai.run')}
          </Button>
        </div>
      )}
      {aiError && <p className="text-[11px] font-semibold text-rose-600">{aiError}</p>}

      {aiResult && (
        <div className="p-4 rounded-xl border border-violet-200 bg-white space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-600" />
            <span className="text-xs font-bold text-violet-900">{t('photo.ai.resultTitle')}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${SEVERITY_STYLE[aiResult.severity]}`}>
              {t(`photo.severity.${aiResult.severity}`)}
            </span>
            <span className="text-[10px] font-semibold text-slate-500">{aiResult.detected_subject}</span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">{aiResult.summary}</p>
          {aiResult.safety_warning && (
            <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2 flex gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              {aiResult.safety_warning}
            </p>
          )}
          {aiResult.is_civic_issue && !aiResult.matches_category && aiResult.suggested_category !== category && (
            <Button type="button" size="sm" variant="outline" onClick={() => onCategoryChange(aiResult.suggested_category)}>
              {t('photo.mismatch.switch', { category: t(`category.${aiResult.suggested_category}`) })}
            </Button>
          )}
          {aiResult.is_civic_issue && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1.5">
              <p className="text-[10px] font-bold uppercase text-slate-400">{t('photo.ai.suggestedText')}</p>
              <p className="text-xs font-bold text-slate-900">{aiResult.suggested_title}</p>
              <p className="text-[11px] text-slate-600 leading-relaxed">{aiResult.suggested_description}</p>
              <Button
                type="button"
                size="sm"
                variant="primary"
                leftIcon={<Wand2 className="w-3.5 h-3.5" />}
                onClick={() => onApplySuggestion(aiResult.suggested_title, aiResult.suggested_description)}
              >
                {t('photo.ai.useSuggestion')}
              </Button>
            </div>
          )}
          <p className="text-[10px] text-slate-400">{t('photo.ai.disclaimer')}</p>
        </div>
      )}
    </div>
  );
};
