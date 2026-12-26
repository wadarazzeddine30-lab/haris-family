export type Language = 'ar' | 'en';

export type DeviceType = 'phone' | 'tablet' | 'tv';

export type DeviceStatus = 'online' | 'idle' | 'locked' | 'offline';

export type CommandType = 'LOCK_NOW' | 'UNLOCK' | 'PING' | 'SYNC_POLICIES';

export type CommandStatus = 'pending' | 'sent' | 'executed' | 'failed';

export interface FamilyProfile {
  id: string;
  full_name: string | null;
  away_mode: boolean;
  admin_pin: string | null;
  created_at: string;
  updated_at: string;
}

export interface Device {
  id: string;
  parent_id: string;
  device_name: string;
  device_type: DeviceType;
  agent_token: string | null;
  status: DeviceStatus;
  is_locked: boolean;
  battery_level: number | null;
  fcm_token: string | null;
  last_seen_at: string | null;
  created_at: string;
}

export interface PairingCode {
  id: string;
  parent_id: string;
  code: string;
  device_type: DeviceType;
  suggested_name: string | null;
  used: boolean;
  expires_at: string;
  created_at: string;
}

export interface AppPolicy {
  id: string;
  parent_id: string;
  device_id: string;
  package_name: string;
  app_label: string;
  is_blocked: boolean;
  daily_limit_minutes: number | null;
  created_at: string;
}

export interface DeviceCommand {
  id: string;
  parent_id: string;
  device_id: string;
  command_type: CommandType;
  payload: Record<string, unknown> | null;
  status: CommandStatus;
  created_at: string;
  executed_at: string | null;
}

export interface ActivityLog {
  id: string;
  parent_id: string;
  device_id: string | null;
  event_type: string;
  package_name: string | null;
  details: Record<string, unknown> | string | null;
  created_at: string;
}

export interface ParentPushToken {
  id: string;
  parent_id: string;
  token: string;
  platform: string;
  created_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

export interface PackagePreset {
  packageName: string;
  label: string;
  recommendedForTv?: boolean;
}

export const POPULAR_ANDROID_PACKAGES: PackagePreset[] = [
  { packageName: 'com.google.android.youtube.tv', label: 'YouTube TV', recommendedForTv: true },
  { packageName: 'com.google.android.youtube', label: 'YouTube' },
  { packageName: 'com.netflix.ninja', label: 'Netflix (Android TV)', recommendedForTv: true },
  { packageName: 'com.netflix.mediaclient', label: 'Netflix' },
  { packageName: 'com.zhiliaoapp.musically', label: 'TikTok' },
  { packageName: 'com.instagram.android', label: 'Instagram' },
  { packageName: 'com.snapchat.android', label: 'Snapchat' },
  { packageName: 'com.roblox.client', label: 'Roblox' },
  { packageName: 'com.tencent.ig', label: 'PUBG Mobile' },
  { packageName: 'net.mbc.shahid', label: 'Shahid', recommendedForTv: true },
];
