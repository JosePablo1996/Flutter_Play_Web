// src/context/AuthContext.tsx
import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { authApi, sessionsApi } from '../services/api';
import { twoFactorService } from '../services/twoFactorService';
import sessionService from '../services/sessionService';
import type {
  User,
  LoginCredentials,
  RegisterData,
  AuthResponse,
} from '../types';

interface ExtendedUser extends User {
  email: string;
  two_factor_enabled?: boolean;
}

interface TwoFactorState {
  requires2FA: boolean;
  tempToken: string | null;
  email: string | null;
}

interface LoginResult {
  requires2FA?: boolean;
  tempToken?: string;
  user?: ExtendedUser;
}

export interface SessionPayload {
  access_token: string;
  refresh_token?: string | null;
  user?: ExtendedUser | null;
}

interface AuthContextType {
  user: ExtendedUser | null;
  loading: boolean;
  login: (credentials: LoginCredentials) => Promise<LoginResult>;
  verify2FA: (code: string, tempToken: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  completeAuthSession: (payload: SessionPayload) => Promise<void>;
  logout: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  isAuthenticated: boolean;
  twoFactorState: TwoFactorState;
  clearTwoFactorState: () => void;
  refreshUser: () => Promise<void>;

  // Estado y funciones de sesiones activas
  showActiveSessionWarning: boolean;
  setShowActiveSessionWarning: (show: boolean) => void;
  checkActiveSessions: () => Promise<boolean>;
  closeActiveSessionWarning: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clearStoredTokens = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('temp_2fa_token');
};

const isUnauthorizedError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const err = error as {
    response?: { status?: number };
    status?: number;
    message?: string;
  };
  return (
    err.response?.status === 401 ||
    err.status === 401 ||
    Boolean(err.message && err.message.includes('401'))
  );
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<ExtendedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [twoFactorState, setTwoFactorState] = useState<TwoFactorState>({
    requires2FA: false,
    tempToken: null,
    email: null,
  });

  const [showActiveSessionWarning, setShowActiveSessionWarning] = useState(false);

  const checkActiveSessions = useCallback(async (): Promise<boolean> => {
    try {
      const activeSessions = await sessionService.getActiveSessions();
      if (activeSessions.length > 1) {
        window.setTimeout(() => {
          setShowActiveSessionWarning(true);
        }, 1500);
        return true;
      }
      return false;
    } catch (error) {
      console.error('❌ [AuthContext] Error verificando sesiones:', error);
      return false;
    }
  }, []);

  const closeActiveSessionWarning = useCallback(() => {
    setShowActiveSessionWarning(false);
  }, []);

  const persistSession = useCallback(
    (payload: SessionPayload) => {
      const { access_token, refresh_token, user: payloadUser } = payload;

      sessionStorage.removeItem('temp_2fa_token');
      localStorage.setItem('token', access_token);
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('auth_token', access_token);

      if (refresh_token) {
        localStorage.setItem('refresh_token', refresh_token);
      }

      if (payloadUser) {
        localStorage.setItem('user', JSON.stringify(payloadUser));
        setUser(payloadUser);
      }

      setTwoFactorState({
        requires2FA: false,
        tempToken: null,
        email: null,
      });

      window.setTimeout(() => {
        void checkActiveSessions();
      }, 500);
    },
    [checkActiveSessions]
  );

