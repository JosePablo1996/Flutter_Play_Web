// src/components/Security/ActiveSessionWarning.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import sessionService, {
  getDeviceBrandEmoji,
  type ActiveSession,
} from '../../services/sessionService';
import { NeonButton } from '../UI/NeonButton';
import {
  AlertCircle,
  LogOut,
  RefreshCw,
  Smartphone,
  Laptop,
  Tablet,
  X,
  Shield,
  CheckCircle,
  Clock,
  MapPin,
} from 'lucide-react';

// ============================================
// PROPS
// ============================================

interface ActiveSessionWarningProps {
  /** Si el modal debe mostrarse inicialmente */
  initialOpen?: boolean;
  /** Callback cuando el usuario cierra el modal sin acción */
  onClose?: () => void;
  /** Callback cuando el usuario revoca sesiones exitosamente */
  onRevokeSuccess?: () => void;
  /** Callback cuando el usuario cierra sesión */
  onLogout?: () => void;
}

// ============================================
// COMPONENTE
// ============================================

export const ActiveSessionWarning: React.FC<ActiveSessionWarningProps> = ({
  initialOpen = false,
  onClose,
  onRevokeSuccess,
  onLogout,
}) => {
  const { colors } = useTheme();
  const { logout, isAuthenticated } = useAuth();
  // ✅ CORREGIDO: Solo usar los métodos que se usan realmente
  const { showSuccess, showError } = useNotification();

  // Estados
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Refs para evitar problemas de montaje
  const isMountedRef = useRef<boolean>(true);
  const hasLoadedRef = useRef<boolean>(false);

  // ============================================
  // FUNCIONES AUXILIARES
  // ============================================

  /**
   * Obtiene el icono de dispositivo según el tipo.
   */
  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType?.toLowerCase()) {
      case 'mobile':
        return <Smartphone className="w-5 h-5" />;
      case 'tablet':
        return <Tablet className="w-5 h-5" />;
      case 'desktop':
        return <Laptop className="w-5 h-5" />;
      default:
        return <Laptop className="w-5 h-5" />;
    }
  };

  /**
   * Formatea una fecha a formato legible.
   */
  const formatDate = (dateStr: string): string => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'Hace unos segundos';
      if (diffMins < 60) return `Hace ${diffMins} min`;
      if (diffHours < 24) return `Hace ${diffHours}h`;
      if (diffDays < 7) return `Hace ${diffDays}d`;

      return date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'Desconocido';
    }
  };

  /**
   * Obtiene el nombre legible del dispositivo.
   */
  const getDeviceName = (session: ActiveSession): string => {
    if (session.device_name) return session.device_name;
    return `${session.device_type || 'Dispositivo'} - ${session.os || 'Unknown'}`;
  };

  /**
   * Cuenta cuántas sesiones activas hay (excluyendo la actual).
   */
  const otherSessionsCount = sessions.filter((s) => !s.is_current).length;

  // ============================================
  // CARGAR SESIONES ACTIVAS
  // ============================================

  const loadActiveSessions = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      setIsLoading(true);
      const activeSessions = await sessionService.getActiveSessions();
      
      // ✅ Solo actualizar si el componente sigue montado
      if (isMountedRef.current) {
        setSessions(activeSessions);
        console.log(`✅ [ActiveSessionWarning] ${activeSessions.length} sesiones activas`);
      }
    } catch (error) {
      console.error('❌ [ActiveSessionWarning] Error cargando sesiones:', error);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [isAuthenticated]);

  // ============================================
  // EFECTO: Cargar sesiones al abrir
  // ============================================

  useEffect(() => {
    // ✅ Solo cargar si está abierto Y no se ha cargado antes
    if (isOpen && isAuthenticated && !hasLoadedRef.current) {
      hasLoadedRef.current = true;
      loadActiveSessions();
    }

    // ✅ Resetear el flag cuando se cierra
    if (!isOpen) {
      hasLoadedRef.current = false;
    }
  }, [isOpen, isAuthenticated, loadActiveSessions]);

  // ============================================
  // EFECTO: Sincronizar con prop initialOpen
  // ============================================

  useEffect(() => {
    // ✅ Solo actualizar si el valor cambió realmente
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsOpen((prev) => {
      if (prev === initialOpen) return prev;
      return initialOpen;
    });
  }, [initialOpen]);

  // ============================================
  // EFECTO: Cleanup al desmontar
  // ============================================

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ============================================
  // HANDLERS
  // ============================================

  /**
   * Cierra el modal sin acción.
   */
  const handleClose = useCallback(() => {
    setIsOpen(false);
    if (onClose) onClose();
  }, [onClose]);

  /**
   * Revoca todas las sesiones excepto la actual.
   */
  const handleRevokeOtherSessions = useCallback(async () => {
    if (isRevoking) return;

    // Confirmar acción
    const confirmed = window.confirm(
      `¿Cerrar sesión en los otros ${otherSessionsCount} dispositivos? Solo permanecerá activo este dispositivo.`
    );

    if (!confirmed) return;

    try {
      setIsRevoking(true);
      console.log('🔴 [ActiveSessionWarning] Revocando otras sesiones...');

      const result = await sessionService.revokeAllSessions();

      console.log(`✅ [ActiveSessionWarning] ${result.revoked_count} sesiones revocadas`);

      showSuccess(
        'Sesiones cerradas',
        `Se cerraron ${result.revoked_count} sesiones en otros dispositivos`
      );

      // Recargar sesiones
      await loadActiveSessions();

      // Si solo queda esta sesión, cerrar el modal
      const remainingSessions = await sessionService.getActiveSessions();
      if (remainingSessions.length <= 1) {
        setTimeout(() => {
          setIsOpen(false);
        }, 1500);
      }

      if (onRevokeSuccess) onRevokeSuccess();
    } catch (error) {
      console.error('❌ [ActiveSessionWarning] Error revocando sesiones:', error);
      showError(
        'Error',
        error instanceof Error ? error.message : 'No se pudieron revocar las sesiones'
      );
    } finally {
      setIsRevoking(false);
    }
  }, [isRevoking, otherSessionsCount, loadActiveSessions, showSuccess, showError, onRevokeSuccess]);

  /**
   * Revoca una sesión específica por ID.
   */
  const handleRevokeSession = useCallback(
    async (sessionId: string, deviceName: string) => {
      const confirmed = window.confirm(
        `¿Cerrar sesión en "${deviceName}"?`
      );

      if (!confirmed) return;

      try {
        await sessionService.revokeSession(sessionId);

        showSuccess(
          'Sesión cerrada',
          `Se cerró la sesión en "${deviceName}"`
        );

        // Recargar sesiones
        await loadActiveSessions();

        // Si solo queda esta sesión, cerrar el modal
        const remainingSessions = await sessionService.getActiveSessions();
        if (remainingSessions.length <= 1) {
          setTimeout(() => {
            setIsOpen(false);
          }, 1500);
        }

        if (onRevokeSuccess) onRevokeSuccess();
      } catch (error) {
        console.error('❌ [ActiveSessionWarning] Error revocando sesión:', error);
        showError(
          'Error',
          error instanceof Error ? error.message : 'No se pudo revocar la sesión'
        );
      }
    },
    [loadActiveSessions, showSuccess, showError, onRevokeSuccess]
  );

  /**
   * Cierra sesión en el dispositivo actual.
   */
  const handleLogout = useCallback(async () => {
    const confirmed = window.confirm(
      '¿Cerrar sesión en este dispositivo?'
    );

    if (!confirmed) return;

    try {
      setIsLoggingOut(true);
      console.log('🚪 [ActiveSessionWarning] Cerrando sesión...');

      if (onLogout) {
        onLogout();
      } else {
        await logout();
      }
    } catch (error) {
      console.error('❌ [ActiveSessionWarning] Error cerrando sesión:', error);
      showError('Error', 'No se pudo cerrar la sesión');
    } finally {
      setIsLoggingOut(false);
    }
  }, [logout, onLogout, showError]);

  /**
   * Refresca la lista de sesiones.
   */
  const handleRefresh = useCallback(async () => {
    await loadActiveSessions();
    showSuccess('Actualizado', 'Lista de sesiones actualizada');
  }, [loadActiveSessions, showSuccess]);

  // ============================================
  // NO RENDERIZAR SI ESTÁ CERRADO
  // ============================================

  if (!isOpen) return null;

  // ============================================
  // RENDER
  // ============================================

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={handleClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="relative w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${colors.surface}ee, ${colors.surface}cc)`,
            border: `1px solid ${colors.warning}40`,
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* Barra superior decorativa */}
          <div
            className="h-1"
            style={{
              background: `linear-gradient(90deg, ${colors.warning}, ${colors.error})`,
            }}
          />

          {/* Header */}
          <div className="p-5 pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1">
                <div
                  className="p-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: `${colors.warning}20` }}
                >
                  <Shield className="w-6 h-6" style={{ color: colors.warning }} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3
                    className="text-lg font-bold"
                    style={{ color: colors.text }}
                  >
                    Sesión activa en otro dispositivo
                  </h3>
                  <p
                    className="text-sm mt-0.5"
                    style={{ color: colors.textSecondary }}
                  >
                    Tu cuenta está iniciada en {sessions.length}{' '}
                    {sessions.length === 1 ? 'dispositivo' : 'dispositivos'}
                  </p>
                </div>
              </div>

              {/* Botón cerrar */}
              <button
                onClick={handleClose}
                className="p-1.5 rounded-lg transition-colors hover:bg-white/10 flex-shrink-0"
                style={{ color: colors.textSecondary }}
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Lista de sesiones */}
          <div className="px-5 pb-3">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw
                  className="w-6 h-6 animate-spin"
                  style={{ color: colors.primary }}
                />
                <span
                  className="ml-2 text-sm"
                  style={{ color: colors.textSecondary }}
                >
                  Cargando sesiones...
                </span>
              </div>
            ) : sessions.length === 0 ? (
              <div
                className="text-center py-6"
                style={{ color: colors.textSecondary }}
              >
                <p className="text-sm">No hay sesiones activas</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {sessions.map((session) => {
                  const deviceName = getDeviceName(session);
                  const brandEmoji = getDeviceBrandEmoji(session.device_type);

                  return (
                    <motion.div
                      key={session.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-3 rounded-xl flex items-center gap-3 ${
                        session.is_current ? 'border-2' : 'border'
                      }`}
                      style={{
                        backgroundColor: session.is_current
                          ? `${colors.primary}10`
                          : `${colors.background}cc`,
                        borderColor: session.is_current
                          ? colors.primary
                          : colors.border,
                      }}
                    >
                      {/* Icono del dispositivo */}
                      <div
                        className="p-2 rounded-lg flex-shrink-0"
                        style={{
                          backgroundColor: `${colors.primary}15`,
                          color: colors.primary,
                        }}
                      >
                        {getDeviceIcon(session.device_type)}
                      </div>

                      {/* Info del dispositivo */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-base">{brandEmoji}</span>
                          <p
                            className="text-sm font-medium truncate"
                            style={{ color: colors.text }}
                          >
                            {deviceName}
                          </p>
                          {session.is_current && (
                            <span
                              className="text-[10px] px-1.5 py-0.5 rounded-full font-medium flex-shrink-0"
                              style={{
                                backgroundColor: `${colors.success}20`,
                                color: colors.success,
                              }}
                            >
                              ACTUAL
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 text-xs flex-wrap">
                          <span
                            className="flex items-center gap-1"
                            style={{ color: colors.textSecondary }}
                          >
                            <Clock className="w-3 h-3" />
                            {formatDate(session.last_activity)}
                          </span>
                          {session.ip_address && session.ip_address !== 'Unknown' && (
                            <span
                              className="flex items-center gap-1 truncate"
                              style={{ color: colors.textSecondary }}
                            >
                              <MapPin className="w-3 h-3" />
                              {session.ip_address}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Botón revocar (solo para sesiones que NO son actuales) */}
                      {!session.is_current && (
                        <button
                          onClick={() =>
                            handleRevokeSession(session.id, deviceName)
                          }
                          className="p-2 rounded-lg transition-colors hover:bg-red-500/10 flex-shrink-0"
                          style={{ color: colors.error }}
                          title="Cerrar sesión en este dispositivo"
                        >
                          <LogOut className="w-4 h-4" />
                        </button>
                      )}

                      {/* Icono check para sesión actual */}
                      {session.is_current && (
                        <div
                          className="p-2 rounded-lg flex-shrink-0"
                          style={{ color: colors.success }}
                        >
                          <CheckCircle className="w-5 h-5" />
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Advertencia */}
          {otherSessionsCount > 0 && (
            <div
              className="mx-5 mb-4 p-3 rounded-xl flex items-start gap-2"
              style={{
                backgroundColor: `${colors.warning}10`,
                border: `1px solid ${colors.warning}30`,
              }}
            >
              <AlertCircle
                className="w-4 h-4 flex-shrink-0 mt-0.5"
                style={{ color: colors.warning }}
              />
              <p className="text-xs" style={{ color: colors.textSecondary }}>
                Si no reconoces alguno de estos dispositivos, ciérralo
                inmediatamente y cambia tu contraseña.
              </p>
            </div>
          )}

          {/* Acciones */}
          <div className="p-5 pt-2 space-y-2">
            {/* Botón revocar todas las demás */}
            {otherSessionsCount > 0 && (
              <NeonButton
                variant="primary"
                onClick={handleRevokeOtherSessions}
                loading={isRevoking}
                disabled={isRevoking || isLoading}
                fullWidth
              >
                <LogOut className="w-4 h-4 mr-2" />
                {isRevoking
                  ? 'Cerrando sesiones...'
                  : `Cerrar sesión en otros ${otherSessionsCount} ${
                      otherSessionsCount === 1 ? 'dispositivo' : 'dispositivos'
                    }`}
              </NeonButton>
            )}

            {/* Botones secundarios */}
            <div className="grid grid-cols-2 gap-2">
              <NeonButton
                variant="secondary"
                onClick={handleRefresh}
                disabled={isLoading || isRevoking}
                fullWidth
              >
                <RefreshCw
                  className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`}
                />
                Actualizar
              </NeonButton>

              <NeonButton
                variant="secondary"
                onClick={handleLogout}
                loading={isLoggingOut}
                disabled={isLoggingOut}
                fullWidth
              >
                <LogOut className="w-4 h-4 mr-2" />
                Cerrar sesión
              </NeonButton>
            </div>

            {/* Nota inferior */}
            <p
              className="text-[11px] text-center pt-1"
              style={{ color: colors.textSecondary }}
            >
              Solo puedes tener una sesión activa a la vez
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ActiveSessionWarning;