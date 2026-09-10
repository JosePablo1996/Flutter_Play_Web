// src/pages/Security/SessionsTab.tsx
import React, { useState, useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useSessionTimeout } from '../../hooks/useSessionTimeout';
import {
  Globe,
  LogOut,
  Loader2,
  ChevronRight,
  Shield,
  Monitor,
  Smartphone,
  Tablet,
  Clock,
  Settings,
  Activity,
  AlertTriangle,
} from 'lucide-react';
import type { Session } from '../../services/sessionService';
import DeviceInfo from '../../components/UI/DeviceInfo';
import SecurityBadge from '../../components/Security/SecurityBadge';
import { ActiveSessionWarning } from '../../components/Security/ActiveSessionWarning';

// ============================================
// TIPOS
// ============================================

interface SessionsTabProps {
  sessions: Session[];
  loadingSessions: boolean;
  revokingSession: string | null;
  revokingAll: boolean;
  errorSessions: string | null;
  onRevokeSession: (sessionId: string) => void;
  onRevokeAllSessions: () => void;
  onReload: () => void;
}

// ============================================
// COMPONENTE: SESSION ITEM
// ============================================

const SessionItem: React.FC<{
  session: Session;
  isRevoking: boolean;
  onRevoke: (sessionId: string) => void;
}> = ({ session, isRevoking, onRevoke }) => {
  const { colors } = useTheme();

  // ✅ Icono según el tipo de dispositivo
  const getDeviceIcon = () => {
    switch (session.device_type?.toLowerCase()) {
      case 'mobile':
        return <Smartphone className="w-4 h-4" />;
      case 'tablet':
        return <Tablet className="w-4 h-4" />;
      case 'desktop':
        return <Monitor className="w-4 h-4" />;
      default:
        return <Monitor className="w-4 h-4" />;
    }
  };

  return (
    <div
      className="flex items-center justify-between px-4 py-3 border-b last:border-b-0 transition-colors hover:bg-white/5"
      style={{
        borderColor: colors.border,
        backgroundColor: session.is_current ? `${colors.primary}08` : 'transparent',
      }}
    >
      <div className="flex-1 min-w-0">
        <DeviceInfo
          deviceType={session.device_type}
          deviceBrand={session.device_brand}
          deviceModel={session.device_model}
          deviceName={session.device_name}
          browser={session.browser}
          os={session.os}
          ipAddress={session.ip_address}
          lastActivity={session.last_activity}
          showBrowser={true}
          showOs={true}
          showIp={true}
          showLastActivity={true}
          size="md"
        />
      </div>

      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
        {/* ✅ Badge de estado según sesión */}
        {session.is_current ? (
          <SecurityBadge
            status="active"
            text="Actual"
            size="xs"
            icon={<Activity className="w-3 h-3" />}
          />
        ) : (
          <SecurityBadge
            status="idle"
            text="Inactiva"
            size="xs"
            icon={getDeviceIcon()}
            hideIcon={false}
          />
        )}

        {/* Botón revocar (solo para sesiones no actuales) */}
        {!session.is_current && (
          <button
            onClick={() => {
              console.log('🔴 [SessionItem] Botón revocar sesión clicado para:', session.id);
              onRevoke(session.id);
            }}
            disabled={isRevoking}
            className="p-2 rounded-lg transition-colors hover:bg-white/10 disabled:opacity-50"
            style={{ color: colors.error }}
            title="Cerrar sesión en este dispositivo"
          >
            {isRevoking ? (
              <Loader2 className="w-4 h-4 animate-spin" style={{ color: colors.error }} />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

const SessionsTab: React.FC<SessionsTabProps> = ({
  sessions,
  loadingSessions,
  revokingSession,
  revokingAll,
  errorSessions,
  onRevokeSession,
  onRevokeAllSessions,
  onReload,
}) => {
  const { colors } = useTheme();

  // ✅ Hook para obtener tiempo restante de la sesión actual
  const { secondsRemaining, minutesRemaining } = useSessionTimeout();

  // ✅ Estado para el modal de gestión
  const [showActiveSessionWarning, setShowActiveSessionWarning] = useState(false);

  // ============================================
  // ESTADÍSTICAS CALCULADAS
  // ============================================

  const stats = useMemo(() => {
    const totalSessions = sessions.length;
    const otherSessions = sessions.filter((s) => !s.is_current).length;
    const currentSession = sessions.find((s) => s.is_current);

    return {
      totalSessions,
      otherSessions,
      currentSession,
      hasOtherSessions: otherSessions > 0,
    };
  }, [sessions]);

  // ✅ Formatear tiempo restante
  const formattedTimeRemaining = useMemo(() => {
    if (secondsRemaining <= 0) return '0:00';
    const mins = Math.floor(secondsRemaining / 60);
    const secs = secondsRemaining % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, [secondsRemaining]);

  // ✅ Determinar estado general de la sesión
  const sessionState = useMemo(() => {
    if (minutesRemaining <= 2) {
      return { status: 'expiring' as const, text: 'Por expirar', color: colors.warning };
    }
    if (minutesRemaining <= 10) {
      return { status: 'warning' as const, text: 'Poco tiempo', color: colors.warning };
    }
    return { status: 'active' as const, text: 'Activa', color: colors.success };
  }, [minutesRemaining, colors.warning, colors.success]);

  return (
    <div className="p-4 space-y-4">
      {/* ============================================ */}
      {/* SECCIÓN 1: RESUMEN DE SESIÓN ACTUAL */}
      {/* ============================================ */}

      <div
        className="rounded-xl p-4"
        style={{
          background: `linear-gradient(135deg, ${colors.primary}15, ${colors.primary}05)`,
          border: `1px solid ${colors.primary}30`,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          {/* Info principal */}
          <div className="flex items-start gap-3 flex-1">
            <div
              className="p-2.5 rounded-lg flex-shrink-0"
              style={{ backgroundColor: `${colors.primary}20` }}
            >
              <Shield className="w-5 h-5" style={{ color: colors.primary }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-sm font-bold" style={{ color: colors.text }}>
                  Tu sesión actual
                </h3>
                <SecurityBadge
                  status={sessionState.status}
                  text={sessionState.text}
                  size="xs"
                  pulse={sessionState.status === 'active' || sessionState.status === 'expiring'}
                />
              </div>
              <p className="text-xs" style={{ color: colors.textSecondary }}>
                {stats.totalSessions === 1
                  ? 'Solo este dispositivo está conectado'
                  : `${stats.totalSessions} dispositivos conectados`}
              </p>
            </div>
          </div>

          {/* Tiempo restante */}
          <div className="flex-shrink-0 text-right">
            <div className="flex items-center gap-1.5 justify-end">
              <Clock className="w-3.5 h-3.5" style={{ color: sessionState.color }} />
              <span
                className="text-lg font-bold font-mono tabular-nums"
                style={{ color: sessionState.color }}
              >
                {formattedTimeRemaining}
              </span>
            </div>
            <p className="text-[10px] mt-0.5" style={{ color: colors.textSecondary }}>
              tiempo restante
            </p>
          </div>
        </div>

        {/* Barra de progreso de inactividad */}
        <div className="mt-3">
          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: `${colors.border}` }}
          >
            <div
              className="h-full rounded-full transition-all duration-1000"
              style={{
                width: `${Math.min(100, (secondsRemaining / (30 * 60)) * 100)}%`,
                background: `linear-gradient(90deg, ${sessionState.color}, ${sessionState.color}80)`,
              }}
            />
          </div>
          <p className="text-[10px] mt-1.5" style={{ color: colors.textSecondary }}>
            La sesión se cerrará automáticamente por inactividad
          </p>
        </div>
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 2: ADVERTENCIA SI HAY OTRAS SESIONES */}
      {/* ============================================ */}

      {stats.hasOtherSessions && (
        <div
          className="rounded-xl p-3 flex items-start gap-2"
          style={{
            backgroundColor: `${colors.warning}10`,
            border: `1px solid ${colors.warning}30`,
          }}
        >
          <AlertTriangle
            className="w-4 h-4 flex-shrink-0 mt-0.5"
            style={{ color: colors.warning }}
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium" style={{ color: colors.text }}>
              Hay {stats.otherSessions}{' '}
              {stats.otherSessions === 1 ? 'sesión activa' : 'sesiones activas'} en otros
              dispositivos
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: colors.textSecondary }}>
              Si no reconoces alguno, ciérralo por seguridad
            </p>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* SECCIÓN 3: LISTA DE SESIONES */}
      {/* ============================================ */}

      <div
        className="rounded-xl overflow-hidden"
        style={{
          backgroundColor: `${colors.surface}cc`,
          border: `1px solid ${colors.border}`,
        }}
      >
        {/* Header de la sección */}
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ borderColor: colors.border, backgroundColor: `${colors.background}40` }}
        >
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4" style={{ color: colors.primary }} />
            <h4 className="text-sm font-bold" style={{ color: colors.text }}>
              Dispositivos conectados
            </h4>
            <span
              className="text-[10px] px-1.5 py-0.5 rounded-full"
              style={{
                backgroundColor: `${colors.primary}20`,
                color: colors.primary,
              }}
            >
              {stats.totalSessions}
            </span>
          </div>

          {/* Botón para gestionar sesiones */}
          <button
            onClick={() => setShowActiveSessionWarning(true)}
            className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg transition-colors hover:bg-white/10"
            style={{
              color: colors.primary,
              backgroundColor: `${colors.primary}15`,
            }}
            title="Gestionar sesiones activas"
          >
            <Settings className="w-3.5 h-3.5" />
            Gestionar
          </button>
        </div>

        {/* Lista */}
        {loadingSessions ? (
          <div className="px-4 py-8 text-center">
            <Loader2
              className="w-8 h-8 animate-spin mx-auto"
              style={{ color: colors.primary }}
            />
            <p className="text-sm mt-3" style={{ color: colors.textSecondary }}>
              Cargando sesiones...
            </p>
          </div>
        ) : errorSessions ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm" style={{ color: colors.error }}>
              {errorSessions}
            </p>
            <button
              onClick={() => {
                console.log('🔴 [SessionsTab] Botón Reintentar clicado');
                onReload();
              }}
              className="text-sm mt-3 underline"
              style={{ color: colors.primary }}
            >
              Reintentar
            </button>
          </div>
        ) : sessions.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Globe
              className="w-12 h-12 mx-auto mb-3 opacity-50"
              style={{ color: colors.textSecondary }}
            />
            <p className="text-sm" style={{ color: colors.textSecondary }}>
              No hay sesiones activas
            </p>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
              Las sesiones aparecerán aquí cuando inicies sesión en otros dispositivos
            </p>
          </div>
        ) : (
          <>
            {sessions.map((session) => (
              <SessionItem
                key={session.id}
                session={session}
                isRevoking={revokingSession === session.id}
                onRevoke={onRevokeSession}
              />
            ))}
          </>
        )}

        {/* Cerrar todas las sesiones */}
        <div className="border-t" style={{ borderColor: colors.border }}>
          <button
            onClick={() => {
              console.log('🔴 [SessionsTab] ====== BOTÓN "CERRAR TODAS LAS SESIONES" CLICKEADO ======');
              console.log('🔴 revokingAll:', revokingAll);
              console.log('🔴 loadingSessions:', loadingSessions);
              console.log('🔴 sessions.length:', sessions.length);
              console.log('🔴 onRevokeAllSessions es función?', typeof onRevokeAllSessions === 'function');

              if (typeof onRevokeAllSessions === 'function') {
                console.log('🔴 Llamando a onRevokeAllSessions()...');
                onRevokeAllSessions();
              } else {
                console.error('❌ onRevokeAllSessions NO es una función!');
              }
            }}
            disabled={revokingAll || loadingSessions || sessions.length === 0}
            className="w-full flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/5 disabled:opacity-50"
          >
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${colors.error}20` }}
            >
              {revokingAll ? (
                <Loader2
                  className="w-5 h-5 animate-spin"
                  style={{ color: colors.error }}
                />
              ) : (
                <LogOut className="w-5 h-5" style={{ color: colors.error }} />
              )}
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-sm" style={{ color: colors.error }}>
                Cerrar todas las sesiones
              </p>
              <p className="text-xs" style={{ color: colors.textSecondary }}>
                Finalizar sesión en todos los dispositivos
              </p>
            </div>
            <ChevronRight
              className="w-5 h-5"
              style={{ color: colors.textSecondary }}
            />
          </button>
        </div>
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 4: INFORMACIÓN ADICIONAL */}
      {/* ============================================ */}

      <div
        className="rounded-xl p-3 flex items-start gap-2"
        style={{
          backgroundColor: `${colors.info}08`,
          border: `1px solid ${colors.info}20`,
        }}
      >
        <Shield
          className="w-4 h-4 flex-shrink-0 mt-0.5"
          style={{ color: colors.info }}
        />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium" style={{ color: colors.text }}>
            Sesión única activa
          </p>
          <p className="text-[10px] mt-0.5" style={{ color: colors.textSecondary }}>
            Solo puedes tener una sesión activa a la vez. Al iniciar sesión en un
            dispositivo nuevo, se cerrará automáticamente la sesión anterior.
          </p>
        </div>
      </div>

      {/* ============================================ */}
      {/* MODAL: ACTIVE SESSION WARNING */}
      {/* ============================================ */}

      <ActiveSessionWarning
        initialOpen={showActiveSessionWarning}
        onClose={() => setShowActiveSessionWarning(false)}
        onRevokeSuccess={() => {
          setShowActiveSessionWarning(false);
          onReload();
        }}
      />
    </div>
  );
};

export default SessionsTab;