import { isSupabaseConfigured, supabase } from './supabaseClient';
import type {
  ActivityLog,
  AppPolicy,
  AuthUser,
  CommandType,
  Device,
  DeviceCommand,
  DeviceType,
  FamilyProfile,
  PairingCode,
  ParentPushToken,
} from '../types/haris';

function assertSupabaseReady(): void {
  if (!isSupabaseConfigured) {
    throw new Error(
      'يرجى ضبط متغيرات البيئة VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY للاتصال بمشروع Supabase.'
    );
  }
}

async function requireUser(): Promise<AuthUser> {
  assertSupabaseReady();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error('انتهت جلسة الدخول، يرجى تسجيل الدخول مرة أخرى.');
  }
  const user = data.user;
  return {
    id: user.id,
    email: user.email ?? '',
    fullName:
      (user.user_metadata?.full_name as string | undefined) ||
      user.email?.split('@')[0] ||
      'ولي الأمر',
  };
}

export const deviceService = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  // ---------------------------------------------------------------------------
  // Parent Authentication (Supabase Auth: Email / Password)
  // ---------------------------------------------------------------------------
  subscribeToAuthState(callback: (user: AuthUser | null) => void): () => void {
    if (!isSupabaseConfigured) {
      callback(null);
      return () => {};
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data.session?.user;
      callback(
        u
          ? {
              id: u.id,
              email: u.email ?? '',
              fullName:
                (u.user_metadata?.full_name as string | undefined) ||
                u.email?.split('@')[0] ||
                'ولي الأمر',
            }
          : null
      );
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      callback(
        u
          ? {
              id: u.id,
              email: u.email ?? '',
              fullName:
                (u.user_metadata?.full_name as string | undefined) ||
                u.email?.split('@')[0] ||
                'ولي الأمر',
            }
          : null
      );
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  },

  async signIn(email: string, password: string): Promise<void> {
    assertSupabaseReady();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw new Error(error.message);
    }
  },

  async signUp(
    email: string,
    password: string,
    fullName: string
  ): Promise<{ needsEmailConfirmation: boolean }> {
    assertSupabaseReady();
    const cleanName = fullName.trim() || email.split('@')[0] || 'ولي الأمر';
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: cleanName },
      },
    });
    if (error) {
      throw new Error(error.message);
    }
    return { needsEmailConfirmation: !data.session };
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut();
  },

  // ---------------------------------------------------------------------------
  // Family Profile (family_profiles) & Away Mode RPC (toggle_away_mode)
  // ---------------------------------------------------------------------------
  async getOrCreateProfile(): Promise<FamilyProfile> {
    const user = await requireUser();
    const { data: existing, error: selectErr } = await supabase
      .from('family_profiles')
      .select('id, full_name, away_mode, admin_pin, created_at, updated_at')
      .eq('id', user.id)
      .maybeSingle();

    if (selectErr) throw new Error(selectErr.message);
    if (existing) return existing as FamilyProfile;

    const { data: created, error: insertErr } = await supabase
      .from('family_profiles')
      .insert({
        id: user.id,
        full_name: user.fullName,
        away_mode: false,
      })
      .select('id, full_name, away_mode, admin_pin, created_at, updated_at')
      .single();

    if (insertErr) throw new Error(insertErr.message);
    return created as FamilyProfile;
  },

  async updateProfile(updates: {
    full_name?: string;
    admin_pin?: string;
  }): Promise<FamilyProfile> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('family_profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)
      .select('id, full_name, away_mode, admin_pin, created_at, updated_at')
      .single();

    if (error) throw new Error(error.message);
    return data as FamilyProfile;
  },

  async toggleAwayMode(enabled: boolean): Promise<void> {
    await requireUser();
    const { error } = await supabase.rpc('toggle_away_mode', {
      p_enabled: enabled,
    });
    if (error) throw new Error(error.message);
  },

  // ---------------------------------------------------------------------------
  // Devices (devices) & Commands (device_commands)
  // ---------------------------------------------------------------------------
  async getDevices(): Promise<Device[]> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('devices')
      .select(
        'id, parent_id, device_name, device_type, agent_token, status, is_locked, battery_level, fcm_token, last_seen_at, created_at'
      )
      .eq('parent_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as Device[];
  },

  async removeDevice(deviceId: string): Promise<void> {
    const user = await requireUser();
    const { error } = await supabase
      .from('devices')
      .delete()
      .eq('id', deviceId)
      .eq('parent_id', user.id);

    if (error) throw new Error(error.message);
  },

  async sendCommand(
    deviceId: string,
    commandType: CommandType,
    payload: Record<string, unknown> = {}
  ): Promise<DeviceCommand> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('device_commands')
      .insert({
        parent_id: user.id,
        device_id: deviceId,
        command_type: commandType,
        payload,
        status: 'pending',
      })
      .select(
        'id, parent_id, device_id, command_type, payload, status, created_at, executed_at'
      )
      .single();

    if (error) throw new Error(error.message);
    return data as DeviceCommand;
  },

  async getRecentCommands(limit = 30): Promise<DeviceCommand[]> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('device_commands')
      .select(
        'id, parent_id, device_id, command_type, payload, status, created_at, executed_at'
      )
      .eq('parent_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return (data ?? []) as DeviceCommand[];
  },

  // ---------------------------------------------------------------------------
  // Pairing Codes (pairing_codes)
  // ---------------------------------------------------------------------------
  async createPairingCode(
    deviceType: DeviceType,
    suggestedName: string
  ): Promise<PairingCode> {
    const user = await requireUser();
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();

    const { data, error } = await supabase
      .from('pairing_codes')
      .insert({
        parent_id: user.id,
        code,
        device_type: deviceType,
        suggested_name: suggestedName.trim() || null,
        used: false,
        expires_at: expiresAt,
      })
      .select(
        'id, parent_id, code, device_type, suggested_name, used, expires_at, created_at'
      )
      .single();

    if (error) throw new Error(error.message);
    return data as PairingCode;
  },

  async getActivePairingCodes(): Promise<PairingCode[]> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('pairing_codes')
      .select(
        'id, parent_id, code, device_type, suggested_name, used, expires_at, created_at'
      )
      .eq('parent_id', user.id)
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) throw new Error(error.message);
    return (data ?? []) as PairingCode[];
  },

  // ---------------------------------------------------------------------------
  // App Policies (app_policies — one row per package_name per device)
  // ---------------------------------------------------------------------------
  async getAllAppPolicies(): Promise<AppPolicy[]> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('app_policies')
      .select(
        'id, parent_id, device_id, package_name, app_label, is_blocked, daily_limit_minutes, created_at'
      )
      .eq('parent_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as AppPolicy[];
  },

  async getDevicePolicies(deviceId: string): Promise<AppPolicy[]> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('app_policies')
      .select(
        'id, parent_id, device_id, package_name, app_label, is_blocked, daily_limit_minutes, created_at'
      )
      .eq('parent_id', user.id)
      .eq('device_id', deviceId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as AppPolicy[];
  },

  async upsertAppPolicy(input: {
    device_id: string;
    package_name: string;
    app_label: string;
    is_blocked: boolean;
    daily_limit_minutes: number | null;
  }): Promise<AppPolicy> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('app_policies')
      .insert({
        parent_id: user.id,
        device_id: input.device_id,
        package_name: input.package_name.trim().toLowerCase(),
        app_label: input.app_label.trim() || input.package_name.trim(),
        is_blocked: input.is_blocked,
        daily_limit_minutes: input.daily_limit_minutes,
      })
      .select(
        'id, parent_id, device_id, package_name, app_label, is_blocked, daily_limit_minutes, created_at'
      )
      .single();

    if (error) throw new Error(error.message);
    return data as AppPolicy;
  },

  async updateAppPolicy(
    policyId: string,
    updates: {
      app_label?: string;
      is_blocked?: boolean;
      daily_limit_minutes?: number | null;
    }
  ): Promise<AppPolicy> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('app_policies')
      .update(updates)
      .eq('id', policyId)
      .eq('parent_id', user.id)
      .select(
        'id, parent_id, device_id, package_name, app_label, is_blocked, daily_limit_minutes, created_at'
      )
      .single();

    if (error) throw new Error(error.message);
    return data as AppPolicy;
  },

  async deleteAppPolicy(policyId: string): Promise<void> {
    const user = await requireUser();
    const { error } = await supabase
      .from('app_policies')
      .delete()
      .eq('id', policyId)
      .eq('parent_id', user.id);

    if (error) throw new Error(error.message);
  },

  // ---------------------------------------------------------------------------
  // Activity Logs (activity_logs) & Parent Push Tokens (parent_push_tokens)
  // ---------------------------------------------------------------------------
  async getActivityLogs(limit = 60): Promise<ActivityLog[]> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('activity_logs')
      .select('id, parent_id, device_id, event_type, package_name, details, created_at')
      .eq('parent_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return (data ?? []) as ActivityLog[];
  },

  async getParentPushTokens(): Promise<ParentPushToken[]> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('parent_push_tokens')
      .select('id, parent_id, token, platform, created_at')
      .eq('parent_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as ParentPushToken[];
  },

  async registerParentPushToken(token: string, platform = 'web'): Promise<ParentPushToken> {
    const user = await requireUser();
    const { data, error } = await supabase
      .from('parent_push_tokens')
      .insert({
        parent_id: user.id,
        token: token.trim(),
        platform,
      })
      .select('id, parent_id, token, platform, created_at')
      .single();

    if (error) throw new Error(error.message);
    return data as ParentPushToken;
  },

  // ---------------------------------------------------------------------------
  // Realtime Subscriptions (devices, activity_logs, family_profiles, device_commands)
  // ---------------------------------------------------------------------------
  subscribeToRealtime(
    parentId: string,
    handlers: {
      onDevicesChange: () => void;
      onLogsChange: () => void;
      onProfileChange: () => void;
      onCommandsChange?: () => void;
    }
  ): () => void {
    if (!isSupabaseConfigured) return () => {};

    const channel = supabase
      .channel(`haris-parent-${parentId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'devices',
          filter: `parent_id=eq.${parentId}`,
        },
        () => handlers.onDevicesChange()
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'activity_logs',
          filter: `parent_id=eq.${parentId}`,
        },
        () => handlers.onLogsChange()
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'family_profiles',
          filter: `id=eq.${parentId}`,
        },
        () => handlers.onProfileChange()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'device_commands',
          filter: `parent_id=eq.${parentId}`,
        },
        () => handlers.onCommandsChange?.()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
