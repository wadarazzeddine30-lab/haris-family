import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Shield,
  LayoutDashboard,
  BellRing,
  Settings,
  Plus,
  LogOut,
  Menu,
  X,
  Smartphone,
  Tablet,
  Tv,
  Lock,
  CheckCircle2,
  AlertCircle,
  Globe,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { deviceService } from './services/deviceService';
import type {
  ActivityLog,
  AppPolicy,
  AuthUser,
  CommandType,
  Device,
  DeviceCommand,
  DeviceType,
  FamilyProfile,
  Language,
  PairingCode,
  ParentPushToken,
} from './types/haris';
import { AuthScreen } from './components/AuthScreen';
import { AwayModeHero } from './components/AwayModeHero';
import { DeviceCard } from './components/DeviceCard';
import { PairingModal } from './components/PairingModal';
import { PolicyDrawer } from './components/PolicyDrawer';
import { ActivityLogPanel } from './components/ActivityLogPanel';
import { PinModal } from './components/PinModal';
import { SettingsView } from './components/SettingsView';

type ActiveTab = 'dashboard' | 'activity' | 'settings';
type DeviceFilter = 'all' | DeviceType;

interface PendingPinAction {
  mode: 'verify' | 'setup';
  title: string;
  description: string;
  execute: (pin: string) => Promise<void> | void;
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('haris_lang');
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const isAr = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('haris_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  const toggleLang = () => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [profile, setProfile] = useState<FamilyProfile | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [policies, setPolicies] = useState<AppPolicy[]>([]);
  const [commands, setCommands] = useState<DeviceCommand[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [pushTokens, setPushTokens] = useState<ParentPushToken[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [awayBusy, setAwayBusy] = useState(false);
  const [deviceFilter, setDeviceFilter] = useState<DeviceFilter>('all');
  const [busyCommands, setBusyCommands] = useState<Record<string, CommandType | null>>({});

  const [pairingOpen, setPairingOpen] = useState(false);
  const [policyDeviceId, setPolicyDeviceId] = useState<string | null>(null);
  const [pendingPin, setPendingPin] = useState<PendingPinAction | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const unsubscribe = deviceService.subscribeToAuthState((user) => {
      setAuthUser(user);
      setAuthChecked(true);
      if (!user) {
        setProfile(null);
        setDevices([]);
        setPolicies([]);
        setCommands([]);
        setLogs([]);
        setPushTokens([]);
        setLoadError(null);
      }
    });
    return unsubscribe;
  }, []);

  const refreshDevices = useCallback(async () => {
    const next = await deviceService.getDevices();
    setDevices(next);
  }, []);

  const refreshLogs = useCallback(async () => {
    const next = await deviceService.getActivityLogs();
    setLogs(next);
  }, []);

  const refreshPolicies = useCallback(async () => {
    const next = await deviceService.getAllAppPolicies();
    setPolicies(next);
  }, []);

  const refreshCommands = useCallback(async () => {
    const next = await deviceService.getRecentCommands();
    setCommands(next);
  }, []);

  const refreshProfile = useCallback(async () => {
    const next = await deviceService.getOrCreateProfile();
    setProfile(next);
  }, []);

  const refreshPushTokens = useCallback(async () => {
    const next = await deviceService.getParentPushTokens();
    setPushTokens(next);
  }, []);

  const loadAllData = useCallback(async (silent = false) => {
    if (!silent) setLoadingData(true);
    setLoadError(null);
    try {
      const [prof, devs, pols, cmds, actLogs, tokens] = await Promise.all([
        deviceService.getOrCreateProfile(),
        deviceService.getDevices(),
        deviceService.getAllAppPolicies(),
        deviceService.getRecentCommands(),
        deviceService.getActivityLogs(),
        deviceService.getParentPushTokens(),
      ]);
      setProfile(prof);
      setDevices(devs);
      setPolicies(pols);
      setCommands(cmds);
      setLogs(actLogs);
      setPushTokens(tokens);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر تحميل بيانات حسابك من Supabase.'
            : 'Failed to load family workspace data.'
      );
    } finally {
      if (!silent) setLoadingData(false);
    }
  }, [isAr]);

  useEffect(() => {
    if (!authUser) return;
    loadAllData(false);

    const unsubscribe = deviceService.subscribeToRealtime(authUser.id, {
      onDevicesChange: () => {
        refreshDevices().catch(() => {});
      },
      onLogsChange: () => {
        refreshLogs().catch(() => {});
      },
      onProfileChange: () => {
        refreshProfile().catch(() => {});
      },
      onCommandsChange: () => {
        refreshCommands().catch(() => {});
      },
    });

    return unsubscribe;
  }, [
    authUser,
    loadAllData,
    refreshDevices,
    refreshLogs,
    refreshProfile,
    refreshCommands,
  ]);

