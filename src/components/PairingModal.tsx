import React, { useEffect, useState } from 'react';
import {
  Smartphone,
  Tablet,
  Tv,
  X,
  Copy,
  Check,
  RefreshCw,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { deviceService } from '../services/deviceService';
import { harisAgentUrl } from '../services/supabaseClient';
import type { DeviceType, Language, PairingCode } from '../types/haris';
import { formatCountdown } from '../utils/formatters';

interface PairingModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
  onCodeCreated: (pairing: PairingCode) => void;
}

export const PairingModal: React.FC<PairingModalProps> = ({
  open,
  lang,
  onClose,
  onCodeCreated,
}) => {
  const isAr = lang === 'ar';
  const [suggestedName, setSuggestedName] = useState('');
  const [deviceType, setDeviceType] = useState<DeviceType>('phone');
  const [token, setToken] = useState<PairingCode | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSuggestedName('');
      setDeviceType('phone');
      setToken(null);
      setCopied(false);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!token) return;
    const updateTimer = () => {
      const diff = Math.floor((new Date(token.expires_at).getTime() - Date.now()) / 1000);
      setSecondsLeft(Math.max(0, diff));
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [token]);

  if (!open) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await deviceService.createPairingCode(deviceType, suggestedName);
      setToken(created);
      onCodeCreated(created);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر توليد رمز الاقتران.'
            : 'Failed to generate pairing code.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleRegenerate = async () => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const created = await deviceService.createPairingCode(
        token.device_type,
        token.suggested_name ?? ''
      );
      setToken(created);
      onCodeCreated(created);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر تحديث الرمز.'
            : 'Failed to regenerate code.'
      );
    } finally {
      setBusy(false);
    }
  };

  const deviceTypes: {
    value: DeviceType;
    label: string;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    { value: 'phone', label: isAr ? 'هاتف' : 'Phone', Icon: Smartphone },
    { value: 'tablet', label: isAr ? 'جهاز لوحي' : 'Tablet', Icon: Tablet },
    { value: 'tv', label: isAr ? 'تلفاز أندرويد' : 'Android TV', Icon: Tv },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pairing-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 id="pairing-modal-title" className="text-lg font-bold text-slate-900">
              {isAr ? 'توليد رمز اقتران لجهاز جديد' : 'Generate Device Pairing Code'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAr
                ? 'ينشئ رمزاً من 6 أرقام صالحاً لمدة 15 دقيقة لربط تطبيق حارس العائلة على جهاز الطفل.'
                : 'Creates a 6-digit pairing code expiring in 15 minutes for the Haris Android / TV Agent.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!token ? (
          <form onSubmit={handleGenerate} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {isAr ? 'نوع الجهاز' : 'Device Type'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {deviceTypes.map(({ value, label, Icon }) => {
                  const active = deviceType === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setDeviceType(value)}
                      className={`py-3 px-2 rounded-lg border flex flex-col items-center gap-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-teal-700 bg-teal-50/70 text-teal-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="suggested-device-name"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {isAr ? 'الاسم المقترح للجهاز (اختياري)' : 'Suggested Device Name (optional)'}
              </label>
              <input
                id="suggested-device-name"
                type="text"
                value={suggestedName}
                onChange={(e) => setSuggestedName(e.target.value)}
                placeholder={
                  deviceType === 'tv'
                    ? isAr
                      ? 'مثال: تلفاز غرفة المعيشة'
                      : 'e.g. Living Room TV'
                    : deviceType === 'tablet'
                      ? isAr
                        ? 'مثال: تابلت سارة'
                        : 'e.g. Sara Tablet'
                      : isAr
                        ? 'مثال: هاتف عمر'
                        : 'e.g. Omar Phone'
                }
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-600 font-medium">
                {error}
              </p>
            )}

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {busy
                  ? isAr
                    ? 'جاري التوليد...'
                    : 'Generating...'
                  : isAr
                    ? 'توليد رمز الاقتران'
                    : 'Generate Pairing Code'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center">
              <p className="text-xs font-medium text-slate-500">
                {isAr
                  ? 'أدخل هذا الرمز داخل تطبيق Haris Agent على الجهاز:'
                  : 'Enter this 6-digit code in the Haris Agent app on the child device:'}
              </p>

              <div
                dir="ltr"
                className="mt-3 font-mono text-4xl font-bold tracking-[0.25em] text-slate-900 tabular-nums select-all"
              >
                {token.code.slice(0, 3)} {token.code.slice(3)}
              </div>

              <div className="mt-4 flex items-center justify-center gap-4 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 font-mono tabular-nums ${
                    secondsLeft < 120 ? 'text-red-600 font-semibold' : 'text-slate-600'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? `ينتهي خلال ${formatCountdown(secondsLeft)}`
                      : `Expires in ${formatCountdown(secondsLeft)}`}
                  </span>
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-800"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{isAr ? 'نسخ الرمز' : 'Copy'}</span>
                    </>
                  )}
                </button>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <button
                  type="button"
                  onClick={handleRegenerate}
                  disabled={busy}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تحديث' : 'New'}</span>
                </button>
              </div>
            </div>

            {harisAgentUrl && (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 truncate">
                  {isAr ? 'رابط خدمة/تطبيق العميل:' : 'Haris Agent URL:'}
                </span>
                <a
                  href={harisAgentUrl}
                  target="_blank"
                  rel="noreferrer"
                  dir="ltr"
                  className="font-mono text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 truncate"
                >
                  <span className="truncate max-w-[200px]">{harisAgentUrl}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            )}

            <p className="text-xs text-slate-500 leading-relaxed">
              {isAr
                ? 'سيظهر الجهاز تلقائياً في لوحة التحكم فور إتمام الاقتران عبر التحديث اللحظي.'
                : 'The device will appear automatically on your dashboard via Realtime once paired.'}
            </p>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                {isAr ? 'تم' : 'Done'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
