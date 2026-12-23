import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import {
  Landmark,
  ShieldCheck,
  TrendingUp,
  Fingerprint,
  Lock,
} from 'lucide-react';

interface SplashPageProps {
  onFinish?: () => void;
  durationMs?: number;
}

const APP_VERSION = 'v2.6.0';

const LOADING_MESSAGES = [
  'Iniciando sesión segura...',
  'Verificando credenciales...',
  'Preparando tu panel financiero...',
  'Listo',
];

export default function SplashPage({
  onFinish,
  durationMs = 2600,
}: SplashPageProps) {
  const navigate = useNavigate();
  const { colors } = useTheme();
  const { user } = useAuth();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let frameId: number;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);

      if (pct < 100) {
        frameId = window.requestAnimationFrame(tick);
      } else if (onFinish) {
        onFinish();
      } else {
        navigate(user ? '/dashboard' : '/login', { replace: true });
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [durationMs, navigate, onFinish, user]);

  const statusMessage =
    progress < 35
      ? LOADING_MESSAGES[0]
      : progress < 70
      ? LOADING_MESSAGES[1]
      : progress < 95
      ? LOADING_MESSAGES[2]
      : LOADING_MESSAGES[3];

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-center px-6"
      style={{
        background: `radial-gradient(circle at 50% 42%, ${colors.primary}1f 0%, ${colors.background} 52%, #05090d 100%)`,
      }}
    >
      {/* Orbes ambientales Liquid Glass */}
      <div
        className="absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ backgroundColor: colors.primary }}
      />
      <div
        className="absolute -bottom-28 -right-24 w-96 h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
        style={{ backgroundColor: colors.secondary }}
      />

      {/* Versión superior derecha */}
      <div className="absolute top-5 right-6 z-10">
        <span
          className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md border"
          style={{
            backgroundColor: `${colors.surface}99`,
            borderColor: `${colors.primary}38`,
            color: colors.primary,
          }}
        >
          {APP_VERSION}
        </span>
      </div>

      {/* Contenido principal centrado */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 flex flex-col items-center text-center max-w-md w-full"
      >
        {/* Logo central */}
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 20 }}
          className="relative mb-6"
        >
          <div
            className="absolute -inset-3 rounded-[2rem] blur-2xl opacity-45"
            style={{
              background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
            }}
          />
          <div
            className="relative w-24 h-24 rounded-3xl flex items-center justify-center shadow-2xl border border-white/25"
            style={{
              background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 100%)`,
            }}
          >
            <Landmark className="w-12 h-12 text-white drop-shadow-md" />
          </div>
        </motion.div>

        {/* Título */}
        <h1
          className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4 bg-clip-text text-transparent"
          style={{
            backgroundImage: `linear-gradient(135deg, ${colors.primary}, #FFFFFF 55%, ${colors.secondary})`,
          }}
        >
          Flutter Play
        </h1>

        {/* Único badge conservado: Seguro y Confiable */}
        <div
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border backdrop-blur-md mb-6"
          style={{
            backgroundColor: `${colors.primary}14`,
            borderColor: `${colors.primary}40`,
          }}
        >
          <Lock className="w-3.5 h-3.5" style={{ color: colors.warning }} />
          <span
            className="text-xs font-semibold"
            style={{ color: colors.text }}
          >
            Seguro y Confiable
          </span>
        </div>

        {/* Características en línea */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 mb-8">
          <div className="flex items-center gap-1.5">
            <ShieldCheck
              className="w-4 h-4 shrink-0"
              style={{ color: '#10B981' }}
            />
            <span
              className="text-xs font-medium"
              style={{ color: colors.textSecondary }}
            >
              Seguridad avanzada
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <TrendingUp
              className="w-4 h-4 shrink-0"
              style={{ color: '#3B82F6' }}
            />
            <span
              className="text-xs font-medium"
              style={{ color: colors.textSecondary }}
            >
              Control financiero
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Fingerprint
              className="w-4 h-4 shrink-0"
              style={{ color: '#8B5CF6' }}
            />
            <span
              className="text-xs font-medium"
              style={{ color: colors.textSecondary }}
            >
              Acceso biométrico
            </span>
          </div>
        </div>

        {/* Barra de progreso */}
        <div className="w-full max-w-xs mb-3">
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span
              className="inline-flex items-center gap-1.5"
              style={{ color: colors.textSecondary }}
            >
              <Lock className="w-3 h-3" style={{ color: colors.warning }} />
              {statusMessage}
            </span>
            <span
              className="font-bold tabular-nums"
              style={{ color: colors.primary }}
            >
              {progress}%
            </span>
          </div>

          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: `${colors.text}14` }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-75 ease-linear"
              style={{
                width: `${progress}%`,
                background: `linear-gradient(90deg, ${colors.primary}, ${colors.secondary})`,
                boxShadow: `0 0 12px ${colors.primary}66`,
              }}
            />
          </div>
        </div>

        {/* Firma */}
        <p
          className="text-xs mt-5"
          style={{ color: colors.textSecondary }}
        >
          Desarrollado con ❤️ por{' '}
          <span
            className="font-semibold bg-clip-text text-transparent"
            style={{
              backgroundImage: `linear-gradient(135deg, ${colors.primary}, #EC4899)`,
            }}
          >
            José Pablo Miranda Quintanilla
          </span>
        </p>
      </motion.div>
    </div>
  );
}