import React, { useState } from 'react';
import {
  Camera,
  Calendar,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { SupportingEvidenceItem } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { resolveComplaintImageUrl } from '../../utils/media';
import { FileUpload } from '../common/FileUpload';
import { Button } from '../common/Button';

interface SupportingEvidenceSectionProps {
  complaintStatus: string;
  evidence: SupportingEvidenceItem[];
  canAddEvidence?: boolean;
  onAddEvidence?: (formData: FormData) => Promise<void>;
  onDeleteEvidence?: (evidenceId: string) => Promise<void>;
}

const getDefaultObservedAt = () => {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
};

export const SupportingEvidenceSection: React.FC<SupportingEvidenceSectionProps> = ({
  complaintStatus,
  evidence,
  canAddEvidence = true,
  onAddEvidence,
  onDeleteEvidence,
}) => {
  const { isAuthenticated, user } = useAuth();
  const isClosed = complaintStatus === 'RESOLVED' || complaintStatus === 'REJECTED';

  const [formOpen, setFormOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [explanation, setExplanation] = useState('');
  const [observedAt, setObservedAt] = useState(getDefaultObservedAt());
  const [landmark, setLandmark] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setFormError('GPS location is not supported in this browser.');
      return;
    }
    setLocating(true);
    setFormError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocating(false);
      },
      () => {
        setFormError('Unable to read GPS location. You may enter coordinates manually or skip GPS.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddEvidence) return;
    setFormError(null);

    if (explanation.trim().length < 10) {
      setFormError('Please enter at least 10 characters explaining what you observed.');
      return;
    }
    if (!observedAt) {
      setFormError('Please select when you observed the issue.');
      return;
    }

    const formData = new FormData();
    formData.append('explanation', explanation.trim());
    formData.append('observedAt', new Date(observedAt).toISOString());
    if (landmark.trim()) formData.append('landmark', landmark.trim());
    if (latitude.trim() && longitude.trim()) {
      formData.append('latitude', latitude.trim());
      formData.append('longitude', longitude.trim());
    }
    if (selectedFile) {
      formData.append('image', selectedFile);
    }

    setSubmitting(true);
    try {
      await onAddEvidence(formData);
      setExplanation('');
      setLandmark('');
      setLatitude('');
      setLongitude('');
      setSelectedFile(null);
      setObservedAt(getDefaultObservedAt());
      setFormOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'Could not submit supporting evidence.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (evidenceId: string) => {
    if (!onDeleteEvidence) return;
    setDeletingId(evidenceId);
    try {
      await onDeleteEvidence(evidenceId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Camera className="w-4 h-4 text-cyber-blue" />
            Supporting Citizen Evidence ({evidence.length})
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Privacy-safe community photos, observation timestamps, and nearby landmark notes.
          </p>
        </div>

        {canAddEvidence && onAddEvidence && isAuthenticated && !isClosed && (
          <Button
            type="button"
            variant={formOpen ? 'ghost' : 'outline'}
            size="sm"
            onClick={() => setFormOpen((v) => !v)}
            leftIcon={formOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          >
            {formOpen ? 'Cancel' : 'Add Evidence'}
          </Button>
        )}
      </div>

      {/* Add Supporting Evidence Form */}
      {formOpen && onAddEvidence && (
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4"
        >
          <div className="text-xs font-bold text-slate-800">
            Submit Additional Field Observation
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Optional Photo Evidence (JPG, PNG, WEBP up to 5 MB)
            </label>
            <FileUpload selectedFile={selectedFile} onFileSelect={setSelectedFile} />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              What did you observe? *
            </label>
            <textarea
              required
              rows={3}
              maxLength={600}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Describe specific site conditions, safety hazards, timing, or exact problem extent..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Observed Date & Time *
              </label>
              <input
                type="datetime-local"
                required
                value={observedAt}
                onChange={(e) => setObservedAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Nearby Landmark (Optional)
              </label>
              <input
                type="text"
                maxLength={160}
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g., Opposite ZP School Gate, Ward 4"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700">
                GPS Coordinates (Optional)
              </label>
              <button
                type="button"
                onClick={handleCaptureGps}
                disabled={locating}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-cyber-blue hover:border-cyber-cyan"
              >
                {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                Use Current GPS
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="Latitude (e.g. 18.5204)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="Longitude (e.g. 73.8567)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" isLoading={submitting}>
              Submit Evidence
            </Button>
          </div>
        </form>
      )}

      {/* Evidence Gallery / List */}
      {evidence.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-center text-xs text-slate-500">
          No additional supporting citizen evidence has been attached yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {evidence.map((ev) => {
            const imgSrc = resolveComplaintImageUrl(ev.imageUrl);
            const canDelete =
              Boolean(onDeleteEvidence) &&
              Boolean(user) &&
              (user?.role === 'ADMIN' || Boolean(ev.isOwnEvidence) || ev.user?.id === user?.id);

            return (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden flex flex-col justify-between"
              >
                {imgSrc ? (
                  <a
                    href={imgSrc}
                    target="_blank"
                    rel="noreferrer"
                    className="block h-44 bg-slate-100 overflow-hidden relative group"
                  >
                    <img
                      src={imgSrc}
                      alt={ev.landmark || 'Supporting citizen observation'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-semibold inline-flex items-center gap-1">
                      <ImageIcon className="w-3 h-3" /> Open Full
                    </span>
                  </a>
                ) : null}

                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-800">
                        <UserCheck className="w-3.5 h-3.5 text-cyber-blue" />
                        {ev.user?.name || 'Verified Citizen'}
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(ev.id)}
                          disabled={deletingId === ev.id}
                          className="text-rose-600 hover:text-rose-700 p-1 rounded hover:bg-rose-50"
                          title="Delete supporting evidence"
                          aria-label="Delete supporting evidence"
                        >
                          {deletingId === ev.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">{ev.explanation}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 space-y-1 text-[11px] text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>Observed: {new Date(ev.observedAt).toLocaleString()}</span>
                    </div>
                    {ev.landmark && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>Landmark: {ev.landmark}</span>
                      </div>
                    )}
                    {ev.latitude !== null &&
                      ev.latitude !== undefined &&
                      ev.longitude !== null &&
                      ev.longitude !== undefined && (
                        <a
                          href={`https://www.google.com/maps?q=${ev.latitude},${ev.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-cyber-blue font-semibold hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          View GPS ({ev.latitude.toFixed(4)}, {ev.longitude.toFixed(4)})
                        </a>
                      )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
