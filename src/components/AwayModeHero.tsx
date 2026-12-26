import React from 'react';
import { ShieldAlert, ShieldCheck, Lock, Unlock } from 'lucide-react';
import type { Device, Language } from '../types/haris';

interface AwayModeHeroProps {
  awayMode: boolean;
  devices: Device[];
  busy: boolean;
  lang: Language;
  onToggleAwayMode: () => void;
}

export const AwayModeHero: React.FC<AwayModeHeroProps> = ({
  awayMode,
  devices,
  busy,
  lang,
  onToggleAwayMode,
}) => {
  const isAr = lang === 'ar';
  const lockedCount = devices.filter((d) => d.is_locked || d.status === 'locked').length;
  const totalCount = devices.length;

  return (
    <section
      aria-label={isAr ? 'وضع الخروج' : 'Away Mode'}
      className={`rounded-xl border transition-colors ${
        awayMode ? 'bg-red-50/70 border-red-200' : 'bg-white border-slate-200'
      }`}
    >
      {awayMode && (
        <div
          role="status"
          className="px-5 py-3 bg-red-600 text-white rounded-t-[11px] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <p className="text-sm font-semibold">
              {isAr ? (
                <>
                  وضع الخروج نشط الآن —{' '}
                  <span className="tabular-nums font-bold">{lockedCount}</span> من{' '}
                  <span className="tabular-nums font-bold">{totalCount}</span> أجهزة
                  مقفولة ومحمية
                </>
              ) : (
                <>
                  Away Mode is active —{' '}
                  <span className="tabular-nums font-bold">{lockedCount}</span> of{' '}
                  <span className="tabular-nums font-bold">{totalCount}</span> devices
                  locked & protected
                </>
              )}
            </p>
          </div>
          <span className="text-xs text-red-100 font-mono tabular-nums">
            {isAr ? 'حماية مفعّلة' : 'Protection Active'}
          </span>
        </div>
      )}

      <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="flex items-start gap-4 max-w-2xl">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              awayMode ? 'bg-red-100 text-red-700' : 'bg-teal-50 text-teal-700'
            }`}
          >
            {awayMode ? (
              <Lock className="w-6 h-6" />
            ) : (
              <ShieldCheck className="w-6 h-6" />
            )}
          </div>

          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {isAr ? 'وضع الخروج (Away Mode)' : 'Away Mode Master Switch'}
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              {awayMode
                ? isAr
                  ? 'وضع الخروج قيد التشغيل حالياً على جميع الأجهزة المرتبطة، وأي محاولة لتشغيل الشاشة أو فتح تطبيقات محظورة ستُسجّل فوراً.'
                  : 'Away Mode is actively protecting linked devices. Any wake-up or blocked app attempt will appear immediately in the activity feed.'
                : isAr
                  ? 'بضغطة واحدة يتم استدعاء تفعيل وضع الخروج لقفل هواتف وأجهزة العائلة اللوحية وتقييد تلفاز أندرويد تلقائياً أثناء غيابك.'
                  : 'Activate Away Mode in one click to lock linked phones, tablets, and restrict Android TV automatically while you are away.'}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span>
                {isAr ? 'الأجهزة المرتبطة:' : 'Linked devices:'}{' '}
                <strong className="text-slate-900 tabular-nums">{totalCount}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>
                {isAr ? 'الأجهزة المقفولة:' : 'Currently locked:'}{' '}
                <strong className="text-slate-900 tabular-nums">{lockedCount}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={onToggleAwayMode}
            className={`w-full lg:w-auto min-w-[220px] h-12 px-6 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2.5 whitespace-nowrap disabled:opacity-50 ${
              awayMode
                ? 'bg-slate-900 hover:bg-slate-800 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
          >
            {awayMode ? (
              <>
                <Unlock className="w-4 h-4" />
                <span>
                  {busy
                    ? isAr
                      ? 'جاري الإيقاف...'
                      : 'Disabling...'
                    : isAr
                      ? 'إيقاف وضع الخروج'
                      : 'Disable Away Mode'}
                </span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>
                  {busy
                    ? isAr
                      ? 'جاري التفعيل...'
                      : 'Activating...'
                    : isAr
                      ? 'تفعيل وضع الخروج الآن'
                      : 'Activate Away Mode'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
