import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  ShieldBan,
  ShieldCheck,
  RefreshCw,
  Smartphone,
  Tablet,
  Tv,
} from 'lucide-react';
import { deviceService } from '../services/deviceService';
import {
  POPULAR_ANDROID_PACKAGES,
  type AppPolicy,
  type Device,
  type Language,
} from '../types/haris';
import { formatMinutes } from '../utils/formatters';

interface PolicyDrawerProps {
  device: Device | null;
  policies: AppPolicy[];
  lang: Language;
  onClose: () => void;
  onPoliciesChanged: () => Promise<void>;
  onSyncPolicies: (device: Device) => Promise<void>;
  onRequestDeleteDevice: (device: Device) => void;
}

export const PolicyDrawer: React.FC<PolicyDrawerProps> = ({
  device,
  policies,
  lang,
  onClose,
  onPoliciesChanged,
  onSyncPolicies,
  onRequestDeleteDevice,
}) => {
  const isAr = lang === 'ar';

  const [packageName, setPackageName] = useState('');
  const [appLabel, setAppLabel] = useState('');
  const [isBlocked, setIsBlocked] = useState(true);
  const [dailyLimit, setDailyLimit] = useState<string>('0');
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!device) return null;

  const DeviceIcon =
    device.device_type === 'phone'
      ? Smartphone
      : device.device_type === 'tablet'
        ? Tablet
        : Tv;

  const handleAddPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanPkg = packageName.trim().toLowerCase();
    if (!/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/.test(cleanPkg)) {
      setError(
        isAr
          ? 'صيغة اسم الحزمة غير صحيحة (مثال: com.google.android.youtube.tv)'
          : 'Invalid Android package name (e.g. com.google.android.youtube.tv)'
      );
      return;
    }

    if (policies.some((p) => p.package_name.toLowerCase() === cleanPkg)) {
      setError(
        isAr
          ? 'هذا التطبيق مضاف بالفعل ضمن قواعد هذا الجهاز.'
          : 'A policy for this package already exists on this device.'
      );
      return;
    }

    const parsedLimit =
      dailyLimit.trim() === ''
        ? null
        : Math.max(0, Math.min(1440, Number.parseInt(dailyLimit, 10) || 0));

    setBusy(true);
    try {
      await deviceService.upsertAppPolicy({
        device_id: device.id,
        package_name: cleanPkg,
        app_label: appLabel.trim() || cleanPkg,
        is_blocked: isBlocked,
        daily_limit_minutes: isBlocked ? 0 : parsedLimit,
      });
      setPackageName('');
      setAppLabel('');
      setIsBlocked(true);
      setDailyLimit('0');
      await onPoliciesChanged();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر إضافة القاعدة.'
            : 'Failed to add app policy.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleQuickAddPreset = async (pkg: string, label: string) => {
    setError(null);
    setBusy(true);
    try {
      await deviceService.upsertAppPolicy({
        device_id: device.id,
        package_name: pkg,
        app_label: label,
        is_blocked: true,
        daily_limit_minutes: 0,
      });
      await onPoliciesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleBlocked = async (policy: AppPolicy) => {
    setError(null);
    setBusy(true);
    try {
      const nextBlocked = !policy.is_blocked;
      await deviceService.updateAppPolicy(policy.id, {
        is_blocked: nextBlocked,
        daily_limit_minutes: nextBlocked
          ? 0
          : policy.daily_limit_minutes === 0
            ? 60
            : policy.daily_limit_minutes,
      });
      await onPoliciesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleChangeLimit = async (policy: AppPolicy, minutes: number) => {
    setError(null);
    try {
      await deviceService.updateAppPolicy(policy.id, {
        daily_limit_minutes: minutes,
        is_blocked: minutes === 0,
      });
      await onPoliciesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    }
  };

  const handleDeletePolicy = async (policyId: string) => {
    setError(null);
    setBusy(true);
    try {
      await deviceService.deleteAppPolicy(policyId);
      await onPoliciesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onSyncPolicies(device);
    } finally {
      setSyncing(false);
    }
  };

  const existingPkgs = new Set(policies.map((p) => p.package_name.toLowerCase()));
  const availablePresets = POPULAR_ANDROID_PACKAGES.filter(
    (p) => !existingPkgs.has(p.packageName)
  ).sort((a, b) => {
    if (device.device_type === 'tv') {
      return Number(Boolean(b.recommendedForTv)) - Number(Boolean(a.recommendedForTv));
    }
    return 0;
  });

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-drawer-title"
    >
      <div className="w-full max-w-xl bg-white h-full border-s border-slate-200 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-700">
              <DeviceIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="policy-drawer-title"
                className="text-base font-bold text-slate-900 truncate"
              >
                {isAr ? 'إدارة قواعد التطبيقات' : 'App Policies Manager'}
              </h2>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {device.device_name}
              </p>
            </div>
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Add New App Policy Form */}
          <form
            onSubmit={handleAddPolicy}
            className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              {isAr ? 'إضافة قاعدة لتطبيق جديد' : 'Add App Policy'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="policy-pkg"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {isAr ? 'اسم الحزمة (Package Name)' : 'Package Name'}
                </label>
                <input
                  id="policy-pkg"
                  type="text"
                  dir="ltr"
                  required
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  placeholder="com.google.android.youtube.tv"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white font-mono text-xs text-left"
                />
              </div>

              <div>
                <label
                  htmlFor="policy-label"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {isAr ? 'اسم التطبيق' : 'App Label'}
                </label>
                <input
                  id="policy-label"
                  type="text"
                  value={appLabel}
                  onChange={(e) => setAppLabel(e.target.value)}
                  placeholder={isAr ? 'مثال: YouTube TV' : 'e.g. YouTube TV'}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label
                  htmlFor="policy-limit"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  {isAr ? 'الحد اليومي (بالدقائق)' : 'Daily Limit (minutes)'}
                </label>
                <input
                  id="policy-limit"
                  type="number"
                  min={0}
                  max={1440}
                  step={5}
                  disabled={isBlocked}
                  value={isBlocked ? '0' : dailyLimit}
                  onChange={(e) => setDailyLimit(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white font-mono text-xs tabular-nums disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>

              <label className="h-10 px-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between gap-2 cursor-pointer text-xs font-medium text-slate-800">
                <span>{isAr ? 'حظر التطبيق بالكامل' : 'Block app completely'}</span>
                <input
                  type="checkbox"
                  checked={isBlocked}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsBlocked(checked);
                    setDailyLimit(checked ? '0' : '60');
                  }}
                  className="w-4 h-4 accent-red-600"
                />
              </label>
            </div>

            {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'حفظ قاعدة التطبيق' : 'Save App Policy'}</span>
            </button>
          </form>

          {/* Quick-Add Presets */}
          {availablePresets.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">
                {isAr ? 'حظر سريع لتطبيقات شائعة:' : 'Quick block popular apps:'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {availablePresets.slice(0, 6).map((preset) => (
                  <button
                    key={preset.packageName}
                    type="button"
                    disabled={busy}
                    onClick={() => handleQuickAddPreset(preset.packageName, preset.label)}
                    className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-700 font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3 text-slate-400" />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Existing Per-App Policies Table/List */}
          <section>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {isAr ? 'القواعد المسجلة لهذا الجهاز' : 'Configured App Policies'}
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {policies.length} {isAr ? 'قاعدة' : 'rules'}
              </span>
            </div>

            {policies.length === 0 ? (
              <div className="p-8 rounded-xl border border-slate-200 text-center">
                <p className="text-xs font-medium text-slate-600">
                  {isAr
                    ? 'لا توجد قواعد تطبيقات مضافة لهذا الجهاز بعد.'
                    : 'No app policies configured for this device yet.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {policies.map((policy) => (
                  <div
                    key={policy.id}
                    className="p-4 bg-white space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {policy.app_label}
                        </p>
                        <p
                          dir="ltr"
                          className="font-mono text-xs text-slate-500 truncate mt-0.5"
                        >
                          {policy.package_name}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleBlocked(policy)}
                          className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            policy.is_blocked
                              ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                              : 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100'
                          }`}
                        >
                          {policy.is_blocked ? (
                            <>
                              <ShieldBan className="w-3.5 h-3.5" />
                              <span>{isAr ? 'محظور' : 'Blocked'}</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>{isAr ? 'مسموح' : 'Allowed'}</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDeletePolicy(policy.id)}
                          aria-label={isAr ? 'حذف القاعدة' : 'Delete policy'}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Daily Limit Slider per App */}
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={240}
                        step={15}
                        value={policy.daily_limit_minutes ?? 0}
                        onChange={(e) =>
                          handleChangeLimit(policy, Number(e.target.value))
                        }
                        className="flex-1 accent-teal-700 cursor-pointer"
                      />
                      <span className="text-xs font-medium text-slate-700 tabular-nums w-28 text-end shrink-0">
                        {formatMinutes(policy.daily_limit_minutes, lang)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Unlink Device */}
          <section className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-800">
                {isAr ? 'إزالة الجهاز من الحساب' : 'Remove Device'}
              </p>
              <p className="text-[11px] text-slate-500">
                {isAr
                  ? 'سيتم حذف الجهاز وجميع قواعده المرتبطة (يتطلب رمز PIN إن كان مفعّلاً).'
                  : 'Removes this device and its policies from your family account.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRequestDeleteDevice(device)}
              className="h-9 px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {isAr ? 'حذف الجهاز' : 'Remove'}
            </button>
          </section>
        </div>

        {/* Footer Sync Bar */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>

          <button
            type="button"
            disabled={syncing}
            onClick={handleSync}
            className="h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            <span>
              {syncing
                ? isAr
                  ? 'جاري الإرسال...'
                  : 'Syncing...'
                : isAr
                  ? 'مزامنة القواعد مع الجهاز (SYNC_POLICIES)'
                  : 'Sync Policies to Device'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
