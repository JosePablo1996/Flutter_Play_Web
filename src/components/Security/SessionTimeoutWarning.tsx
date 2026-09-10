// src/components/Security/SessionTimeoutWarning.tsx
import React, { useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useSessionTimeout } from '../../hooks/useSessionTimeout';
import { NeonButton } from '../UI/NeonButton';
import {
  Clock,
  AlertTriangle,
  LogOut,
  RefreshCw,
  Shield,
  Timer,
} from 'lucide-react';

// ============================================
// PROPS
// ============================================

interface SessionTimeoutWarningProps {
  /** Callback cuando el usuario extiende la sesión */
  onExtend?: () => void;
  /** Callback cuando el usuario cierra sesión */
  onLogout?: () => void;
}

// ============================================
// CONSTANTES
// ============================================

const TOTAL_WARNING_SECONDS = 120; // 2 minutos
const RADIUS = 45;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// ============================================
// COMPONENTE
// ============================================

export const SessionTimeoutWarning: React.FC<SessionTimeoutWarningProps> = ({
  onExtend,
  onLogout,
}) => {
  const { colors } = useTheme();
  // ✅ CORREGIDO: Solo destructurar lo que se usa
  const {
    isWarningModalOpen,
    secondsRemaining,
    minutesRemaining,
    extendSession,
    logoutNow,
    isExtending,
  } = useSessionTimeout();

  // ============================================
  // ✅ VALORES DERIVADOS (sin useState ni useEffect)
  // ============================================

  /**
   * Formato del tiempo restante (M:SS)
   * Ejemplo: "1:45"
   */
  const timeDisplay = secondsRemaining > 0
    ? `${Math.floor(secondsRemaining / 60)}:${(secondsRemaining % 60)
        .toString()
        .padStart(2, '0')}`
    : '0:00';

  /**
   * Progreso del círculo (0-100)
   */
  const progress = Math.min(
    100,
    Math.max(0, (secondsRemaining / TOTAL_WARNING_SECONDS) * 100)
  );

  /**
   * Color del progreso según el tiempo restante
   */
  const progressColor =
    progress <= 25
      ? colors.error // < 30s
      : progress <= 50
      ? colors.warning // < 60s
      : colors.primary; // >= 60s

  // ============================================
  // HANDLERS
  // ============================================

  /**
   * Extiende la sesión y cierra el modal.
   */
  const handleExtend = useCallback(async () => {
    console.log('🔄 [SessionTimeoutWarning] Extendiendo sesión...');
    await extendSession();

    if (onExtend) onExtend();
  }, [extendSession, onExtend]);

  /**
   * Cierra sesión inmediatamente.
   */
  const handleLogout = useCallback(async () => {
    const confirmed = window.confirm(
      '¿Cerrar sesión ahora? Perderás los cambios no guardados.'
    );

    if (!confirmed) return;

    console.log('🚪 [SessionTimeoutWarning] Cerrando sesión...');

    if (onLogout) {
      onLogout();
    } else {
      await logoutNow();
    }
  }, [logoutNow, onLogout]);

  /**
   * Cierra el modal sin acción.
   * 
   * Al hacer clic fuera del modal, se extiende la sesión automáticamente
   * para evitar que el usuario pierda su trabajo accidentalmente.
   */
  const handleDismiss = useCallback(() => {
    extendSession();

    if (onExtend) onExtend();
  }, [extendSession, onExtend]);

  // ============================================
  // NO RENDERIZAR SI NO ESTÁ ABIERTO
  // ============================================

  if (!isWarningModalOpen) return null;

  // ============================================
  // RENDER
  // ============================================

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
        {/* Overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/75 backdrop-blur-md"
          onClick={handleDismiss}
        />

        {/* Modal */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.85, opacity: 0, y: 30 }}
          transition={{ type: 'spring', stiffness: 280, damping: 24 }}
          className="relative w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${colors.surface}f0, ${colors.surface}cc)`,
            border: `1px solid ${progressColor}50`,
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* Barra superior de progreso */}
          <motion.div
            className="h-1"
            initial={{ width: '100%' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: 'linear' }}
            style={{
              background: `linear-gradient(90deg, ${progressColor}, ${progressColor}80)`,
            }}
          />

          <div className="p-6">
            {/* Icono circular con countdown */}
            <div className="flex justify-center mb-5">
              <div className="relative w-32 h-32">
                {/* Círculo SVG con progreso */}
                <svg
                  className="absolute inset-0 -rotate-90"
                  width="128"
                  height="128"
                  viewBox="0 0 128 128"
                >
                  {/* Círculo de fondo */}
                  <circle
                    cx="64"
                    cy="64"
                    r={RADIUS}
                    fill="none"
                    stroke={`${colors.border}`}
                    strokeWidth="6"
                  />
                  {/* Círculo de progreso */}
                  <motion.circle
                    cx="64"
                    cy="64"
                    r={RADIUS}
                    fill="none"
                    stroke={progressColor}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    initial={{ strokeDashoffset: 0 }}
                    animate={{
                      strokeDashoffset:
                        CIRCUMFERENCE - (CIRCUMFERENCE * progress) / 100,
                    }}
                    transition={{ duration: 0.5, ease: 'linear' }}
                    style={{
                      filter: `drop-shadow(0 0 8px ${progressColor}80)`,
                    }}
                  />
                </svg>

                {/* Contenido del círculo */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  {/* Icono de advertencia */}
                  <motion.div
                    animate={{
                      scale: [1, 1.1, 1],
                      opacity: [1, 0.7, 1],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  >
                    {progress <= 25 ? (
                      <AlertTriangle
                        className="w-6 h-6 mb-1"
                        style={{ color: colors.error }}
                      />
                    ) : (
                      <Clock
                        className="w-6 h-6 mb-1"
                        style={{ color: progressColor }}
                      />
                    )}
                  </motion.div>

                  {/* Tiempo restante */}
                  <span
                    className="text-3xl font-bold font-mono tabular-nums"
                    style={{ color: colors.text }}
                  >
                    {timeDisplay}
                  </span>

                  {/* Etiqueta */}
                  <span
                    className="text-[10px] uppercase tracking-wider font-medium mt-0.5"
                    style={{ color: colors.textSecondary }}
                  >
                    restantes
                  </span>
                </div>
              </div>
            </div>

            {/* Título */}
            <div className="text-center mb-5">
              <h3
                className="text-lg font-bold mb-1"
                style={{ color: colors.text }}
              >
                ¿Sigues ahí?
              </h3>
              <p
                className="text-sm leading-relaxed"
                style={{ color: colors.textSecondary }}
              >
                Tu sesión está a punto de expirar por inactividad.
                {minutesRemaining > 0 && (
                  <>
                    {' '}
                    Te quedan{' '}
                    <strong style={{ color: progressColor }}>
                      {minutesRemaining}{' '}
                      {minutesRemaining === 1 ? 'minuto' : 'minutos'}
                    </strong>
                    .
                  </>
                )}
              </p>
            </div>

            {/* Advertencia de seguridad */}
            <div
              className="p-3 rounded-xl flex items-start gap-2 mb-5"
              style={{
                backgroundColor: `${progressColor}10`,
                border: `1px solid ${progressColor}30`,
              }}
            >
              <Shield
                className="w-4 h-4 flex-shrink-0 mt-0.5"
                style={{ color: progressColor }}
              />
              <p className="text-xs" style={{ color: colors.textSecondary }}>
                Por tu seguridad, cerraremos la sesión automáticamente si no
                hay actividad.
              </p>
            </div>

            {/* Botones de acción */}
            <div className="space-y-2">
              {/* Botón principal: Continuar sesión */}
              <NeonButton
                variant="primary"
                onClick={handleExtend}
                loading={isExtending}
                disabled={isExtending}
                fullWidth
              >
                <RefreshCw
                  className={`w-4 h-4 mr-2 ${isExtending ? 'animate-spin' : ''}`}
                />
                {isExtending ? 'Extendiendo...' : 'Continuar sesión'}
              </NeonButton>

              {/* Botón secundario: Cerrar sesión */}
              <NeonButton
                variant="secondary"
                onClick={handleLogout}
                disabled={isExtending}
                fullWidth
              >
                <LogOut className="w-4 h-4 mr-2" />
                Cerrar sesión
              </NeonButton>
            </div>

            {/* Nota inferior */}
            <div className="flex items-center justify-center gap-1.5 mt-4">
              <Timer
                className="w-3 h-3"
                style={{ color: colors.textSecondary }}
              />
              <p
                className="text-[11px] text-center"
                style={{ color: colors.textSecondary }}
              >
                Toca cualquier lugar para continuar automáticamente
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default SessionTimeoutWarning;