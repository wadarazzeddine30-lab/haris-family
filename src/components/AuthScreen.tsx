import React, { useState } from 'react';
import { Shield, Lock, Tv, BellRing, ArrowLeft, ArrowRight, Globe } from 'lucide-react';
import { deviceService } from '../services/deviceService';
import type { Language } from '../types/haris';

interface AuthScreenProps {
  lang: Language;
  onToggleLang: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ lang, onToggleLang }) => {
  const isAr = lang === 'ar';
  const configured = deviceService.isConfigured();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await deviceService.signIn(email, password);
      } else {
        const res = await deviceService.signUp(email, password, fullName);
        if (res.needsEmailConfirmation) {
          setInfoMessage(
            isAr
              ? 'تم إنشاء الحساب بنجاح. تحقق من بريدك الإلكتروني لتأكيد الحساب ثم سجّل الدخول.'
              : 'Account created. Please confirm your email address, then sign in.'
          );
          setMode('login');
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر إتمام المصادقة، يرجى المحاولة مرة أخرى.'
            : 'Authentication failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Context Panel */}
      <div className="lg:w-5/12 bg-slate-900 text-slate-100 p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-white">
              <div className="w-10 h-10 rounded-lg bg-teal-600 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight whitespace-nowrap">
                {isAr ? 'حارس العائلة' : 'Haris Family'}
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleLang}
              className="h-9 px-3 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isAr ? 'English' : 'العربية'}</span>
            </button>
          </div>

          <div className="mt-12 lg:mt-16 max-w-md">
            <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight text-balance">
              {isAr
                ? 'تحكم هادئ وفوري بأجهزة أبنائك أثناء غيابك عن المنزل'
                : 'Calm, instant parental control across phones, tablets, and Android TV'}
            </h1>
            <p className="mt-4 text-slate-300 text-base leading-relaxed">
              {isAr
                ? 'منصة رقابة أبوية موحدة لإدارة هواتف أندرويد، الأجهزة اللوحية، وتلفاز غرفة المعيشة بضغطة زر واحدة.'
                : 'Manage Android phones, tablets, and living room Android TVs from one unified dashboard.'}
            </p>
          </div>

          <div className="mt-10 space-y-6 border-t border-slate-800 pt-8 max-w-md">
            <div className="flex items-start gap-4">
              <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                <Lock className="w-4 h-4 text-teal-400" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  {isAr ? 'وضع الخروج الفوري (Away Mode)' : 'Instant Away Mode'}
                </h2>
                <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                  {isAr
                    ? 'قفل الأجهزة المرتبطة تلقائياً وتقييد التلفاز فور مغادرتك المنزل.'
                    : 'Automatically lock family devices and restrict TV apps the moment you leave home.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                <Tv className="w-4 h-4 text-teal-400" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  {isAr ? 'قواعد التطبيقات وحدود الوقت' : 'Per-App Policies & Time Limits'}
                </h2>
                <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                  {isAr
                    ? 'حظر حزم تطبيقات محددة مثل YouTube TV وTikTok وتعيين الحد اليومي بالدقائق.'
                    : 'Block specific Android packages like YouTube TV or TikTok and enforce daily minute limits.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                <BellRing className="w-4 h-4 text-teal-400" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  {isAr ? 'تنبيهات ومزامنة لحظية' : 'Real-Time Activity Feed'}
                </h2>
                <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                  {isAr
                    ? 'تحديث فوري لحالة الأجهزة والأحداث الواردة من عميل أندرويد وتلفاز أندرويد.'
                    : 'Live status updates and tamper alerts streamed directly from linked child devices.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-12 text-xs text-slate-500">
          {isAr
            ? 'حارس العائلة · Android & Android TV Parental Control'
            : 'Haris Family · Android & Android TV Parental Control'}
        </p>
      </div>

      {/* Auth Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="border-b border-slate-100 pb-5">
            <h2 className="text-xl font-bold text-slate-900">
              {mode === 'login'
                ? isAr
                  ? 'تسجيل دخول ولي الأمر'
                  : 'Parent Sign In'
                : isAr
                  ? 'إنشاء حساب ولي أمر جديد'
                  : 'Create Parent Account'}
            </h2>
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
              {isAr
                ? 'استخدم بريدك الإلكتروني وكلمة المرور للوصول إلى أجهزة عائلتك.'
                : 'Sign in with your email and password to manage your family devices.'}
            </p>
          </div>

          {!configured && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed"
            >
              {isAr ? (
                <>
                  لم يتم ضبط متغيرات{' '}
                  <code dir="ltr" className="font-mono font-semibold">
                    VITE_SUPABASE_URL
                  </code>{' '}
                  و{' '}
                  <code dir="ltr" className="font-mono font-semibold">
                    VITE_SUPABASE_ANON_KEY
                  </code>{' '}
                  في البيئة بعد. أضفهما في إعدادات البيئة للاتصال المباشر بمشروع
                  Supabase الخاص بك.
                </>
              ) : (
                <>
                  Missing{' '}
                  <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono font-semibold">
                    VITE_SUPABASE_ANON_KEY
                  </code>
                  . Configure them in your environment to sign in to Supabase.
                </>
              )}
            </div>
          )}

          {/* Mode Tabs */}
          <div className="mt-6 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isAr ? 'تسجيل الدخول' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isAr ? 'حساب جديد' : 'Sign Up'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="parent-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {isAr ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  id="parent-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isAr ? 'مثال: عزالدين' : 'e.g. Azeddine'}
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="parent-email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {isAr ? 'البريد الإلكتروني' : 'Email Address'}
              </label>
              <input
                id="parent-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="parent@example.com"
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-slate-900 text-sm text-left focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            <div>
              <label
                htmlFor="parent-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <input
                id="parent-password"
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 text-slate-900 text-sm text-left focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-sm text-teal-800"
              >
                {infoMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !configured}
              className="w-full h-11 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span>
                {loading
                  ? isAr
                    ? 'جاري التحقق...'
                    : 'Signing in...'
                  : mode === 'login'
                    ? isAr
                      ? 'دخول إلى لوحة التحكم'
                      : 'Sign In to Dashboard'
                    : isAr
                      ? 'إنشاء الحساب والبدء'
                      : 'Create Account'}
              </span>
              {!loading && <ArrowIcon className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
