import React, { useState } from 'react';
import {
  AlertTriangle,
  ShieldBan,
  CheckCircle2,
  WifiOff,
  Smartphone,
  Tablet,
  Tv,
  Activity,
} from 'lucide-react';
import type { ActivityLog, Device, Language } from '../types/haris';
import {
  formatClockTime,
  formatLogDetails,
  formatRelativeTime,
  getEventTypeLabel,
} from '../utils/formatters';

interface ActivityLogPanelProps {
  logs: ActivityLog[];
  devices: Device[];
  lang: Language;
  compact?: boolean;
  onViewAll?: () => void;
}

export const ActivityLogPanel: React.FC<ActivityLogPanelProps> = ({
  logs,
  devices,
  lang,
  compact = false,
  onViewAll,
}) => {
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState<string>('ALL');

  const deviceMap = new Map(devices.map((d) => [d.id, d]));

  const filters = [
    { value: 'ALL', label: isAr ? 'الكل' : 'All' },
    { value: 'DEVICE_WOKEN_UP', label: isAr ? 'تشغيل أثناء الخروج' : 'Woken Up' },
    { value: 'BLOCKED_APP_ATTEMPT', label: isAr ? 'تطبيق محظور' : 'Blocked App' },
    { value: 'COMMAND_ACK', label: isAr ? 'تنفيذ الأوامر' : 'Command Ack' },
    { value: 'NETWORK_CHANGED', label: isAr ? 'تغيير الشبكة' : 'Network' },
  ];

  const filteredLogs =
    filter === 'ALL'
      ? logs
      : logs.filter((log) => log.event_type.toUpperCase() === filter);
  const visibleLogs = compact ? filteredLogs.slice(0, 6) : filteredLogs;

  const renderEventIcon = (eventType: string) => {
    const type = eventType.toUpperCase();
    if (type === 'DEVICE_WOKEN_UP' || type === 'AWAY_MODE_ON') {
      return (
        <div className="w-9 h-9 rounded-lg bg-red-50 text-red-700 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'BLOCKED_APP_ATTEMPT') {
      return (
        <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
          <ShieldBan className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'NETWORK_CHANGED') {
      return (
        <div className="w-9 h-9 rounded-lg bg-red-50 text-red-700 flex items-center justify-center shrink-0">
          <WifiOff className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'COMMAND_ACK' || type === 'COMMAND_EXECUTED') {
      return (
        <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
        <Activity className="w-4 h-4" />
      </div>
    );
  };

  const renderDeviceMiniIcon = (device?: Device) => {
    if (!device) return null;
    if (device.device_type === 'phone') {
      return <Smartphone className="w-3.5 h-3.5 text-slate-400" />;
    }
    if (device.device_type === 'tablet') {
      return <Tablet className="w-3.5 h-3.5 text-slate-400" />;
    }
    return <Tv className="w-3.5 h-3.5 text-slate-400" />;
  };

  return (
    <section
      aria-label={isAr ? 'سجل التنبيهات والنشاط' : 'Activity Log'}
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {isAr ? 'سجل التنبيهات والنشاط' : 'Recent Activity & Alerts'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAr
              ? `تحديث لحظي للأحداث الواردة من أجهزتك (${filteredLogs.length} حدث)`
              : `Real-time events streamed from linked devices (${filteredLogs.length} events)`}
          </p>
        </div>

        {compact && onViewAll && logs.length > 0 && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap self-start sm:self-auto"
          >
            {isAr ? 'عرض السجل الكامل' : 'View All Logs'}
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="px-5 py-3 bg-slate-50/80 border-b border-slate-200">
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg overflow-x-auto max-w-full"
          role="tablist"
        >
          {filters.map((item) => {
            const active = filter === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Feed List */}
      {visibleLogs.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {isAr ? 'لا توجد أحداث مسجلة بعد' : 'No activity logs yet'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isAr
              ? 'ستظهر التنبيهات هنا تلقائياً فور ورودها من أجهزة عائلتك.'
              : 'Events from your family devices will stream here in real time.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {visibleLogs.map((log) => {
            const linkedDevice = log.device_id ? deviceMap.get(log.device_id) : undefined;
            const detailText = formatLogDetails(log.details);

            return (
              <div
                key={log.id}
                className="px-5 py-3.5 hover:bg-slate-50/70 transition-colors flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {renderEventIcon(log.event_type)}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      {getEventTypeLabel(log.event_type, lang)}
                    </p>
                    {detailText && (
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {detailText}
                      </p>
                    )}
                    <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500">
                      {linkedDevice && (
                        <>
                          <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                            {renderDeviceMiniIcon(linkedDevice)}
                            <span>{linkedDevice.device_name}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      {log.package_name && (
                        <>
                          <span dir="ltr" className="font-mono text-[11px] text-amber-800">
                            {log.package_name}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span dir="ltr" className="font-mono text-[11px] text-slate-400">
                        {log.event_type}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-end shrink-0">
                  <p className="text-xs font-medium text-slate-700 tabular-nums">
                    {formatRelativeTime(log.created_at, lang)}
                  </p>
                  <p
                    dir="ltr"
                    className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5"
                  >
                    {formatClockTime(log.created_at)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
