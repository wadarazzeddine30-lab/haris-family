import React, { useEffect, useState, useCallback } from 'react';
import { LockKeyhole, X, Delete } from 'lucide-react';
import { deviceService } from '../services/deviceService';
import type { Language } from '../types/haris';

interface PinModalProps {
  open: boolean;
  mode: 'verify' | 'setup';
  expectedPin: string | null;
  lang: Language;
  title: string;
  description: string;
  onSuccess: (pin: string) => void;
  onCancel: () => void;
}

export const PinModal: React.FC<PinModalProps> = ({
  open,
  mode,
  expectedPin,
  lang,
  title,
  description,
  onSuccess,
  onCancel,
}) => {
  const isAr = lang === 'ar';
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPin('');
      setFirstPin(null);
      setBusy(false);
      setError(null);
    }
  }, [open]);

  const submitPin = useCallback(
    async (entered: string) => {
      if (mode === 'setup') {
        if (!firstPin) {
          setFirstPin(entered);
          setPin('');
          return;
        }
        if (entered !== firstPin) {
          setError(
            isAr
              ? 'الرمزان غير متطابقين. أعد إدخال رمز جديد من 4 أرقام.'
              : 'PINs do not match. Enter a new 4-digit PIN.'
          );
          setFirstPin(null);
          setPin('');
          return;
        }
        setBusy(true);
        try {
          await deviceService.updateProfile({ admin_pin: entered });
          onSuccess(entered);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : isAr
                ? 'تعذر حفظ الرمز السري.'
                : 'Failed to save Admin PIN.'
          );
          setFirstPin(null);
          setPin('');
        } finally {
          setBusy(false);
        }
        return;
      }

      if (expectedPin && entered === expectedPin) {
        onSuccess(entered);
      } else {
        setError(
          isAr
            ? 'الرمز السري غير صحيح. يرجى المحاولة مرة أخرى.'
            : 'Incorrect Admin PIN. Please try again.'
        );
        setPin('');
      }
    },
    [mode, firstPin, expectedPin, isAr, onSuccess]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (busy) return;
      setError(null);
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          setTimeout(() => {
            submitPin(next);
          }, 80);
        }
        return next;
      });
    },
    [busy, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (busy) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  }, [busy]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onCancel();
      } else if (/^\d$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel, handleDigit, handleBackspace]);

  if (!open) return null;

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  const subtitle =
    mode === 'setup' && firstPin
      ? isAr
        ? 'أعد إدخال الرمز نفسه للتأكيد وحفظه في ملف العائلة.'
        : 'Re-enter the same 4-digit PIN to confirm.'
      : description;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
              <LockKeyhole className="w-5 h-5 text-slate-800" />
            </div>
            <div>
              <h2 id="pin-modal-title" className="text-base font-bold text-slate-900">
                {mode === 'setup' && firstPin
                  ? isAr
                    ? 'تأكيد رمز الحماية'
                    : 'Confirm Admin PIN'
                  : title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Digit Slots */}
        <div className="mt-6 flex items-center justify-center gap-3" dir="ltr">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-12 h-13 rounded-lg border flex items-center justify-center font-mono text-xl font-semibold transition-colors ${
                  error
                    ? 'border-red-400 bg-red-50 text-red-700'
                    : filled
                      ? 'border-teal-700 bg-teal-50/60 text-teal-900'
                      : 'border-slate-300 bg-slate-50 text-slate-400'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-center text-xs font-medium text-red-600">
            {error}
          </p>
        ) : (
          <p className="mt-3 text-center text-xs text-slate-500">
            {busy
              ? isAr
                ? 'جاري الحفظ...'
                : 'Saving...'
              : mode === 'setup'
                ? firstPin
                  ? isAr
                    ? 'أعد إدخال نفس الأرقام الأربعة'
                    : 'Re-enter the same 4 digits'
                  : isAr
                    ? 'اختر رمز حماية شخصي مكوّن من 4 أرقام'
                    : 'Choose a personal 4-digit Admin PIN'
                : isAr
                  ? 'أدخل رمز الإدارة المكوّن من 4 أرقام'
                  : 'Enter your 4-digit Admin PIN'}
          </p>
        )}

        {/* Numeric Keypad */}
        <div className="mt-5 grid grid-cols-3 gap-2" dir="ltr">
          {digits.map((d) => (
            <button
              key={d}
              type="button"
              disabled={busy}
              onClick={() => handleDigit(d)}
              className="h-12 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 font-mono text-lg font-semibold text-slate-900 tabular-nums transition-colors disabled:opacity-50"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="h-12 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-600 transition-colors"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleDigit('0')}
            className="h-12 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 font-mono text-lg font-semibold text-slate-900 tabular-nums transition-colors disabled:opacity-50"
          >
            0
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleBackspace}
            aria-label={isAr ? 'حذف رقم' : 'Backspace'}
            className="h-12 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 transition-colors"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
