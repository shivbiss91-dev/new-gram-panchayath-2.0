import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { complaintApi } from '../../services/api';
import { ComplaintCategory, Complaint } from '../../types';
import { useToast } from '../../context/ToastContext';
import {
  MapPin,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Navigation,
  Image as ImageIcon,
  Check,
  ShieldCheck,
  ThumbsUp,
  Users,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { FileUpload } from '../../components/common/FileUpload';
import { StatusBadge } from '../../components/common/StatusBadge';
import { CategoryBadge } from '../../components/common/CategoryBadge';
import { useLanguage } from '../../i18n/LanguageContext';

const STEPS = [
  { num: 1, titleKey: 'sub.wizard.step1Name' },
  { num: 2, titleKey: 'sub.wizard.step2Name' },
  { num: 3, titleKey: 'sub.wizard.step3Name' },
];

const CATEGORIES: ComplaintCategory[] = [
  'Road Issues',
  'Street Light Problems',
  'Water Supply Issues',
  'Drainage & Sanitation',
  'Waste Management',
  'Public Facilities',
  'Other',
];

export const SubmitComplaintPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { success, error: toastError } = useToast();
  const { t } = useLanguage();

  const preselectedCategory = (searchParams.get('category') as ComplaintCategory) || 'Road Issues';

  // Multi-step wizard state
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Form Fields
  const [category, setCategory] = useState<ComplaintCategory>(preselectedCategory);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<string>('');
  const [longitude, setLongitude] = useState<string>('');
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);
  const [similarComplaints, setSimilarComplaints] = useState<Complaint[]>([]);
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('category')) {
      const cat = searchParams.get('category') as ComplaintCategory;
      if (CATEGORIES.includes(cat)) {
        setCategory(cat);
      }
    }
  }, [searchParams]);

  // Fetch similar open complaints in Step 1 to prevent duplicates & let citizens confirm existing issues
  useEffect(() => {
    if (step !== 1 || submittedComplaint) return;
    let active = true;
    const timer = setTimeout(() => {
      complaintApi
        .getSimilarComplaints({ category, search: title.trim() || undefined })
        .then((res) => {
          if (active && res.success && res.data) {
            setSimilarComplaints(res.data);
          }
        })
        .catch(() => {});
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, title, step, submittedComplaint]);

  const handleConfirmExisting = async (complaintId: string) => {
    setVotingId(complaintId);
    try {
      const res = await complaintApi.toggleVote(complaintId);
      if (res.success && res.data) {
        success(t(res.data.voted ? 'sub.toast.confirmRecorded' : 'sub.toast.confirmRemoved'));
        setSimilarComplaints((prev) =>
          prev.map((item) =>
            item.id === complaintId
              ? {
                  ...item,
                  voteCount: res.data!.voteCount,
                  userHasVoted: res.data!.voted,
                  credibility: res.data!.credibility,
                }
              : item
          )
        );
      }
    } catch (err: any) {
      toastError(err.message || t('sub.toast.confirmFailed'));
    } finally {
      setVotingId(null);
    }
  };

  // GPS auto-detection
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toastError(t('sub.toast.gpsUnsupported'));
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setIsLocating(false);
        success(t('sub.toast.gpsSuccess'));
      },
      (err) => {
        setIsLocating(false);
        toastError(t(err.code === err.PERMISSION_DENIED ? 'sub.toast.gpsDenied' : 'sub.toast.gpsFailed'));
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Step 1 validation
  const validateStep1 = () => {
    if (!title.trim() || title.trim().length < 5) {
      toastError(t('sub.validation.titleMin'));
      return false;
    }
    if (!description.trim() || description.trim().length < 10) {
      toastError(t('sub.validation.descMin'));
      return false;
    }
    return true;
  };

  // Step 2 validation
  const validateStep2 = () => {
    if (!location.trim() || location.trim().length < 4) {
      toastError(t('sub.validation.locationRequired'));
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleBack = () => {
    if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('location', location.trim());

      if (latitude) formData.append('latitude', latitude);
      if (longitude) formData.append('longitude', longitude);
      if (imageFile) formData.append('image', imageFile);

      const res = await complaintApi.createComplaint(formData);
      if (res.success && res.data) {
        success(t('sub.toast.submitted'));
        setSubmittedComplaint(res.data);
      } else {
        toastError(res.message || t('sub.toast.submitFailed'));
      }
    } catch (err: any) {
      toastError(err.message || t('sub.toast.submitFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // If complaint was submitted, show confirmation screen
  if (submittedComplaint) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-card text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <Check className="w-8 h-8 stroke-[3]" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              {t('sub.success.badge')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
              {t('sub.success.title')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-2 max-w-md mx-auto">
              {t('sub.success.desc')}
            </p>
          </div>

          {/* Details Card */}
          <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200/80 text-left space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
              <span className="text-xs text-slate-400 font-bold uppercase">{t('sub.field.complaintId')}</span>
              <span className="font-mono text-base font-extrabold text-cyber-blue">
                {submittedComplaint.complaintNumber}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
              <span className="text-xs text-slate-400 font-bold uppercase">{t('sub.field.category')}</span>
              <CategoryBadge category={submittedComplaint.category} size="sm" />
            </div>
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
              <span className="text-xs text-slate-400 font-bold uppercase">{t('sub.field.priority')}</span>
              <span className="text-xs font-semibold text-slate-600 bg-slate-200/60 px-2.5 py-0.5 rounded-full">
                {t('sub.success.priorityPending')}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
              <span className="text-xs text-slate-400 font-bold uppercase">{t('sub.field.issueTitle')}</span>
              <span className="text-xs font-bold text-slate-800 truncate max-w-[250px]">
                {submittedComplaint.title}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-bold uppercase">{t('sub.success.initialStatus')}</span>
              <StatusBadge status={submittedComplaint.status} size="sm" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link to={`/citizen/complaints/${submittedComplaint.id}`}>
              <Button size="lg" variant="primary">
                <span>{t('sub.success.viewDetails')}</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>

            <Link to={`/track?id=${submittedComplaint.complaintNumber}`}>
              <Button size="lg" variant="outline">
                <span>{t('nav.trackComplaint')}</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-6 space-y-8">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {t('sub.wizard.pageTitle')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {t('sub.wizard.pageSubtitle')}
        </p>
      </div>

      {/* Stepper Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="grid grid-cols-3 gap-2">
          {STEPS.map((s) => {
            const isDone = s.num < step;
            const isCurrent = s.num === step;
            return (
              <div
                key={s.num}
                className={`flex items-center gap-2.5 p-2 rounded-xl transition-all ${
                  isCurrent
                    ? 'bg-cyan-50 border border-cyber-cyan/30 text-cyber-deep font-bold'
                    : isDone
                    ? 'text-emerald-700 font-medium'
                    : 'text-slate-400 font-medium'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    isDone
                      ? 'bg-emerald-500 text-white'
                      : isCurrent
                      ? 'bg-cyber-cyan text-cyber-deep shadow-sm'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : s.num}
                </div>
                <span className="text-xs truncate hidden sm:inline">{t(s.titleKey)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Wizard Step Container */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-card space-y-6">
        {/* STEP 1: Basic Details */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t('sub.wizard.step1Title')}</h3>
              <p className="text-xs text-slate-500">
                {t('sub.wizard.step1Desc')}
              </p>
            </div>

            {/* Category selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                {t('sub.form.categoryLabel')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CATEGORIES.map((cat) => {
                  const isSelected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`flex items-center justify-between p-3 rounded-xl border text-left text-xs font-semibold transition-all ${
                        isSelected
                          ? 'bg-cyan-50/80 border-cyber-cyan text-cyber-deep shadow-sm ring-1 ring-cyber-cyan'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                      }`}
                    >
                      <CategoryBadge category={cat} size="sm" />
                      {isSelected && <Check className="w-4 h-4 text-cyber-blue" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('sub.form.titleLabel')}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('sub.form.titlePlaceholder')}
                maxLength={150}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan focus:border-transparent"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                {t('sub.form.titleCount', { count: title.length })}
              </span>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('sub.form.descLabel')}
              </label>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('sub.form.descPlaceholder')}
                maxLength={2000}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan focus:border-transparent"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                {t('sub.form.descCount', { count: description.length })}
              </span>
            </div>

            {/* Similar Open Issues Suggestion */}
            {similarComplaints.length > 0 && (
              <div className="rounded-2xl bg-cyan-50/60 border border-cyber-cyan/30 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-cyber-blue flex-shrink-0" />
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900">
                        {t('sub.similar.title')}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {t('sub.similar.desc')}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/citizen/community"
                    className="text-[11px] font-bold text-cyber-blue hover:underline"
                  >
                    {t('sub.similar.browseAll')} &rarr;
                  </Link>
                </div>

                <div className="space-y-2">
                  {similarComplaints.map((item) => {
                    const count = item.voteCount ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="bg-white rounded-xl border border-slate-200/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] font-bold text-cyber-blue">
                              {item.complaintNumber}
                            </span>
                            <StatusBadge status={item.status} size="sm" />
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              {t(count === 1 ? 'sub.similar.confirmationOne' : 'sub.similar.confirmationMany', { count })}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-800 truncate mt-1">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{item.location}</p>
                        </div>

                        {item.isOwnComplaint ? (
                          <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl flex-shrink-0">
                            {t('sub.similar.yourReport')}
                          </span>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant={item.userHasVoted ? 'primary' : 'outline'}
                            isLoading={votingId === item.id}
                            onClick={() => handleConfirmExisting(item.id)}
                            leftIcon={<ThumbsUp className="w-3.5 h-3.5" />}
                            className="flex-shrink-0"
                          >
                            {t(item.userHasVoted ? 'sub.similar.confirmed' : 'sub.similar.confirmIssue', { count })}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Location & Photo */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t('sub.wizard.step2Title')}</h3>
              <p className="text-xs text-slate-500">
                {t('sub.wizard.step2Desc')}
              </p>
            </div>

            {/* Address / Landmark */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('sub.form.locationLabel')}
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={t('sub.form.locationPlaceholder')}
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan focus:border-transparent"
                />
              </div>
            </div>

            {/* GPS coordinates & Auto-detect button */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">
                    {t('sub.gps.title')}
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    {t('sub.gps.desc')}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isLoading={isLocating}
                  onClick={handleDetectLocation}
                  leftIcon={<Navigation className="w-3.5 h-3.5 text-cyber-blue" />}
                >
                  {t('sub.gps.useMyLocation')}
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder={t('sub.gps.latPlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                />
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder={t('sub.gps.lngPlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                />
              </div>
            </div>

            {/* Photo Upload */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('sub.form.photoLabel')}
              </label>
              <FileUpload
                selectedFile={imageFile}
                onFileSelect={(file) => setImageFile(file)}
              />
            </div>
          </div>
        )}

        {/* STEP 3: Review & Submit */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t('sub.wizard.step3Title')}</h3>
              <p className="text-xs text-slate-500">
                {t('sub.wizard.step3Desc')}
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200/80 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase">{t('sub.field.category')}</span>
                <CategoryBadge category={category} size="md" />
              </div>

              <div className="border-b border-slate-200/60 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase block mb-1">
                  {t('sub.field.issueTitle')}
                </span>
                <p className="text-sm font-bold text-slate-900">{title}</p>
              </div>

              <div className="border-b border-slate-200/60 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase block mb-1">
                  {t('sub.field.location')}
                </span>
                <p className="text-xs font-semibold text-slate-700">{location}</p>
                {(latitude || longitude) && (
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    {t('sub.review.coordinates')}: {latitude || '-'}, {longitude || '-'}
                  </span>
                )}
              </div>

              <div className="border-b border-slate-200/60 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase block mb-1">
                  {t('sub.field.description')}
                </span>
                <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                  {description}
                </p>
              </div>

              {imageFile && (
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase block mb-1">
                    {t('sub.review.attachedPhoto')}
                  </span>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <ImageIcon className="w-4 h-4 text-cyber-blue" />
                    <span>{imageFile.name} ({(imageFile.size / (1024 * 1024)).toFixed(2)} MB)</span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-cyan-50 border border-cyber-cyan/30 text-xs text-slate-700 flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-cyber-blue flex-shrink-0 mt-0.5" />
              <span>
                {t('sub.review.certify')}
              </span>
            </div>
          </div>
        )}

        {/* Wizard Footer Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleBack}
              disabled={isSubmitting}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              {t('action.back')}
            </Button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleNext}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {t('sub.wizard.continueTo', { step: step + 1 })}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              onClick={handleSubmit}
              rightIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              {t('nav.submitComplaint')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