  const loadUser = useCallback(async () => {
    try {
      const token = twoFactorService.getToken();
      if (!token) {
        setLoading(false);
        return;
      }

      const response = await authApi.getMe();
      const profileUser = response.data as ExtendedUser;
      setUser(profileUser);
      localStorage.setItem('user', JSON.stringify(profileUser));
    } catch (error) {
      console.error('Error loading user:', error);
      if (isUnauthorizedError(error)) {
        clearStoredTokens();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      const token = twoFactorService.getToken();
      if (token && isMounted) {
        await loadUser();
      } else if (isMounted) {
        setLoading(false);
      }
    };

    void initAuth();

    return () => {
      isMounted = false;
    };
  }, [loadUser]);

  const refreshUser = useCallback(async () => {
    try {
      const response = await authApi.getMe();
      const profileUser = response.data as ExtendedUser;
      setUser(profileUser);
      localStorage.setItem('user', JSON.stringify(profileUser));
    } catch (error) {
      console.error('Error refreshing user:', error);
      if (isUnauthorizedError(error)) {
        clearStoredTokens();
        setUser(null);
      }
      throw error;
    }
  }, []);

  const completeAuthSession = useCallback(
    async (payload: SessionPayload): Promise<void> => {
      persistSession(payload);
      try {
        await refreshUser();
      } catch (error) {
        if (!payload.user || isUnauthorizedError(error)) {
          throw error;
        }
      }
    },
    [persistSession, refreshUser]
  );

  const login = useCallback(
    async (credentials: LoginCredentials): Promise<LoginResult> => {
      try {
        const response = await authApi.login(credentials);
        const data: AuthResponse = response.data;

        if (data.requires_2fa && data.temp_token) {
          setTwoFactorState({
            requires2FA: true,
            tempToken: data.temp_token,
            email: credentials.email,
          });

          clearStoredTokens();
          setUser(null);

          return {
            requires2FA: true,
            tempToken: data.temp_token,
            user: data.user as ExtendedUser,
          };
        }

        if (data.access_token) {
          persistSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            user: data.user as ExtendedUser,
          });
        }

        return { requires2FA: false };
      } catch (error) {
        console.error('Login error:', error);
        throw error;
      }
    },
    [persistSession]
  );

  const verify2FA = useCallback(
    async (code: string, tempToken: string): Promise<void> => {
      try {
        const data = await twoFactorService.verifyLogin(code, tempToken);

        if (data.success && data.access_token) {
          persistSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            user: data.user as ExtendedUser | undefined,
          });
        } else {
          throw new Error('Respuesta inválida del servidor');
        }
      } catch (error) {
        console.error('2FA verification error:', error);
        throw error;
      }
    },
    [persistSession]
  );

  const register = useCallback(
    async (data: RegisterData): Promise<void> => {
      const response = await authApi.register(data);
      const authData: AuthResponse = response.data;

      if (authData.access_token) {
        persistSession({
          access_token: authData.access_token,
          refresh_token: authData.refresh_token,
          user: authData.user as ExtendedUser,
        });
      }
    },
    [persistSession]
  );

  const logout = useCallback(async (): Promise<void> => {
    const token = twoFactorService.getToken();
    if (token) {
      try {
        await authApi.logout();
      } catch (error) {
        console.warn('No se pudo notificar logout al backend:', error);
      }
    }

    clearStoredTokens();
    setUser(null);
    setLoading(false);
    setTwoFactorState({
      requires2FA: false,
      tempToken: null,
      email: null,
    });
    setShowActiveSessionWarning(false);
  }, []);

  const logoutAllDevices = useCallback(async (): Promise<void> => {
    const token = twoFactorService.getToken();
    if (token) {
      try {
        await sessionsApi.revokeAll(true, true);
      } catch (error) {
        console.warn(
          'No se pudieron revocar todas las sesiones en el backend:',
          error
        );
      }
    }

    clearStoredTokens();
    sessionStorage.clear();
    setUser(null);
    setLoading(false);
    setTwoFactorState({
      requires2FA: false,
      tempToken: null,
      email: null,
    });
    setShowActiveSessionWarning(false);
  }, []);

  const clearTwoFactorState = useCallback((): void => {
    setTwoFactorState({
      requires2FA: false,
      tempToken: null,
      email: null,
    });
  }, []);

  const value: AuthContextType = {
    user,
    loading,
    login,
    verify2FA,
    register,
    completeAuthSession,
    logout,
    logoutAllDevices,
    isAuthenticated: !!user,
    twoFactorState,
    clearTwoFactorState,
    refreshUser,

    showActiveSessionWarning,
    setShowActiveSessionWarning,
    checkActiveSessions,
    closeActiveSessionWarning,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};