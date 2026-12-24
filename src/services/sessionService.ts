// src/services/sessionService.ts
import { getClientBrowserHeader } from '../utils/clientBrowser';

// ============================================
// CONFIGURACIÓN DE API
// ============================================

interface ViteEnvLike {
  VITE_API_URL?: string;
}

const metaEnv = (
  import.meta as ImportMeta & { env?: ViteEnvLike }
).env;

// ✅ URL de la API en Render (producción)
const API_BASE_URL =
  metaEnv?.VITE_API_URL || 'https://flutter-play-api.onrender.com';

// ============================================
// TIPOS PARA SESIONES
// ============================================

export interface Session {
  id: string;
  device_name: string;
  device_type: string;
  device_brand?: string;
  device_model?: string;
  browser: string;
  os: string;
  ip_address: string;
  location: string;
  is_current: boolean;
  last_activity: string;
  created_at: string;
}

export interface LoginHistory {
  device_fingerprint: string;
  id: string;
  login_type: string;
  ip_address: string;
  device_name: string;
  device_type: string;
  device_brand?: string;
  device_model?: string;
  browser: string;
  os: string;
  location: string;
  status: string;
  created_at: string;
}

export interface SecurityChange {
  id: string;
  change_type: string;
  old_value: string | null;
  new_value: string | null;
  ip_address: string;
  location: string;
  status: string;
  created_at: string;
}

export interface SecurityStats {
  total_logins: number;
  unique_devices: number;
  last_login: {
    date: string;
    device: string;
    ip: string;
  } | null;
  security_score: number;
  recommendations: string[];
  has_passkey?: boolean;
}

export interface ActiveSession {
  id: string;
  device_name: string;
  device_type: string;
  browser: string;
  os: string;
  ip_address: string;
  location: string;
  is_current: boolean;
  last_activity: string;
  created_at: string;
}

export interface TimeoutCheckResponse {
  is_expired: boolean;
  is_revoked: boolean;
  minutes_remaining: number;
  seconds_remaining: number;
  show_warning: boolean;
  last_activity: string | null;
  reason: 'timeout' | 'revoked' | 'not_found' | 'lifetime' | null;
}

export interface ExtendSessionResponse {
  message: string;
  extended: boolean;
  timeout_minutes: number;
  new_last_activity: string;
}

export interface SessionConfig {
  timeout_minutes: number;
  warning_minutes: number;
  max_lifetime_days: number;
  check_interval_seconds: number;
}

export interface RevokeSessionResponse {
  message: string;
  session_id: string;
}

export interface PurgedHistorySummary {
  deleted_sessions: number;
  deleted_login_history: number;
}

export interface RevokeAllResponse {
  message: string;
  revoked_count: number;
  include_current?: boolean;
  history_cleared?: PurgedHistorySummary | null;
}

export interface ClearHistoryResponse {
  message: string;
  deleted: PurgedHistorySummary;
}

// ============================================
// FUNCIONES AUXILIARES
// ============================================

const getToken = (): string | null => {
  return (
    localStorage.getItem('token') ||
    localStorage.getItem('access_token') ||
    localStorage.getItem('auth_token') ||
    null
  );
};

const getHeaders = async (): Promise<HeadersInit> => {
  const token = getToken();
  const clientBrowser = await getClientBrowserHeader();
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(clientBrowser && { 'X-Client-Browser': clientBrowser }),
  };
};

// ============================================
// FUNCIONES AUXILIARES PARA DISPOSITIVOS
// ============================================

export const getDeviceDisplayName = (device: {
  device_brand?: string;
  device_model?: string;
  device_name?: string;
}): string => {
  if (device.device_model && device.device_model !== 'Dispositivo Desconocido') {
    if (device.device_brand && device.device_brand !== 'Desconocido') {
      return `${device.device_brand} ${device.device_model}`;
    }
    return device.device_model;
  }
  return device.device_name || 'Dispositivo desconocido';
};

export const getDeviceBrandEmoji = (brand?: string): string => {
  const emojis: Record<string, string> = {
    Apple: '🍎',
    Samsung: '📱',
    Xiaomi: '📱',
    POCO: '📱',
    OnePlus: '📱',
    Google: '🔍',
    Huawei: '📱',
    Honor: '📱',
    Lenovo: '💻',
    Dell: '💻',
    HP: '💻',
    ASUS: '💻',
    Microsoft: '🪟',
    Motorola: '📱',
    Nokia: '📱',
    Sony: '📱',
  };
  return brand ? emojis[brand] || '💻' : '💻';
};

