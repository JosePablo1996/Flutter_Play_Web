// src/pages/SecurityPage.tsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import { useNotifications } from '../hooks/useNotifications';
import { authApi } from '../services/api';
import { twoFactorService } from '../services/twoFactorService';
import { webauthnService } from '../services/webauthnService';
import {
  sessionService,
  type Session,
  type LoginHistory,
  type SecurityChange,
  type SecurityStats,
} from '../services/sessionService';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Lock,
  Globe,
  History,
  AlertTriangle,
  ArrowLeft,
  LogOut,
  Trash2,
} from 'lucide-react';
import TabNavigation, { type TabItem } from '../components/Security/TabNavigation';
import {
  GeneralTab,
  AuthTab,
  SessionsTab,
  LoginHistoryTab,
  SecurityChangesTab,
  DangerTab,
} from './Security';

import { ActiveSessionWarning } from '../components/Security/ActiveSessionWarning';

interface ViteMetaEnv {
  DEV?: boolean;
}

type SessionServiceWithBulkOptions = typeof sessionService & {
  revokeAllSessionsIncludingCurrent?: (
    includeCurrent?: boolean,
    clearHistory?: boolean
  ) => Promise<{ revoked_count?: number }>;
};

const isDevelopmentEnv = (): boolean =>
  Boolean((import.meta as ImportMeta & { env?: ViteMetaEnv }).env?.DEV);

const SecurityPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    logout,
    logoutAllDevices,
    showActiveSessionWarning,
    closeActiveSessionWarning,
  } = useAuth();

  const { colors } = useTheme();
  const { showSuccess, showError, showWarning, showInfo } = useNotification();
  const { notifySessionRevoked } = useNotifications();

  const isDevelopment = useMemo(() => isDevelopmentEnv(), []);

  const [activeTab, setActiveTab] = useState<string>('general');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [showRevokeAllConfirm, setShowRevokeAllConfirm] = useState(false);

  const [isPasskeyEnabled, setIsPasskeyEnabled] = useState(false);
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [, setIsLoading2FA] = useState(true);
  const [, setIsLoadingPasskey] = useState(true);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [revokingSession, setRevokingSession] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);
  const [errorSessions, setErrorSessions] = useState<string | null>(null);

  const [loginHistory, setLoginHistory] = useState<LoginHistory[]>([]);
  const [securityChanges, setSecurityChanges] = useState<SecurityChange[]>([]);
  const [securityStats, setSecurityStats] = useState<SecurityStats | null>(null);
  const [loadingLoginHistory, setLoadingLoginHistory] = useState(false);
  const [loadingSecurityChanges, setLoadingSecurityChanges] = useState(false);

  const [loginHistoryLimit, setLoginHistoryLimit] = useState(10);
  const [securityChangesLimit, setSecurityChangesLimit] = useState(10);
  const [hasMoreLoginHistory, setHasMoreLoginHistory] = useState(true);
  const [hasMoreSecurityChanges, setHasMoreSecurityChanges] = useState(true);

  const effectivePasskeyEnabled = useMemo(
    () => Boolean(isPasskeyEnabled || securityStats?.has_passkey),
    [isPasskeyEnabled, securityStats?.has_passkey]
  );

  const calculateSecurityScore = useCallback(() => {
    let score = 40;

    if (is2FAEnabled) score += 30;
    if (effectivePasskeyEnabled) score += 20;
    score += 10;

    return Math.min(score, 100);
  }, [is2FAEnabled, effectivePasskeyEnabled]);

  const securityScore = calculateSecurityScore();

  const getLastLogin = useCallback(() => {
    if (securityStats?.last_login?.date) {
      return new Date(securityStats.last_login.date).toLocaleString();
    }
    if (loginHistory.length > 0) {
      return new Date(loginHistory[0].created_at).toLocaleString();
    }
    return 'No disponible';
  }, [securityStats, loginHistory]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    setErrorSessions(null);
    try {
      const data = await sessionService.getSessions();
      setSessions(data);
    } catch (error) {
      console.error('Error loading sessions:', error);
      setErrorSessions('Error al cargar las sesiones activas');
      showError('Error', 'No se pudieron cargar las sesiones activas');
    } finally {
      setLoadingSessions(false);
    }
  }, [showError]);

  const loadLoginHistory = useCallback(async () => {
    setLoadingLoginHistory(true);
    try {
      const data = await sessionService.getLoginHistory(loginHistoryLimit, 0);
      setLoginHistory(data);
      setHasMoreLoginHistory(data.length === loginHistoryLimit);
    } catch (error) {
      console.error('Error loading login history:', error);
      showError('Error', 'No se pudo cargar el historial de inicios de sesión');
    } finally {
      setLoadingLoginHistory(false);
    }
  }, [loginHistoryLimit, showError]);

  const loadMoreLoginHistory = useCallback(async () => {
    const newLimit = loginHistoryLimit + 10;
    setLoginHistoryLimit(newLimit);
    setLoadingLoginHistory(true);
    try {
      const data = await sessionService.getLoginHistory(newLimit, 0);
      setLoginHistory(data);
      setHasMoreLoginHistory(data.length === newLimit);
    } catch (error) {
      console.error('Error loading more login history:', error);
      showError('Error', 'No se pudieron cargar más registros');
    } finally {
      setLoadingLoginHistory(false);
    }
  }, [loginHistoryLimit, showError]);

  const loadSecurityChanges = useCallback(async () => {
    setLoadingSecurityChanges(true);
    try {
      const data = await sessionService.getSecurityChanges(securityChangesLimit, 0);
      setSecurityChanges(data);
      setHasMoreSecurityChanges(data.length === securityChangesLimit);
    } catch (error) {
      console.error('Error loading security changes:', error);
      showError('Error', 'No se pudo cargar el historial de cambios de seguridad');
    } finally {
      setLoadingSecurityChanges(false);
    }
  }, [securityChangesLimit, showError]);

  const loadMoreSecurityChanges = useCallback(async () => {
    const newLimit = securityChangesLimit + 10;
    setSecurityChangesLimit(newLimit);
    setLoadingSecurityChanges(true);
    try {
      const data = await sessionService.getSecurityChanges(newLimit, 0);
      setSecurityChanges(data);
      setHasMoreSecurityChanges(data.length === newLimit);
    } catch (error) {
      console.error('Error loading more security changes:', error);
      showError('Error', 'No se pudieron cargar más registros');
    } finally {
      setLoadingSecurityChanges(false);
    }
  }, [securityChangesLimit, showError]);

  const loadSecurityStats = useCallback(async () => {
    try {
      const data = await sessionService.getSecurityStats();
      setSecurityStats(data);
      if (data?.has_passkey) {
        setIsPasskeyEnabled(true);
      }
    } catch (error) {
      console.error('Error loading security stats:', error);
    }
  }, []);

  const load2FAStatus = useCallback(async () => {
    try {
      setIsLoading2FA(true);
      const status = await twoFactorService.getStatus();
      setIs2FAEnabled(status.enabled);
    } catch (error) {
      console.error('Error loading 2FA status:', error);
      setIs2FAEnabled(false);
    } finally {
      setIsLoading2FA(false);
    }
  }, []);

  const loadPasskeyStatus = useCallback(async () => {
    try {
      setIsLoadingPasskey(true);
      const status = await webauthnService.getPasskeyStatus();
      setIsPasskeyEnabled((prev) => Boolean(status.enabled || prev));
    } catch (error) {
      console.error('Error loading Passkey status:', error);
    } finally {
      setIsLoadingPasskey(false);
    }
  }, []);

  const refresh2FAStatus = useCallback(async () => {
    await load2FAStatus();
  }, [load2FAStatus]);

  const refreshPasskeyStatus = useCallback(async () => {
    await loadPasskeyStatus();
  }, [loadPasskeyStatus]);

  const handleRevokeSession = useCallback(
    async (sessionId: string) => {
      const targetSession = sessions.find((s) => s.id === sessionId);
      const isCurrent = Boolean(targetSession?.is_current);

      const confirmMessage = isCurrent
        ? '¿Cerrar tu sesión actual? Serás redirigido al inicio de sesión.'
        : '¿Cerrar sesión en este dispositivo?';

      if (!window.confirm(confirmMessage)) return;

      setRevokingSession(sessionId);
      try {
        await sessionService.revokeSession(sessionId);
        notifySessionRevoked(targetSession?.device_name, isCurrent);

        if (isCurrent) {
          showInfo('Sesión cerrada', 'Has cerrado tu sesión actual.');
          await logout();
          navigate('/login', { replace: true });
          return;
        }

        await Promise.all([loadSessions(), loadSecurityStats()]);
        showSuccess(
          'Sesión cerrada',
          `Se ha cerrado la sesión en ${targetSession?.device_name || 'el dispositivo'}`
        );
      } catch (error) {
        console.error('Error revoking session:', error);
        setErrorSessions('Error al cerrar la sesión del dispositivo');
        showError('Error', 'No se pudo cerrar la sesión del dispositivo');
        setTimeout(() => setErrorSessions(null), 3000);
      } finally {
        setRevokingSession(null);
      }
    },
    [
      sessions,
      loadSessions,
      loadSecurityStats,
      notifySessionRevoked,
      showSuccess,
      showError,
      showInfo,
      logout,
      navigate,
    ]
  );

  const handleRevokeAllSessions = useCallback(() => {
    setShowRevokeAllConfirm(true);
  }, []);

  const executeRevokeAllSessions = useCallback(async () => {
    setShowRevokeAllConfirm(false);
    setRevokingAll(true);

    try {
      const serviceWithBulk = sessionService as SessionServiceWithBulkOptions;
      const result =
        typeof serviceWithBulk.revokeAllSessionsIncludingCurrent === 'function'
          ? await serviceWithBulk.revokeAllSessionsIncludingCurrent(true, true)
          : await sessionService.revokeAllSessions();

      const revokedCount = result?.revoked_count ?? sessions.length;

      showWarning(
        'Sesiones cerradas',
        `Se cerraron ${revokedCount} ${
          revokedCount === 1 ? 'sesión activa' : 'sesiones activas'
        } y se limpió el historial. Serás redirigido al login.`
      );

      setTimeout(async () => {
        await logout();
        navigate('/login', { replace: true });
      }, 1200);
    } catch (error) {
      console.error('Error revoking all sessions:', error);
      setErrorSessions('Error al cerrar todas las sesiones');
      showError('Error', 'No se pudieron cerrar todas las sesiones');
      setTimeout(() => setErrorSessions(null), 3000);
    } finally {
      setRevokingAll(false);
    }
  }, [sessions.length, showWarning, showError, logout, navigate]);

  // Zona de peligro: cierra sesión en TODOS los dispositivos y limpia historial
  const handleDangerLogoutAllDevices = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await logoutAllDevices();
      setShowLogoutModal(false);
      showInfo(
        'Sesiones cerradas',
        'Se cerró tu sesión en todos los dispositivos y se limpió el historial.'
      );
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }, [logoutAllDevices, navigate, showInfo]);

  const openDeleteAccountModal = useCallback(() => {
    setDeleteConfirmText('');
    setDeletePassword('');
    setDeleteError(null);
    setShowDeleteAccountModal(true);
  }, []);

  const handleDeleteAccount = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR') {
        setDeleteError('Escribe ELIMINAR para confirmar.');
        return;
      }

      setIsDeletingAccount(true);
      setDeleteError(null);

      try {
        await authApi.deleteAccount(deletePassword || undefined);
        await logoutAllDevices();
        setShowDeleteAccountModal(false);
        showSuccess('Cuenta eliminada', 'Tu cuenta y datos se eliminaron correctamente.');
        navigate('/login', { replace: true });
      } catch (error: unknown) {
        const err = error as { response?: { status?: number; data?: { detail?: string } } };
        const status = err?.response?.status;
        if (status === 404 || status === 405) {
          setDeleteError(
            'El endpoint DELETE /api/v1/auth/account aún no está habilitado en el backend.'
          );
        } else {
          setDeleteError(
            err?.response?.data?.detail ||
              'No se pudo eliminar la cuenta. Verifica tu contraseña e inténtalo de nuevo.'
          );
        }
      } finally {
        setIsDeletingAccount(false);
      }
    },
    [deleteConfirmText, deletePassword, logoutAllDevices, showSuccess, navigate]
  );

  const handleNavigateTo2FA = useCallback(() => {
    navigate('/two-factor');
  }, [navigate]);

  const handle2FAStatusChange = useCallback(
    (enabled: boolean) => {
      setIs2FAEnabled(enabled);
      loadSecurityStats();
    },
    [loadSecurityStats]
  );

  const handlePasskeyStatusChange = useCallback((enabled: boolean) => {
    setIsPasskeyEnabled(enabled);
  }, []);

  const handleActiveSessionRevokeSuccess = useCallback(() => {
    loadSessions();
    loadSecurityStats();
    closeActiveSessionWarning();
    showSuccess('Sesiones cerradas', 'Se cerraron las sesiones en otros dispositivos');
  }, [loadSessions, loadSecurityStats, closeActiveSessionWarning, showSuccess]);

  useEffect(() => {
    const loadInitialData = async () => {
      await Promise.all([
        load2FAStatus(),
        loadPasskeyStatus(),
        loadSessions(),
        loadLoginHistory(),
        loadSecurityChanges(),
        loadSecurityStats(),
      ]);
    };

    loadInitialData();
  }, [
    load2FAStatus,
    loadPasskeyStatus,
    loadSessions,
    loadLoginHistory,
    loadSecurityChanges,
    loadSecurityStats,
  ]);

  useEffect(() => {
    const handle2FAChange = () => {
      refresh2FAStatus();
    };

    window.addEventListener('2fa-status-changed', handle2FAChange);
    return () => {
      window.removeEventListener('2fa-status-changed', handle2FAChange);
    };
  }, [refresh2FAStatus]);

  useEffect(() => {
    const handlePasskeyChange = () => {
      refreshPasskeyStatus();
    };

    window.addEventListener('passkey-status-changed', handlePasskeyChange);
    return () => {
      window.removeEventListener('passkey-status-changed', handlePasskeyChange);
    };
  }, [refreshPasskeyStatus]);

  const tabs: TabItem[] = [
    { id: 'general', label: 'General', icon: <Shield className="w-4 h-4" /> },
    { id: 'auth', label: 'Autenticación', icon: <Lock className="w-4 h-4" /> },
    { id: 'sessions', label: 'Sesiones', icon: <Globe className="w-4 h-4" /> },
    { id: 'login-history', label: 'Inicios de sesión', icon: <History className="w-4 h-4" /> },
    { id: 'security-changes', label: 'Cambios de seguridad', icon: <AlertTriangle className="w-4 h-4" /> },
    { id: 'danger', label: 'Peligro', icon: <AlertTriangle className="w-4 h-4" /> },
  ];

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'general':
        return (
          <GeneralTab
            securityScore={securityScore}
            securityStats={securityStats}
            is2FAEnabled={is2FAEnabled}
            lastLogin={getLastLogin()}
            isPasskeyEnabled={effectivePasskeyEnabled}
          />
        );
      case 'auth':
        return (
          <AuthTab
            is2FAEnabled={is2FAEnabled}
            isPasskeyEnabled={effectivePasskeyEnabled}
            onTogglePasskey={setIsPasskeyEnabled}
            onNavigateTo2FA={handleNavigateTo2FA}
            on2FAStatusChange={handle2FAStatusChange}
            onPasskeyStatusChange={handlePasskeyStatusChange}
            isDevelopment={isDevelopment}
          />
        );
      case 'sessions':
        return (
          <SessionsTab
            sessions={sessions}
            loadingSessions={loadingSessions}
            revokingSession={revokingSession}
            revokingAll={revokingAll}
            errorSessions={errorSessions}
            onRevokeSession={handleRevokeSession}
            onRevokeAllSessions={handleRevokeAllSessions}
            onReload={loadSessions}
          />
        );
      case 'login-history':
        return (
          <LoginHistoryTab
            loginHistory={loginHistory}
            loadingLoginHistory={loadingLoginHistory}
            onLoadMore={loadMoreLoginHistory}
            hasMore={hasMoreLoginHistory}
          />
        );
      case 'security-changes':
        return (
          <SecurityChangesTab
            securityChanges={securityChanges}
            loadingSecurityChanges={loadingSecurityChanges}
            onLoadMore={loadMoreSecurityChanges}
            hasMore={hasMoreSecurityChanges}
          />
        );
      case 'danger':
        return (
          <DangerTab
            onLogout={() => setShowLogoutModal(true)}
            onDeleteAccount={openDeleteAccountModal}
            isLoggingOut={isLoggingOut || isDeletingAccount}
          />
        );
      default:
        return null;
    }
  };

  const hasCurrentSession = sessions.some((s) => s.is_current);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen"
      style={{ backgroundColor: colors.background }}
    >
      <div className="w-full">
        <div
          className="px-4 py-4 border-b sticky top-0 z-10"
          style={{ backgroundColor: colors.background, borderColor: colors.border }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2 rounded-lg transition-colors hover:bg-white/10"
              style={{ color: colors.textSecondary }}
              aria-label="Volver"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold" style={{ color: colors.text }}>
                Seguridad
              </h1>
              <p className="text-xs" style={{ color: colors.textSecondary }}>
                Protege tu cuenta y tus datos
              </p>
            </div>
          </div>
        </div>

        <div
          className="sticky top-[73px] z-10 flex justify-center"
          style={{ backgroundColor: colors.background }}
        >
          <div className="w-full max-w-2xl">
            <TabNavigation tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
          </div>
        </div>

        <div className="flex justify-center">
          <div className="w-full max-w-4xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {renderActiveTab()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <ActiveSessionWarning
        initialOpen={showActiveSessionWarning}
        onClose={closeActiveSessionWarning}
        onRevokeSuccess={handleActiveSessionRevokeSuccess}
      />

      <AnimatePresence>
        {showRevokeAllConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowRevokeAllConfirm(false)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${colors.surface}cc, ${colors.surface}99)`,
                border: `1px solid ${colors.warning}30`,
                backdropFilter: 'blur(20px)',
              }}
            >
              <div className="p-6 text-center">
                <div
                  className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${colors.warning}20` }}
                >
                  <AlertTriangle className="w-8 h-8" style={{ color: colors.warning }} />
                </div>
                <h2 className="text-xl font-bold mb-2" style={{ color: colors.text }}>
                  Cerrar todas las sesiones
                </h2>
                <p className="text-sm mb-4" style={{ color: colors.textSecondary }}>
                  Esta acción cerrará tu sesión en <strong>{sessions.length}</strong>{' '}
                  dispositivo{sessions.length !== 1 ? 's' : ''} y limpiará el historial.
                  {hasCurrentSession && ' También se cerrará tu sesión actual.'}
                </p>
                <p className="text-xs mb-6" style={{ color: colors.warning }}>
                  <AlertTriangle className="w-3 h-3 inline mr-1" />
                  Serás redirigido al inicio de sesión.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowRevokeAllConfirm(false)}
                    className="flex-1 px-4 py-2 rounded-lg transition-colors"
                    style={{ border: `1px solid ${colors.border}`, color: colors.textSecondary }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={executeRevokeAllSessions}
                    disabled={revokingAll}
                    className="flex-1 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                    style={{ backgroundColor: `${colors.warning}20`, color: colors.warning }}
                  >
                    {revokingAll ? 'Cerrando...' : 'Cerrar todas'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLogoutModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => !isLoggingOut && setShowLogoutModal(false)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${colors.surface}cc, ${colors.surface}99)`,
                border: `1px solid ${colors.error}30`,
                backdropFilter: 'blur(20px)',
              }}
            >
              <div className="p-6 text-center">
                <div
                  className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${colors.error}20` }}
                >
                  <LogOut className="w-8 h-8" style={{ color: colors.error }} />
                </div>
                <h2 className="text-xl font-bold mb-2" style={{ color: colors.text }}>
                  Cerrar sesión en todos los dispositivos
                </h2>
                <p className="text-sm mb-6" style={{ color: colors.textSecondary }}>
                  Se revocará tu sesión actual y la de todos los demás dispositivos, y se limpiará el historial.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowLogoutModal(false)}
                    disabled={isLoggingOut}
                    className="flex-1 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                    style={{ border: `1px solid ${colors.border}`, color: colors.textSecondary }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleDangerLogoutAllDevices}
                    disabled={isLoggingOut}
                    className="flex-1 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                    style={{ backgroundColor: `${colors.error}20`, color: colors.error }}
                  >
                    {isLoggingOut ? 'Cerrando...' : 'Cerrar en todos'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteAccountModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => !isDeletingAccount && setShowDeleteAccountModal(false)}
            />
            <motion.form
              onSubmit={handleDeleteAccount}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${colors.surface}cc, ${colors.surface}99)`,
                border: `1px solid ${colors.error}30`,
                backdropFilter: 'blur(20px)',
              }}
            >
              <div className="p-6 text-center space-y-4">
                <div
                  className="w-16 h-16 mx-auto rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${colors.error}20` }}
                >
                  <Trash2 className="w-8 h-8" style={{ color: colors.error }} />
                </div>
                <div>
                  <h2 className="text-xl font-bold mb-1" style={{ color: colors.text }}>
                    Eliminar cuenta
                  </h2>
                  <p className="text-sm" style={{ color: colors.textSecondary }}>
                    Esta acción es irreversible. Escribe <strong>ELIMINAR</strong> para confirmar.
                  </p>
                </div>

                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Escribe ELIMINAR"
                  className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: colors.background,
                    border: `1px solid ${colors.border}`,
                    color: colors.text,
                  }}
                />

                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Contraseña actual (si aplica)"
                  className="w-full rounded-lg px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: colors.background,
                    border: `1px solid ${colors.border}`,
                    color: colors.text,
                  }}
                />

                {deleteError && (
                  <p
                    className="text-xs rounded-lg p-2.5 text-left"
                    style={{
                      color: colors.error,
                      backgroundColor: `${colors.error}18`,
                      border: `1px solid ${colors.error}40`,
                    }}
                  >
                    {deleteError}
                  </p>
                )}

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowDeleteAccountModal(false)}
                    disabled={isDeletingAccount}
                    className="flex-1 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                    style={{ border: `1px solid ${colors.border}`, color: colors.textSecondary }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={
                      isDeletingAccount ||
                      deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR'
                    }
                    className="flex-1 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                    style={{ backgroundColor: `${colors.error}20`, color: colors.error }}
                  >
                    {isDeletingAccount ? 'Eliminando...' : 'Eliminar cuenta'}
                  </button>
                </div>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
export default SecurityPage;