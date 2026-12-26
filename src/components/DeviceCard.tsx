import React from 'react';
import {
  Smartphone,
  Tablet,
  Tv,
  Lock,
  Unlock,
  SlidersHorizontal,
  BatteryFull,
  BatteryMedium,
  BatteryLow,
  PlugZap,
  Wifi,
  WifiOff,
  Clock,
  ShieldAlert,
  Radio,
  RefreshCw,
} from 'lucide-react';
import type {
  AppPolicy,
  CommandType,
  Device,
  DeviceCommand,
  Language,
} from '../types/haris';
import {
  formatRelativeTime,
  getDeviceStatusLabel,
  getDeviceTypeLabel,
} from '../utils/formatters';

interface DeviceCardProps {
  device: Device;
  policies: AppPolicy[];
  latestCommand?: DeviceCommand;
  busyCommand: CommandType | null;
  lang: Language;
  onSendCommand: (device: Device, commandType: CommandType) => void;
  onOpenPolicy: (device: Device) => void;
}

export const DeviceCard: React.FC<DeviceCardProps> = ({
  device,
  policies,
  latestCommand,
  busyCommand,
  lang,
  onSendCommand,
  onOpenPolicy,
}) => {
  const isAr = lang === 'ar';
  const DeviceIcon =
    device.device_type === 'phone'
      ? Smartphone
      : device.device_type === 'tablet'
        ? Tablet
        : Tv;

  const isLocked = device.is_locked || device.status === 'locked';
  const blockedCount = policies.filter((p) => p.is_blocked).length;
  const anyBusy = busyCommand !== null;

  const renderStatus = () => {
    const label = getDeviceStatusLabel(device.status, lang);
    switch (device.status) {
      case 'online':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <Wifi className="w-3.5 h-3.5" />
            <span>{label}</span>
          </span>
        );
      case 'idle':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
            <Clock className="w-3.5 h-3.5" />
            <span>{label}</span>
          </span>
        );
      case 'locked':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{label}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <WifiOff className="w-3.5 h-3.5" />
            <span>{label}</span>
          </span>
        );
    }
  };

  const renderBattery = () => {
    if (device.device_type === 'tv') {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-slate-600">
          <PlugZap className="w-3.5 h-3.5 text-slate-400" />
          <span>{isAr ? 'طاقة مباشرة' : 'AC Power'}</span>
        </span>
      );
    }
    if (device.battery_level === null || device.battery_level === undefined) {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
          <BatteryMedium className="w-4 h-4" />
          <span>—</span>
        </span>
      );
    }
    const BatteryIcon =
      device.battery_level > 60
        ? BatteryFull
        : device.battery_level > 25
          ? BatteryMedium
          : BatteryLow;
    const colorClass =
      device.battery_level <= 20 ? 'text-red-600 font-semibold' : 'text-slate-600';

    return (
      <span className={`inline-flex items-center gap-1 text-xs tabular-nums ${colorClass}`}>
        <BatteryIcon className="w-4 h-4" />
        <span dir="ltr">{device.battery_level}%</span>
      </span>
    );
  };

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between transition-colors hover:border-slate-300">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                isLocked ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <DeviceIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 truncate">
                {device.device_name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span>{getDeviceTypeLabel(device.device_type, lang)}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    isLocked
                      ? 'text-red-700 font-semibold'
                      : 'text-teal-700 font-medium'
                  }
                >
                  {isLocked
                    ? isAr
                      ? 'مقفول'
                      : 'Locked'
                    : isAr
                      ? 'مفتوح'
                      : 'Unlocked'}
                </span>
              </p>
            </div>
          </div>

          <div className="shrink-0 pt-0.5">{renderStatus()}</div>
        </div>

        {/* Unboxed Telemetry Row */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-600">
          <span className="tabular-nums">
            {isAr ? 'آخر ظهور:' : 'Last seen:'}{' '}
            <strong className="font-medium text-slate-800">
              {formatRelativeTime(device.last_seen_at, lang)}
            </strong>
          </span>
          {renderBattery()}
        </div>

        {/* Policies & Last Command Summary */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {isAr ? 'تطبيقات محظورة:' : 'Blocked apps:'}{' '}
            <strong className="text-slate-800 tabular-nums">{blockedCount}</strong>
            {' · '}
            {isAr ? 'إجمالي القواعد:' : 'Rules:'}{' '}
            <strong className="text-slate-800 tabular-nums">{policies.length}</strong>
          </span>

          {latestCommand && (
            <span dir="ltr" className="font-mono text-[11px] text-slate-500 truncate">
              {latestCommand.command_type} ({latestCommand.status})
            </span>
          )}
        </div>
      </div>

      {/* Primary Lock / Unlock Actions */}
      <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={anyBusy}
            onClick={() => onSendCommand(device, 'LOCK_NOW')}
            className="flex-1 h-10 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {busyCommand === 'LOCK_NOW'
                ? isAr
                  ? 'جاري القفل...'
                  : 'Locking...'
                : isAr
                  ? 'قفل فوري'
                  : 'Lock Now'}
            </span>
          </button>

          <button
            type="button"
            disabled={anyBusy}
            onClick={() => onSendCommand(device, 'UNLOCK')}
            className="flex-1 h-10 px-3 rounded-lg border border-teal-700 bg-teal-50 hover:bg-teal-100 text-teal-900 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            <Unlock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {busyCommand === 'UNLOCK'
                ? isAr
                  ? 'جاري الفتح...'
                  : 'Unlocking...'
                : isAr
                  ? 'إلغاء القفل'
                  : 'Unlock'}
            </span>
          </button>
        </div>

        {/* Secondary Actions: PING, SYNC_POLICIES, Policies Manager */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={anyBusy}
            onClick={() => onSendCommand(device, 'PING')}
            className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            <Radio className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>
              {busyCommand === 'PING'
                ? '...'
                : isAr
                  ? 'فحص (Ping)'
                  : 'Ping'}
            </span>
          </button>

          <button
            type="button"
            disabled={anyBusy}
            onClick={() => onSendCommand(device, 'SYNC_POLICIES')}
            className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>
              {busyCommand === 'SYNC_POLICIES'
                ? '...'
                : isAr
                  ? 'مزامنة'
                  : 'Sync'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPolicy(device)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'القواعد' : 'Policies'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
