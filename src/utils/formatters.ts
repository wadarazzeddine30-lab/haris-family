import type { DeviceStatus, DeviceType, Language } from '../types/haris';

export function formatRelativeTime(isoString: string | null, lang: Language): string {
  if (!isoString) return lang === 'ar' ? 'غير متوفر' : 'Never';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));

  if (lang === 'en') {
    if (diffSec < 45) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin === 1) return '1 min ago';
    if (diffMin < 60) return `${diffMin} mins ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr === 1) return '1 hr ago';
    if (diffHr < 24) return `${diffHr} hrs ago`;
    return formatClockTime(isoString);
  }

  if (diffSec < 45) return 'الآن';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin === 1) return 'منذ دقيقة';
  if (diffMin === 2) return 'منذ دقيقتين';
  if (diffMin < 11) return `منذ ${diffMin} دقائق`;
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr === 1) return 'منذ ساعة';
  if (diffHr === 2) return 'منذ ساعتين';
  if (diffHr < 11) return `منذ ${diffHr} ساعات`;
  if (diffHr < 24) return `منذ ${diffHr} ساعة`;

  return formatClockTime(isoString);
}

export function formatClockTime(isoString: string | null): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatMinutes(minutes: number | null, lang: Language): string {
  if (minutes === null || minutes === undefined) {
    return lang === 'ar' ? 'غير محدد' : 'Unlimited';
  }
  if (minutes === 0) return lang === 'ar' ? '0 دقيقة (محظور)' : '0 min (Blocked)';
  if (lang === 'en') {
    if (minutes < 60) return `${minutes} min/day`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m === 0 ? `${h} hr/day` : `${h}h ${m}m/day`;
  }
  if (minutes < 60) return `${minutes} دقيقة / يوم`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) {
    if (h === 1) return 'ساعة واحدة / يوم';
    if (h === 2) return 'ساعتان / يوم';
    return `${h} ساعات / يوم`;
  }
  return `${h} س ${m} د / يوم`;
}

export function getDeviceTypeLabel(type: DeviceType, lang: Language): string {
  if (lang === 'en') {
    switch (type) {
      case 'phone':
        return 'Android Phone';
      case 'tablet':
        return 'Tablet';
      case 'tv':
        return 'Android TV';
    }
  }
  switch (type) {
    case 'phone':
      return 'هاتف أندرويد';
    case 'tablet':
      return 'جهاز لوحي';
    case 'tv':
      return 'تلفاز أندرويد';
  }
}

export function getDeviceStatusLabel(status: DeviceStatus, lang: Language): string {
  if (lang === 'en') {
    switch (status) {
      case 'online':
        return 'Online';
      case 'idle':
        return 'Idle';
      case 'locked':
        return 'Locked';
      case 'offline':
        return 'Offline';
    }
  }
  switch (status) {
    case 'online':
      return 'متصل';
    case 'idle':
      return 'خامل';
    case 'locked':
      return 'مقفول';
    case 'offline':
      return 'غير متصل';
  }
}

export function getEventTypeLabel(eventType: string, lang: Language): string {
  const normalized = eventType.toUpperCase();
  if (lang === 'en') {
    switch (normalized) {
      case 'DEVICE_WOKEN_UP':
        return 'Woken Up During Away Mode';
      case 'BLOCKED_APP_ATTEMPT':
        return 'Blocked App Attempt';
      case 'COMMAND_ACK':
      case 'COMMAND_EXECUTED':
        return 'Command Executed';
      case 'NETWORK_CHANGED':
        return 'Network / Settings Changed';
      case 'AWAY_MODE_ON':
        return 'Away Mode Activated';
      case 'AWAY_MODE_OFF':
        return 'Away Mode Disabled';
      default:
        return eventType;
    }
  }
  switch (normalized) {
    case 'DEVICE_WOKEN_UP':
      return 'تم تشغيل الجهاز أثناء وضع الخروج';
    case 'BLOCKED_APP_ATTEMPT':
      return 'محاولة فتح تطبيق محظور';
    case 'COMMAND_ACK':
    case 'COMMAND_EXECUTED':
      return 'تم تنفيذ الأمر بنجاح';
    case 'NETWORK_CHANGED':
      return 'محاولة إطفاء Wi-Fi أو تغيير الإعدادات';
    case 'AWAY_MODE_ON':
      return 'تفعيل وضع الخروج';
    case 'AWAY_MODE_OFF':
      return 'إيقاف وضع الخروج';
    default:
      return eventType;
  }
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatLogDetails(details: Record<string, unknown> | string | null): string {
  if (!details) return '';
  if (typeof details === 'string') return details;
  if (typeof details.message === 'string') return details.message;
  if (typeof details.reason === 'string') return details.reason;
  const entries = Object.entries(details).filter(
    ([, val]) => val !== null && val !== undefined && val !== ''
  );
  if (entries.length === 0) return '';
  return entries.map(([k, v]) => `${k}: ${String(v)}`).join(' · ');
}