  // Helper: enforce 4-digit Admin PIN when profile.admin_pin is configured
  const runWithAdminPinIfSet = (
    title: string,
    description: string,
    action: () => Promise<void>
  ) => {
    const savedPin = profile?.admin_pin?.trim() ?? '';
    if (savedPin.length === 4) {
      setPendingPin({
        mode: 'verify',
        title,
        description,
        execute: async () => {
          await action();
        },
      });
      return;
    }
    action();
  };

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const executeToggleAwayMode = async (nextEnabled: boolean) => {
    setAwayBusy(true);
    setLoadError(null);
    const previousAway = profile?.away_mode ?? false;

    // Instant optimistic feedback
    setProfile((prev) => (prev ? { ...prev, away_mode: nextEnabled } : prev));
    try {
      await deviceService.toggleAwayMode(nextEnabled);
      await Promise.all([refreshProfile(), refreshDevices(), refreshLogs(), refreshCommands()]);
      notify(
        nextEnabled
          ? isAr
            ? 'تم تفعيل وضع الخروج بنجاح.'
            : 'Away Mode activated.'
          : isAr
            ? 'تم إيقاف وضع الخروج بنجاح.'
            : 'Away Mode disabled.'
      );
    } catch (err) {
      setProfile((prev) => (prev ? { ...prev, away_mode: previousAway } : prev));
      setLoadError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر تغيير وضع الخروج.'
            : 'Failed to toggle Away Mode.'
      );
    } finally {
      setAwayBusy(false);
    }
  };

  const handleToggleAwayMode = () => {
    const currentlyActive = Boolean(profile?.away_mode);
    if (currentlyActive) {
      runWithAdminPinIfSet(
        isAr ? 'إيقاف وضع الخروج' : 'Disable Away Mode',
        isAr
          ? 'أدخل رمز الإدارة لإلغاء وضع الخروج وفتح الأجهزة.'
          : 'Enter your Admin PIN to disable Away Mode.',
        () => executeToggleAwayMode(false)
      );
    } else {
      executeToggleAwayMode(true);
    }
  };

  const executeDeviceCommand = async (device: Device, commandType: CommandType) => {
    setBusyCommands((prev) => ({ ...prev, [device.id]: commandType }));
    setLoadError(null);
    try {
      const cmd = await deviceService.sendCommand(device.id, commandType, {
        triggered_from: 'web_dashboard',
      });
      setCommands((prev) => [cmd, ...prev]);

      if (commandType === 'LOCK_NOW') {
        setDevices((prev) =>
          prev.map((d) =>
            d.id === device.id ? { ...d, is_locked: true, status: 'locked' } : d
          )
        );
      } else if (commandType === 'UNLOCK') {
        setDevices((prev) =>
          prev.map((d) =>
            d.id === device.id ? { ...d, is_locked: false, status: 'online' } : d
          )
        );
      }

      const labels: Record<CommandType, { ar: string; en: string }> = {
        LOCK_NOW: {
          ar: `تم إرسال أمر القفل الفوري (LOCK_NOW) إلى ${device.device_name}.`,
          en: `Sent LOCK_NOW command to ${device.device_name}.`,
        },
        UNLOCK: {
          ar: `تم إرسال أمر إلغاء القفل (UNLOCK) إلى ${device.device_name}.`,
          en: `Sent UNLOCK command to ${device.device_name}.`,
        },
        PING: {
          ar: `تم إرسال أمر فحص الاتصال (PING) إلى ${device.device_name}.`,
          en: `Sent PING command to ${device.device_name}.`,
        },
        SYNC_POLICIES: {
          ar: `تم إرسال أمر مزامنة القواعد (SYNC_POLICIES) إلى ${device.device_name}.`,
          en: `Sent SYNC_POLICIES command to ${device.device_name}.`,
        },
      };
      notify(isAr ? labels[commandType].ar : labels[commandType].en);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر إرسال الأمر للجهاز.'
            : 'Failed to queue device command.'
      );
    } finally {
      setBusyCommands((prev) => ({ ...prev, [device.id]: null }));
    }
  };

  const handleSendCommand = (device: Device, commandType: CommandType) => {
    if (commandType === 'UNLOCK') {
      runWithAdminPinIfSet(
        isAr ? 'إلغاء قفل الجهاز' : 'Unlock Device',
        isAr
          ? `أدخل رمز الإدارة لإلغاء قفل ${device.device_name}.`
          : `Enter your Admin PIN to unlock ${device.device_name}.`,
        () => executeDeviceCommand(device, 'UNLOCK')
      );
      return;
    }
    executeDeviceCommand(device, commandType);
  };

  const handleDeleteDeviceRequest = (device: Device) => {
    runWithAdminPinIfSet(
      isAr ? 'حذف الجهاز' : 'Remove Device',
      isAr
        ? `أدخل رمز الإدارة لإزالة ${device.device_name} من حساب العائلة.`
        : `Enter your Admin PIN to remove ${device.device_name}.`,
      async () => {
        setLoadError(null);
        try {
          await deviceService.removeDevice(device.id);
          setDevices((prev) => prev.filter((d) => d.id !== device.id));
          setPolicies((prev) => prev.filter((p) => p.device_id !== device.id));
          setPolicyDeviceId(null);
          notify(
            isAr
              ? `تم حذف ${device.device_name} بنجاح.`
              : `Removed ${device.device_name}.`
          );
        } catch (err) {
          setLoadError(err instanceof Error ? err.message : 'Error');
        }
      }
    );
  };

  const handleCodeCreated = (pairing: PairingCode) => {
    notify(
      isAr
        ? `تم توليد رمز الاقتران ${pairing.code} لمدة 15 دقيقة.`
        : `Pairing code ${pairing.code} created (valid 15 min).`
    );
  };

  const handleSignOut = async () => {
    await deviceService.signOut();
  };

  // Computed values
  const filteredDevices = useMemo(() => {
    if (deviceFilter === 'all') return devices;
    return devices.filter((d) => d.device_type === deviceFilter);
  }, [devices, deviceFilter]);

  const policiesByDevice = useMemo(() => {
    const map = new Map<string, AppPolicy[]>();
    for (const p of policies) {
      const list = map.get(p.device_id) ?? [];
      list.push(p);
      map.set(p.device_id, list);
    }
    return map;
  }, [policies]);

  const latestCommandByDevice = useMemo(() => {
    const map = new Map<string, DeviceCommand>();
    for (const c of commands) {
      if (!map.has(c.device_id)) {
        map.set(c.device_id, c);
      }
    }
    return map;
  }, [commands]);

  const stats = useMemo(() => {
    const online = devices.filter(
      (d) => d.status === 'online' || d.status === 'idle'
    ).length;
    const locked = devices.filter((d) => d.is_locked || d.status === 'locked').length;
    return {
      total: devices.length,
      online,
      locked,
      awayActive: Boolean(profile?.away_mode),
      recentLogsCount: logs.length,
    };
  }, [devices, profile, logs]);

  const activePolicyDevice = useMemo(
    () => devices.find((d) => d.id === policyDeviceId) ?? null,
    [devices, policyDeviceId]
  );

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        {isAr ? 'جاري التحقق من الجلسة...' : 'Checking session...'}
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen lang={lang} onToggleLang={toggleLang} />;
  }

  const navItems: {
    id: ActiveTab;
    label: string;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'dashboard',
      label: isAr ? 'لوحة التحكم' : 'Dashboard',
      Icon: LayoutDashboard,
    },
    {
      id: 'activity',
      label: isAr ? 'سجل التنبيهات والنشاط' : 'Activity Logs',
      Icon: BellRing,
    },
    {
      id: 'settings',
      label: isAr ? 'الإعدادات والرمز السري' : 'Settings & PIN',
      Icon: Settings,
    },
  ];

  const pageTitle =
    activeTab === 'dashboard'
      ? isAr
        ? 'لوحة التحكم الرئيسية'
        : 'Family Dashboard'
      : activeTab === 'activity'
        ? isAr
          ? 'سجل التنبيهات والنشاط'
          : 'Activity & Alert Logs'
        : isAr
          ? 'الإعدادات والرمز السري'
          : 'Settings & Admin PIN';

  const displayName = profile?.full_name || authUser.fullName;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-e border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-200 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-teal-700 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-slate-900 tracking-tight whitespace-nowrap">
            {isAr ? 'حارس العائلة' : 'Haris Family'}
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Main Navigation">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`w-full h-11 px-3.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="px-1">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {displayName}
            </p>
            <p dir="ltr" className="text-xs text-slate-500 truncate mt-0.5">
              {authUser.email}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isAr ? 'Switch to English' : 'التبديل إلى العربية'}</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] bg-white h-full border-e border-slate-200 flex flex-col shadow-2xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-700 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-white" />
                </div>
                <span className="text-base font-bold text-slate-900">
                  {isAr ? 'حارس العائلة' : 'Haris Family'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label={isAr ? 'إغلاق القائمة' : 'Close menu'}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-4 space-y-1">
              {navItems.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTab(id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full h-11 px-3.5 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={() => {
                  toggleLang();
                  setMobileNavOpen(false);
                }}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"
              >
                <Globe className="w-4 h-4" />
                <span>{isAr ? 'English' : 'العربية'}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
              </button>
            </div>
          </div>
          <div
            className="flex-1 bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={isAr ? 'فتح القائمة' : 'Open menu'}
              className="lg:hidden w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {pageTitle}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setPairingOpen(true)}
            className="h-10 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة جهاز جديد' : 'Pair New Device'}</span>
          </button>
        </header>

        {/* Scrollable Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto space-y-8">
          {loadError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={() => loadAllData(false)}
                className="text-xs font-semibold text-red-700 underline whitespace-nowrap"
              >
                {isAr ? 'إعادة المحاولة' : 'Retry'}
              </button>
            </div>
          )}

          {/* Prompt to set Admin PIN if not configured */}
          {profile && (!profile.admin_pin || profile.admin_pin.length !== 4) && (
            <div className="p-4 sm:p-5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-amber-950">
                  {isAr
                    ? 'عيّن رمز الإدارة الشخصي (4 أرقام)'
                    : 'Set your 4-digit Admin PIN'}
                </p>
                <p className="text-xs text-amber-800 mt-0.5">
                  {isAr
                    ? 'يُحفظ في ملف العائلة لحماية فتح الأجهزة وإيقاف وضع الخروج.'
                    : 'Stored in your family profile to protect device unlocks and Away Mode.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPendingPin({
                    mode: 'setup',
                    title: isAr ? 'تعيين رمز الإدارة (4 أرقام)' : 'Set Admin PIN',
                    description: isAr
                      ? 'اختر 4 أرقام لحماية أجهزة العائلة.'
                      : 'Choose 4 digits to protect your family devices.',
                    execute: async (pin) => {
                      setProfile((prev) =>
                        prev ? { ...prev, admin_pin: pin } : prev
                      );
                      notify(
                        isAr
                          ? 'تم حفظ رمز الإدارة بنجاح.'
                          : 'Admin PIN saved successfully.'
                      );
                    },
                  })
                }
                className="h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                {isAr ? 'تعيين الرمز الآن' : 'Set PIN Now'}
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <>
              {/* 1. Away Mode Hero */}
              <AwayModeHero
                awayMode={Boolean(profile?.away_mode)}
                devices={devices}
                busy={awayBusy}
                lang={lang}
                onToggleAwayMode={handleToggleAwayMode}
              />

              {/* 2. Dashboard Overview Cards */}
              <section
                aria-label={isAr ? 'ملخص لوحة التحكم' : 'Dashboard Overview'}
                className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x rtl:divide-x-reverse divide-slate-200"
              >
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500">
                    {isAr ? 'إجمالي الأجهزة' : 'Total Devices'}
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                    {stats.total}
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500">
                    {isAr ? 'متصل / مقفول' : 'Online / Locked'}
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tabular-nums flex items-center gap-2">
                    <span className="text-emerald-700">{stats.online}</span>
                    <span className="text-slate-300 font-normal">/</span>
                    <span className="text-red-700 inline-flex items-center gap-1">
                      <span>{stats.locked}</span>
                      {stats.locked > 0 && <Lock className="w-4 h-4 text-red-600" />}
                    </span>
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500">
                    {isAr ? 'حالة وضع الخروج' : 'Away Mode Status'}
                  </p>
                  <p
                    className={`mt-1.5 text-lg font-bold inline-flex items-center gap-1.5 ${
                      stats.awayActive ? 'text-red-700' : 'text-teal-700'
                    }`}
                  >
                    {stats.awayActive ? (
                      <>
                        <ShieldAlert className="w-5 h-5" />
                        <span>{isAr ? 'نشط' : 'Active'}</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-5 h-5" />
                        <span>{isAr ? 'متوقف' : 'Standby'}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="p-4 sm:p-5">
                  <p className="text-xs text-slate-500">
                    {isAr ? 'سجل الأحداث الأخيرة' : 'Recent Activity Logs'}
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                    {stats.recentLogsCount}
                  </p>
                </div>
              </section>

              {/* 3. Devices List */}
              <section aria-label={isAr ? 'الأجهزة المتصلة' : 'Devices'} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {isAr ? 'الأجهزة المتصلة' : 'Linked Family Devices'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isAr
                        ? 'إرسال أوامر LOCK_NOW و UNLOCK و PING و SYNC_POLICIES مباشرة لكل جهاز'
                        : 'Dispatch LOCK_NOW, UNLOCK, PING, and SYNC_POLICIES commands per device'}
                    </p>
                  </div>

                  {/* Type Filter */}
                  <div
                    className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto"
                    role="tablist"
                  >
                    {(
                      [
                        { value: 'all', label: isAr ? 'الكل' : 'All', Icon: null },
                        { value: 'phone', label: isAr ? 'الهواتف' : 'Phones', Icon: Smartphone },
                        { value: 'tablet', label: isAr ? 'اللوحية' : 'Tablets', Icon: Tablet },
                        { value: 'tv', label: isAr ? 'التلفاز' : 'TV', Icon: Tv },
                      ] as const
                    ).map(({ value, label, Icon }) => {
                      const active = deviceFilter === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setDeviceFilter(value)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {Icon && <Icon className="w-3.5 h-3.5" />}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {loadingData ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[1, 2].map((n) => (
                      <div
                        key={n}
                        className="h-56 rounded-xl bg-white border border-slate-200 animate-pulse p-5"
                      />
                    ))}
                  </div>
                ) : filteredDevices.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                    <p className="text-base font-bold text-slate-900">
                      {devices.length === 0
                        ? isAr
                          ? 'لم تقم بربط أي جهاز بعد'
                          : 'No devices linked yet'
                        : isAr
                          ? 'لا توجد أجهزة في هذه الفئة'
                          : 'No devices in this category'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">
                      {isAr
                        ? 'ولّد رمز اقتران من 6 أرقام لربط هاتف أندرويد أو جهاز لوحي أو تلفاز أندرويد بحسابك.'
                        : 'Generate a 6-digit pairing code to link an Android phone, tablet, or Android TV.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPairingOpen(true)}
                      className="mt-5 h-10 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isAr ? 'توليد رمز اقتران' : 'Generate Pairing Code'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredDevices.map((device) => (
                      <DeviceCard
                        key={device.id}
                        device={device}
                        policies={policiesByDevice.get(device.id) ?? []}
                        latestCommand={latestCommandByDevice.get(device.id)}
                        busyCommand={busyCommands[device.id] ?? null}
                        lang={lang}
                        onSendCommand={handleSendCommand}
                        onOpenPolicy={(d) => setPolicyDeviceId(d.id)}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* 4. Compact Activity Logs */}
              <ActivityLogPanel
                logs={logs}
                devices={devices}
                lang={lang}
                compact
                onViewAll={() => setActiveTab('activity')}
              />
            </>
          )}

          {activeTab === 'activity' && (
            <ActivityLogPanel logs={logs} devices={devices} lang={lang} />
          )}

          {activeTab === 'settings' && profile && (
            <SettingsView
              authUser={authUser}
              profile={profile}
              pushTokens={pushTokens}
              lang={lang}
              onProfileUpdated={setProfile}
              onPushTokensUpdated={refreshPushTokens}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <PairingModal
        open={pairingOpen}
        lang={lang}
        onClose={() => setPairingOpen(false)}
        onCodeCreated={handleCodeCreated}
      />

      <PolicyDrawer
        device={activePolicyDevice}
        policies={
          activePolicyDevice ? (policiesByDevice.get(activePolicyDevice.id) ?? []) : []
        }
        lang={lang}
        onClose={() => setPolicyDeviceId(null)}
        onPoliciesChanged={refreshPolicies}
        onSyncPolicies={(d) => executeDeviceCommand(d, 'SYNC_POLICIES')}
        onRequestDeleteDevice={handleDeleteDeviceRequest}
      />

      <PinModal
        open={Boolean(pendingPin)}
        mode={pendingPin?.mode ?? 'verify'}
        expectedPin={profile?.admin_pin ?? null}
        lang={lang}
        title={pendingPin?.title ?? (isAr ? 'تأكيد رمز الإدارة' : 'Verify Admin PIN')}
        description={
          pendingPin?.description ??
          (isAr ? 'أدخل رمز الإدارة للمتابعة.' : 'Enter your 4-digit Admin PIN.')
        }
        onSuccess={(verifiedPin) => {
          const action = pendingPin;
          setPendingPin(null);
          action?.execute(verifiedPin);
        }}
        onCancel={() => setPendingPin(null)}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 start-5 z-50 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg border border-slate-800 flex items-center gap-2.5 text-xs sm:text-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
