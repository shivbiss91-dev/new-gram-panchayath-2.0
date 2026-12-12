import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, RefreshCw, ExternalLink, Crosshair, ChevronDown } from 'lucide-react';
import { Button } from '../common/Button';
import { useLanguage } from '../../i18n/LanguageContext';
import { reverseGeocode, PlaceInfo } from '../../services/geocoding';

interface LocationPickerProps {
  location: string;
  onLocationChange: (value: string) => void;
  latitude: string;
  longitude: string;
  onCoordinatesChange: (lat: string, lng: string) => void;
}

type Status = 'idle' | 'locating' | 'naming' | 'done' | 'error';

/** Stop refining once the fix is this accurate (metres). */
const GOOD_ACCURACY_M = 15;
/** Keep refining for at most this long once we have a first fix. */
const REFINE_MS = 12000;
/** Give up entirely if no fix arrives in this time. */
const HARD_TIMEOUT_MS = 30000;

function accuracyTone(m: number): string {
  if (m <= 20) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (m <= 100) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-rose-50 text-rose-700 border-rose-200';
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  location,
  onLocationChange,
  latitude,
  longitude,
  onCoordinatesChange,
}) => {
  const { t, lang } = useLanguage();
  const [status, setStatus] = useState<Status>('idle');
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [place, setPlace] = useState<PlaceInfo | null>(null);
  const [showManual, setShowManual] = useState(false);

  const watchId = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const best = useRef<GeolocationPosition | null>(null);
  const finished = useRef(true);
  // The address we last filled in automatically. If the citizen has not edited
  // the field since, a newer detected address may replace it.
  const autoFilled = useRef<string>('');
  const locationRef = useRef(location);
  locationRef.current = location;

  const stopWatching = () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(() => stopWatching, []);

  const lookUpPlace = async (lat: number, lng: number) => {
    setStatus('naming');
    try {
      const info = await reverseGeocode(lat, lng, lang);
      setPlace(info);
      const current = locationRef.current.trim();
      if (info && (!current || current === autoFilled.current)) {
        onLocationChange(info.fullName);
        autoFilled.current = info.fullName;
      }
      setStatus('done');
      if (!info) setErrorKey('loc.noPlaceName');
    } catch {
      setPlace(null);
      setStatus('done');
      setErrorKey('loc.noPlaceName');
    }
  };

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    stopWatching();
    const pos = best.current;
    if (!pos) {
      setStatus('error');
      setErrorKey('loc.errTimeout');
      return;
    }
    void lookUpPlace(pos.coords.latitude, pos.coords.longitude);
  };

  const detect = () => {
    if (!('geolocation' in navigator)) {
      setStatus('error');
      setErrorKey('loc.errUnsupported');
      return;
    }
    stopWatching();
    best.current = null;
    finished.current = false;
    setPlace(null);
    setAccuracy(null);
    setErrorKey(null);
    setStatus('locating');

    let refineStarted = false;
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        // Keep only the most accurate reading; GPS usually improves over a few seconds.
        if (!best.current || pos.coords.accuracy < best.current.coords.accuracy) {
          best.current = pos;
          setAccuracy(Math.round(pos.coords.accuracy));
          onCoordinatesChange(pos.coords.latitude.toFixed(6), pos.coords.longitude.toFixed(6));
        }
        if (pos.coords.accuracy <= GOOD_ACCURACY_M) {
          finish();
        } else if (!refineStarted) {
          refineStarted = true;
          timers.current.push(window.setTimeout(finish, REFINE_MS));
        }
      },
      (err) => {
        if (best.current) {
          finish();
          return;
        }
        finished.current = true;
        stopWatching();
        setStatus('error');
        setErrorKey(
          err.code === err.PERMISSION_DENIED
            ? 'loc.errDenied'
            : err.code === err.TIMEOUT
            ? 'loc.errTimeout'
            : 'loc.errUnavailable'
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: HARD_TIMEOUT_MS }
    );
    timers.current.push(window.setTimeout(finish, HARD_TIMEOUT_MS));
  };

  // Manually typed coordinates: look up the place name after the user stops typing.
  const [manualLat, setManualLat] = useState(latitude);
  const [manualLng, setManualLng] = useState(longitude);
  useEffect(() => {
    setManualLat(latitude);
    setManualLng(longitude);
  }, [latitude, longitude]);

  const applyManual = () => {
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!manualLat || !manualLng || Number.isNaN(lat) || Number.isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setErrorKey('loc.errInvalidCoords');
      return;
    }
    stopWatching();
    setErrorKey(null);
    setAccuracy(null);
    onCoordinatesChange(lat.toFixed(6), lng.toFixed(6));
    void lookUpPlace(lat, lng);
  };

  const lat = Number(latitude);
  const lng = Number(longitude);
  const hasCoords = latitude !== '' && longitude !== '' && !Number.isNaN(lat) && !Number.isNaN(lng);
  const d = 0.0025;
  const mapSrc = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d},${lat - d},${lng + d},${lat + d}&layer=mapnik&marker=${lat},${lng}`
    : '';

  return (
    <div className="space-y-4">
      {/* Detect button + live status */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-bold text-slate-800 block">{t('loc.title')}</span>
            <span className="text-[11px] text-slate-500 block">{t('loc.desc')}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant={hasCoords ? 'outline' : 'primary'}
            isLoading={status === 'locating' || status === 'naming'}
            onClick={detect}
            leftIcon={
              hasCoords ? <RefreshCw className="w-3.5 h-3.5" /> : <Navigation className="w-3.5 h-3.5" />
            }
            className="flex-shrink-0"
          >
            {t(hasCoords ? 'loc.detectAgain' : 'loc.detect')}
          </Button>
        </div>

        {status === 'locating' && (
          <div className="flex items-center gap-2 text-[11px] text-cyber-blue font-semibold" role="status">
            <Crosshair className="w-3.5 h-3.5 animate-pulse" />
            <span>
              {accuracy === null ? t('loc.waitingGps') : t('loc.refining', { meters: accuracy })}
            </span>
          </div>
        )}
        {status === 'naming' && (
          <div className="flex items-center gap-2 text-[11px] text-cyber-blue font-semibold" role="status">
            <MapPin className="w-3.5 h-3.5 animate-pulse" />
            <span>{t('loc.findingName')}</span>
          </div>
        )}
        {errorKey && (
          <p className="text-[11px] font-semibold text-rose-600" role="alert">
            {t(errorKey)}
          </p>
        )}

        {/* Detected place card */}
        {hasCoords && status !== 'locating' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-3 flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-full bg-cyan-50 text-cyber-blue flex items-center justify-center flex-shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 leading-snug">
                  {place?.primary || t('loc.unnamedPlace')}
                </p>
                {place?.secondary && (
                  <p className="text-[11px] text-slate-600 leading-snug mt-0.5">{place.secondary}</p>
                )}
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  {accuracy !== null && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${accuracyTone(accuracy)}`}
                    >
                      {t('loc.accuracy', { meters: accuracy })}
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400 font-mono">
                    {latitude}, {longitude}
                  </span>
                </div>
                {place && location.trim() !== place.fullName && (
                  <button
                    type="button"
                    onClick={() => {
                      onLocationChange(place.fullName);
                      autoFilled.current = place.fullName;
                    }}
                    className="text-[11px] font-bold text-cyber-blue hover:underline mt-1.5"
                  >
                    {t('loc.useThisAddress')}
                  </button>
                )}
              </div>
            </div>
            <iframe
              title={t('loc.mapTitle')}
              src={mapSrc}
              className="w-full h-44 border-t border-slate-200"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50 border-t border-slate-200">
              <span className="text-[10px] text-slate-400">© OpenStreetMap</span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold text-cyber-blue hover:underline inline-flex items-center gap-1"
              >
                {t('loc.openInMaps')}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {/* Manual coordinates (hidden by default: citizens see place names, not numbers) */}
        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 inline-flex items-center gap-1"
          aria-expanded={showManual}
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showManual ? 'rotate-180' : ''}`} />
          {t('loc.enterManually')}
        </button>
        {showManual && (
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
            <input
              type="number"
              step="any"
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              placeholder={t('sub.gps.latPlaceholder')}
              aria-label={t('sub.gps.latPlaceholder')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            />
            <input
              type="number"
              step="any"
              value={manualLng}
              onChange={(e) => setManualLng(e.target.value)}
              placeholder={t('sub.gps.lngPlaceholder')}
              aria-label={t('sub.gps.lngPlaceholder')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            />
            <Button type="button" size="sm" variant="outline" onClick={applyManual}>
              {t('loc.findPlace')}
            </Button>
          </div>
        )}
      </div>

      {/* Address / landmark text (filled automatically, editable) */}
      <div>
        <label htmlFor="complaint-location" className="block text-xs font-bold text-slate-700 mb-1.5">
          {t('sub.form.locationLabel')}
        </label>
        <div className="relative">
          <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <textarea
            id="complaint-location"
            rows={2}
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder={t('sub.form.locationPlaceholder')}
            required
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan focus:border-transparent resize-none"
          />
        </div>
        <span className="text-[10px] text-slate-400 mt-1 block">{t('loc.addLandmarkHint')}</span>
      </div>
    </div>
  );
};