export const getDeviceBrandColor = (brand?: string): string => {
  const colors: Record<string, string> = {
    Apple: '#A2AAAD',
    Samsung: '#1428A0',
    Xiaomi: '#FF6900',
    POCO: '#FF6900',
    OnePlus: '#EB0029',
    Google: '#4285F4',
    Huawei: '#FF0000',
    Honor: '#005EFF',
    Lenovo: '#E2231A',
    Dell: '#007DB8',
    HP: '#0096D6',
    ASUS: '#005AA9',
    Microsoft: '#F25022',
    Motorola: '#5B5B5B',
    Nokia: '#124191',
    Sony: '#000000',
  };
  return brand ? colors[brand] || '#666666' : '#666666';
};

export const getDeviceTypeIcon = (deviceType?: string): string => {
  switch (deviceType?.toLowerCase()) {
    case 'mobile':
      return '📱';
    case 'tablet':
      return '📱';
    case 'desktop':
      return '💻';
    default:
      return '💻';
  }
};

// ============================================
// SERVICIO DE SESIONES
// ============================================

export const sessionService = {
  getSessions: async (): Promise<Session[]> => {
    try {
      const token = getToken();
      if (!token) {
        return [];
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/sessions/`, {
        method: 'GET',
        headers: await getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error al obtener sesiones: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [sessionService] Error getting sessions:', error);
      return [];
    }
  },

  getActiveSessions: async (): Promise<ActiveSession[]> => {
    try {
      const token = getToken();
      if (!token) {
        return [];
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/sessions/active-sessions`, {
        method: 'GET',
        headers: await getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error al obtener sesiones activas: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [sessionService] Error getting active sessions:', error);
      return [];
    }
  },

  revokeSession: async (sessionId: string): Promise<RevokeSessionResponse> => {
    const token = getToken();
    if (!token) {
      throw new Error('No hay token para revocar sesión');
    }

    const response = await fetch(`${API_BASE_URL}/api/v1/sessions/revoke-session/${sessionId}`, {
      method: 'POST',
      headers: await getHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Error al revocar sesión: ${response.status}`);
    }

    return response.json();
  },

  revokeCurrentSession: async (): Promise<RevokeSessionResponse> => {
    const token = getToken();
    if (!token) {
      throw new Error('No hay token para cerrar la sesión actual');
    }

    const response = await fetch(`${API_BASE_URL}/api/v1/sessions/revoke-current`, {
      method: 'POST',
      headers: await getHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Error al cerrar sesión actual: ${response.status}`);
    }

    return response.json();
  },

  revokeAllSessions: async (): Promise<RevokeAllResponse> => {
    const token = getToken();
    if (!token) {
      throw new Error('No hay token para revocar sesiones');
    }

    const response = await fetch(`${API_BASE_URL}/api/v1/sessions/revoke-all`, {
      method: 'POST',
      headers: await getHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Error al revocar sesiones: ${response.status}`);
    }

    const data = await response.json();
    return {
      message: data.message || 'Sesiones revocadas',
      revoked_count: data.revoked_count || 0,
      include_current: Boolean(data.include_current),
      history_cleared: data.history_cleared ?? null,
    };
  },

  revokeAllSessionsIncludingCurrent: async (
    includeCurrent = true,
    clearHistory = true
  ): Promise<RevokeAllResponse> => {
    const token = getToken();
    if (!token) {
      throw new Error('No hay token para revocar sesiones');
    }

    const params = new URLSearchParams({
      include_current: String(includeCurrent),
      clear_history: String(clearHistory),
    });

    const response = await fetch(
      `${API_BASE_URL}/api/v1/sessions/revoke-all?${params.toString()}`,
      {
        method: 'POST',
        headers: await getHeaders(),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Error al revocar sesiones: ${response.status}`);
    }

    const data = await response.json();
    return {
      message: data.message || 'Sesiones revocadas',
      revoked_count: data.revoked_count || 0,
      include_current: Boolean(data.include_current ?? includeCurrent),
      history_cleared: data.history_cleared ?? null,
    };
  },

  clearSessionHistory: async (includeLoginHistory = true): Promise<ClearHistoryResponse> => {
    const token = getToken();
    if (!token) {
      throw new Error('No hay token para limpiar el historial');
    }

    const response = await fetch(
      `${API_BASE_URL}/api/v1/sessions/history?include_login_history=${includeLoginHistory}`,
      {
        method: 'DELETE',
        headers: await getHeaders(),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Error al limpiar historial: ${response.status}`);
    }

    return response.json();
  },

  checkTimeout: async (): Promise<TimeoutCheckResponse> => {
    try {
      const token = getToken();
      if (!token) {
        return {
          is_expired: true,
          is_revoked: false,
          minutes_remaining: 0,
          seconds_remaining: 0,
          show_warning: false,
          last_activity: null,
          reason: 'not_found',
        };
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/sessions/check-timeout`, {
        method: 'GET',
        headers: await getHeaders(),
      });

      if (!response.ok) {
        if (response.status === 401) {
          return {
            is_expired: true,
            is_revoked: true,
            minutes_remaining: 0,
            seconds_remaining: 0,
            show_warning: false,
            last_activity: null,
            reason: 'revoked',
          };
        }
        throw new Error(`Error al verificar timeout: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [sessionService] Error checking timeout:', error);
      return {
        is_expired: false,
        is_revoked: false,
        minutes_remaining: 30,
        seconds_remaining: 1800,
        show_warning: false,
        last_activity: null,
        reason: null,
      };
    }
  },

  extendSession: async (): Promise<ExtendSessionResponse> => {
    const token = getToken();
    if (!token) {
      throw new Error('No hay token para extender sesión');
    }

    const response = await fetch(`${API_BASE_URL}/api/v1/sessions/extend-session`, {
      method: 'POST',
      headers: await getHeaders(),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Error al extender sesión: ${response.status}`);
    }

    return response.json();
  },

  updateActivity: async (): Promise<boolean> => {
    try {
      const token = getToken();
      if (!token) {
        return false;
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/sessions/update-activity`, {
        method: 'POST',
        headers: await getHeaders(),
      });

      return response.ok;
    } catch (error) {
      console.error('❌ [sessionService] Error updating activity:', error);
      return false;
    }
  },

  getSessionConfig: async (): Promise<SessionConfig> => {
    const fallback: SessionConfig = {
      timeout_minutes: 30,
      warning_minutes: 2,
      max_lifetime_days: 30,
      check_interval_seconds: 60,
    };

    try {
      const token = getToken();
      if (!token) {
        return fallback;
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/sessions/config`, {
        method: 'GET',
        headers: await getHeaders(),
      });

      if (!response.ok) {
        return fallback;
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [sessionService] Error getting session config:', error);
      return fallback;
    }
  },

  getLoginHistory: async (limit = 50, offset = 0): Promise<LoginHistory[]> => {
    try {
      const token = getToken();
      if (!token) {
        return [];
      }

      const response = await fetch(
        `${API_BASE_URL}/api/v1/sessions/login-history?limit=${limit}&offset=${offset}`,
        {
          method: 'GET',
          headers: await getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Error al obtener historial de login: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [sessionService] Error getting login history:', error);
      return [];
    }
  },

  getSecurityChanges: async (limit = 50, offset = 0): Promise<SecurityChange[]> => {
    try {
      const token = getToken();
      if (!token) {
        return [];
      }

      const response = await fetch(
        `${API_BASE_URL}/api/v1/sessions/security-changes?limit=${limit}&offset=${offset}`,
        {
          method: 'GET',
          headers: await getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Error al obtener cambios de seguridad: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [sessionService] Error getting security changes:', error);
      return [];
    }
  },

  getSecurityStats: async (): Promise<SecurityStats> => {
    try {
      const token = getToken();
      if (!token) {
        return {
          total_logins: 0,
          unique_devices: 0,
          last_login: null,
          security_score: 0,
          recommendations: ['Inicia sesión para ver estadísticas de seguridad'],
          has_passkey: false,
        };
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/sessions/security-stats`, {
        method: 'GET',
        headers: await getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error al obtener estadísticas de seguridad: ${response.status}`);
      }

      const data = await response.json();
      return {
        total_logins: data.total_logins ?? 0,
        unique_devices: data.unique_devices ?? 0,
        last_login: data.last_login ?? null,
        security_score: data.security_score ?? 0,
        recommendations: data.recommendations ?? [],
        has_passkey: data.has_passkey ?? false,
      };
    } catch (error) {
      console.error('❌ [sessionService] Error getting security stats:', error);
      return {
        total_logins: 0,
        unique_devices: 0,
        last_login: null,
        security_score: 0,
        recommendations: ['No se pudieron cargar las estadísticas de seguridad'],
        has_passkey: false,
      };
    }
  },

  getRecentActivity: async (
    limit = 20
  ): Promise<{ login_history: LoginHistory[]; security_changes: SecurityChange[] }> => {
    try {
      const [loginHistory, securityChanges] = await Promise.all([
        sessionService.getLoginHistory(limit, 0),
        sessionService.getSecurityChanges(limit, 0),
      ]);

      return { login_history: loginHistory, security_changes: securityChanges };
    } catch (error) {
      console.error('❌ [sessionService] Error getting recent activity:', error);
      return { login_history: [], security_changes: [] };
    }
  },
};

export default sessionService;