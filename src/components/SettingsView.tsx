import React, { useState } from 'react';
import { LockKeyhole, UserCheck, Bell, CheckCircle2, ExternalLink } from 'lucide-react';
import { deviceService } from '../services/deviceService';
import { harisAgentUrl } from '../services/supabaseClient';
import type {
  AuthUser,
  FamilyProfile,
  Language,
  ParentPushToken,
} from '../types/haris';

interface SettingsViewProps {
  authUser: AuthUser;
  profile: FamilyProfile;
  pushTokens: ParentPushToken[];
  lang: Language;
  onProfileUpdated: (profile: FamilyProfile) => void;
  onPushTokensUpdated: () => Promise<void>;
  onNotify: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  authUser,
  profile,
  pushTokens,
  lang,
  onProfileUpdated,
  onPushTokensUpdated,
  onNotify,
}) => {
  const isAr = lang === 'ar';

  const [fullName, setFullName] = useState(profile.full_name ?? authUser.fullName);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSaved, setPinSaved] = useState(false);

  const [pushTokenInput, setPushTokenInput] = useState('');
  const [pushPlatform, setPushPlatform] = useState('web');
  const [savingToken, setSavingToken] = useState(false);

  const hasPin = Boolean(profile.admin_pin && profile.admin_pin.length === 4);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await deviceService.updateProfile({
        full_name: fullName.trim() || authUser.fullName,
      });
      onProfileUpdated(updated);
      onNotify(isAr ? 'تم تحديث اسم ملف العائلة.' : 'Family profile name updated.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinSaved(false);

    if (hasPin && currentPin !== profile.admin_pin) {
      setPinError(
        isAr ? 'الرمز السري الحالي غير صحيح.' : 'Current Admin PIN is incorrect.'
      );
      return;
    }

    if (!/^\d{4}$/.test(newPin)) {
      setPinError(
        isAr
          ? 'يجب أن يتكون رمز الإدارة من 4 أرقام فقط.'
          : 'Admin PIN must be exactly 4 digits.'
      );
      return;
    }

    if (newPin !== confirmPin) {
      setPinError(
        isAr ? 'تأكيد الرمز السري غير متطابق.' : 'PIN confirmation does not match.'
      );
      return;
    }

    setSavingPin(true);
    try {
      const updated = await deviceService.updateProfile({ admin_pin: newPin });
      onProfileUpdated(updated);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setPinSaved(true);
      onNotify(
        isAr
          ? 'تم تحديث رمز الإدارة (admin_pin) بنجاح.'
          : 'Admin PIN updated successfully.'
      );
    } catch (err) {
      setPinError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر حفظ الرمز السري.'
            : 'Failed to save PIN.'
      );
    } finally {
      setSavingPin(false);
    }
  };

  const handleAddPushToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pushTokenInput.trim()) return;
    setSavingToken(true);
    try {
      await deviceService.registerParentPushToken(pushTokenInput, pushPlatform);
      setPushTokenInput('');
      await onPushTokensUpdated();
      onNotify(
        isAr ? 'تم تسجيل رمز الإشعارات بنجاح.' : 'Push notification token saved.'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Error');
    } finally {
      setSavingToken(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* 1. Family Profile */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-start gap-3.5 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-700 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isAr ? 'ملف ولي الأمر' : 'Parent Profile'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAr
                ? 'تحديث بيانات حساب العائلة في family_profiles'
                : 'Manage your parent account details'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveName} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label
              htmlFor="settings-fullname"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              {isAr ? 'الاسم الكامل' : 'Full Name'}
            </label>
            <input
              id="settings-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {isAr ? 'البريد الإلكتروني' : 'Email'}
            </label>
            <p
              dir="ltr"
              className="h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs text-slate-600 flex items-center"
            >
              {authUser.email}
            </p>
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {savingProfile
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : isAr
                  ? 'حفظ الاسم'
                  : 'Save Name'}
            </button>
          </div>
        </form>
      </section>

      {/* 2. Admin PIN Editor (family_profiles.admin_pin) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-start gap-3.5 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
            <LockKeyhole className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {hasPin
                ? isAr
                  ? 'تغيير رمز الحماية (Admin PIN)'
                  : 'Change Admin PIN'
                : isAr
                  ? 'تعيين رمز الحماية (Admin PIN)'
                  : 'Set Admin PIN'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAr
                ? 'يُستخدم هذا الرمز (4 أرقام) لحماية فتح القفل وإيقاف وضع الخروج ومزامنته مع أجهزة العائلة.'
                : 'This 4-digit PIN protects device unlocks, Away Mode deactivation, and Android TV local unlocks.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleUpdatePin} className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {hasPin && (
            <div>
              <label
                htmlFor="current-pin"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                {isAr ? 'الرمز الحالي' : 'Current PIN'}
              </label>
              <input
                id="current-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                dir="ltr"
                required
                value={currentPin}
                onChange={(e) =>
                  setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                }
                placeholder="••••"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-center tracking-widest text-sm"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="new-pin"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              {isAr ? 'الرمز الجديد (4 أرقام)' : 'New PIN (4 digits)'}
            </label>
            <input
              id="new-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              dir="ltr"
              required
              value={newPin}
              onChange={(e) =>
                setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              placeholder="••••"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-center tracking-widest text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-pin"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              {isAr ? 'تأكيد الرمز الجديد' : 'Confirm New PIN'}
            </label>
            <input
              id="confirm-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              dir="ltr"
              required
              value={confirmPin}
              onChange={(e) =>
                setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              placeholder="••••"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono text-center tracking-widest text-sm"
            />
          </div>

          <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              {pinError && <p className="text-xs font-medium text-red-600">{pinError}</p>}
              {pinSaved && (
                <p className="text-xs font-medium text-teal-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isAr ? 'تم حفظ الرمز بنجاح.' : 'Admin PIN saved.'}</span>
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={savingPin}
              className="h-10 px-5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {savingPin
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : hasPin
                  ? isAr
                    ? 'تحديث رمز الإدارة'
                    : 'Update Admin PIN'
                  : isAr
                    ? 'حفظ رمز الإدارة'
                    : 'Save Admin PIN'}
            </button>
          </div>
        </form>
      </section>

      {/* 3. Parent Push Tokens (parent_push_tokens) & Haris Agent URL */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start gap-3.5 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isAr ? 'رموز إشعارات ولي الأمر' : 'Parent Push Notification Tokens'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAr
                ? `الأجهزة المسجلة لاستقبال إشعارات التنبيه (${pushTokens.length})`
                : `Registered parent endpoints for push alerts (${pushTokens.length})`}
            </p>
          </div>
        </div>

        <form onSubmit={handleAddPushToken} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            dir="ltr"
            value={pushTokenInput}
            onChange={(e) => setPushTokenInput(e.target.value)}
            placeholder={
              isAr ? 'أدخل رمز FCM / Push Token' : 'Enter FCM / Web Push token'
            }
            className="flex-1 h-10 px-3 rounded-lg border border-slate-300 font-mono text-xs text-left"
          />
          <select
            value={pushPlatform}
            onChange={(e) => setPushPlatform(e.target.value)}
            className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-700"
          >
            <option value="web">Web</option>
            <option value="android">Android</option>
            <option value="ios">iOS</option>
          </select>
          <button
            type="submit"
            disabled={savingToken || !pushTokenInput.trim()}
            className="h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
          >
            {isAr ? 'تسجيل الرمز' : 'Register Token'}
          </button>
        </form>

        {harisAgentUrl && (
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-700">
              {isAr ? 'رابط عميل حارس العائلة:' : 'Haris Agent Endpoint / APK:'}
            </span>
            <a
              href={harisAgentUrl}
              target="_blank"
              rel="noreferrer"
              dir="ltr"
              className="font-mono text-teal-700 hover:text-teal-800 inline-flex items-center gap-1"
            >
              <span>{harisAgentUrl}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </section>
    </div>
  );
};
