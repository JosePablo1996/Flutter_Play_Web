// src/pages/auth/LoginPage.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { NeonButton } from '../../components/UI/NeonButton';
import { NeonInput } from '../../components/UI/NeonInput';
import TwoFactorVerifyModal from '../TwoFactorSetup/TwoFactorVerifyModal';
import { webauthnService } from '../../services/webauthnService';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  Key,
  Smartphone,
  Fingerprint,
  ArrowRight,
  Shield,
  PiggyBank,
  Landmark,
  LogIn,
  Sparkles,
  Loader2,
  X,
} from 'lucide-react';

interface ViteEnvLike {
  DEV?: boolean;
  VITE_API_URL?: string;
}

interface LoginFormData {
  email: string;
  password: string;
}

interface LoginErrors {
  email?: string;
  password?: string;
  general?: string;
}

interface LoginUserPayload {
  full_name?: string;
  avatar_url?: string | null;
  role?: string;
}

interface LoginAuthResult {
  requires2FA?: boolean;
  requires_2fa?: boolean;
  tempToken?: string;
  temp_token?: string;
  access_token?: string;
  user?: LoginUserPayload;
}

const getPasswordStrength = (
  password: string
): { score: number; text: string; color: string; barColor: string } => {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return {
      score: 20,
      text: 'Muy débil',
      color: 'text-red-400',
      barColor: 'bg-red-500',
    };
  }
  if (score === 2) {
    return {
      score: 40,
      text: 'Débil',
      color: 'text-orange-400',
      barColor: 'bg-orange-500',
    };
  }
  if (score === 3) {
    return {
      score: 60,
      text: 'Media',
      color: 'text-yellow-400',
      barColor: 'bg-yellow-500',
    };
  }
  if (score === 4) {
    return {
      score: 80,
      text: 'Fuerte',
      color: 'text-lime-400',
      barColor: 'bg-lime-500',
    };
  }
  return {
    score: 100,
    text: 'Muy fuerte',
    color: 'text-emerald-400',
    barColor: 'bg-emerald-500',
  };
};

const StrengthBar: React.FC<{ password: string }> = ({ password }) => {
  const { colors } = useTheme();
  if (!password) return null;

  const strength = getPasswordStrength(password);

  const checks = [
    { label: 'Mínimo 6', ok: password.length >= 6 },
    { label: 'Mayúsculas', ok: /[A-Z]/.test(password) },
    { label: 'Números', ok: /[0-9]/.test(password) },
    { label: 'Símbolos', ok: /[^A-Za-z0-9]/.test(password) },
  ];

  return (
    <div className="mt-3 space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-xs" style={{ color: colors.textSecondary }}>
          Fortaleza de la contraseña
        </span>
        <span className={`text-xs font-semibold ${strength.color}`}>
          {strength.text}
        </span>
      </div>
      <div
        className="w-full h-1.5 rounded-full overflow-hidden"
        style={{ backgroundColor: `${colors.border}` }}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${strength.barColor}`}
          style={{ width: `${strength.score}%` }}
        />
      </div>
      <div className="grid grid-cols-4 gap-1 pt-0.5">
        {checks.map((item) => (
          <div key={item.label} className="flex items-center gap-1 min-w-0">
            <span
              className={`text-[10px] ${
                item.ok ? 'text-emerald-400' : 'opacity-35'
              }`}
              style={{ color: item.ok ? undefined : colors.textSecondary }}
            >
              {item.ok ? '✓' : '○'}
            </span>
            <span
              className="text-[10px] truncate"
              style={{
                color: item.ok ? colors.text : colors.textSecondary,
                opacity: item.ok ? 0.9 : 0.55,
              }}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface LoginOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPasskeySuccess: () => void;
  onPasskeyError: (error: string) => void;
  onOtpNavigate: () => void;
}

const LoginOptionsModal: React.FC<LoginOptionsModalProps> = ({
  isOpen,
  onClose,
  onPasskeySuccess,
  onPasskeyError,
  onOtpNavigate,
}) => {
  const { colors } = useTheme();
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const metaEnv = (
    import.meta as ImportMeta & { env?: ViteEnvLike }
  ).env;
  const isDevelopment = Boolean(metaEnv?.DEV);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !passkeyLoading) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, passkeyLoading, onClose]);

  const handleOtpLogin = () => {
    onClose();
    onOtpNavigate();
  };

  const handlePasskeyLogin = async () => {
    setPasskeyLoading(true);
    try {
      const result = await webauthnService.authenticatePasskeyWithoutEmail();

      if (result.success && result.token) {
        localStorage.setItem('auth_token', result.token);
        localStorage.setItem('access_token', result.token);
        localStorage.setItem('token', result.token);
        onClose();
        onPasskeySuccess();
      } else {
        onPasskeyError(result.error || 'Error al autenticar con passkey');
        onClose();
      }
    } catch (error) {
      console.error('Error en autenticación passkey:', error);
      onPasskeyError('Error al autenticar con passkey');
      onClose();
    } finally {
      setPasskeyLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        onClick={() => {
          if (!passkeyLoading) onClose();
        }}
      />

      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="relative w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden backdrop-blur-xl"
        style={{
          background: `linear-gradient(180deg, ${colors.surface}f5 0%, ${colors.background}f8 100%)`,
          border: `1px solid ${colors.border}`,
        }}
      >
        <div
          className="relative px-6 py-4 border-b"
          style={{ borderColor: colors.border }}
        >
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{
              background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
            }}
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="p-2 rounded-xl"
                style={{ backgroundColor: `${colors.primary}20` }}
              >
                <Key className="w-5 h-5" style={{ color: colors.primary }} />
              </div>
              <div>
                <h2 className="text-lg font-bold" style={{ color: colors.text }}>
                  Otras formas de inicio
                </h2>
                <p className="text-xs" style={{ color: colors.textSecondary }}>
                  Elige cómo quieres acceder
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg transition-colors hover:bg-white/10"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" style={{ color: colors.textSecondary }} />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-3.5">
          <button
            type="button"
            onClick={handleOtpLogin}
            className="w-full flex items-center gap-4 p-4 rounded-2xl transition-all hover:scale-[1.015] active:scale-[0.985]"
            style={{
              backgroundColor: `${colors.background}cc`,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
              }}
            >
              <Smartphone className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-semibold text-sm" style={{ color: colors.text }}>
                Iniciar con código OTP
              </p>
              <p className="text-xs mt-0.5" style={{ color: colors.textSecondary }}>
                Recibe un código por email
              </p>
            </div>
            <ArrowRight
              className="w-5 h-5 shrink-0"
              style={{ color: colors.textSecondary }}
            />
          </button>

          {isDevelopment && (
            <button
              type="button"
              onClick={handlePasskeyLogin}
              disabled={passkeyLoading}
              className="w-full flex items-center gap-4 p-4 rounded-2xl transition-all hover:scale-[1.015] active:scale-[0.985] disabled:opacity-50"
              style={{
                backgroundColor: `${colors.background}cc`,
                border: `1px solid ${colors.border}`,
              }}
            >
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                }}
              >
                {passkeyLoading ? (
                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                ) : (
                  <Fingerprint className="w-5 h-5 text-white" />
                )}
              </div>
              <div className="flex-1 text-left">
                <p className="font-semibold text-sm" style={{ color: colors.text }}>
                  {passkeyLoading ? 'Autenticando...' : 'Iniciar con Passkey'}
                </p>
                <p className="text-xs mt-0.5" style={{ color: colors.textSecondary }}>
                  Usa Windows Hello, Face ID o huella digital
                </p>
              </div>
              {!passkeyLoading && (
                <ArrowRight
                  className="w-5 h-5 shrink-0"
                  style={{ color: colors.textSecondary }}
                />
              )}
            </button>
          )}
        </div>

        <div
          className="px-6 py-4 border-t"
          style={{ borderColor: colors.border }}
        >
          <p className="text-xs text-center" style={{ color: colors.textSecondary }}>
            También puedes iniciar sesión con tu correo y contraseña
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const LiquidGlassSuccessOverlay: React.FC<{
  title: string;
  primary: string;
  secondary: string;
  surface: string;
  background: string;
  border: string;
  text: string;
  textSecondary: string;
}> = ({
  title,
  primary,
  secondary,
  surface,
  background,
  border,
  text,
  textSecondary,
}) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.24 }}
    className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl"
    style={{
      background: `radial-gradient(circle at 50% 45%, ${primary}26 0%, rgba(5, 9, 13, 0.84) 70%)`,
    }}
  >
    <motion.div
      initial={{ scale: 0.84, y: 18, opacity: 0 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      exit={{ scale: 0.92, y: -10, opacity: 0 }}
      transition={{ type: 'spring', damping: 20, stiffness: 260 }}
      className="relative w-full max-w-xs rounded-[28px] p-7 text-center shadow-2xl overflow-hidden"
      style={{
        background: `linear-gradient(165deg, ${surface}ee 0%, ${background}f5 100%)`,
        border: `1px solid ${primary}55`,
        boxShadow: `0 24px 64px rgba(0, 0, 0, 0.55), 0 0 40px ${primary}26`,
      }}
    >
      <motion.div
        initial={{ x: '-140%' }}
        animate={{ x: '220%' }}
        transition={{ duration: 1.15, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)',
        }}
      />

      <div className="relative w-24 h-24 mx-auto mb-5 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full"
          style={{
            background: `conic-gradient(from 0deg, transparent 0%, ${primary} 38%, ${secondary} 72%, transparent 100%)`,
            WebkitMask:
              'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
            mask:
              'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 2px))',
          }}
        />
        <motion.div
          initial={{ scale: 0.5, opacity: 0.8 }}
          animate={{ scale: 1.45, opacity: 0 }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
          className="absolute inset-2 rounded-full"
          style={{ backgroundColor: `${primary}35` }}
        />
        <motion.div
          initial={{ scale: 0, rotate: -25 }}
          animate={{ scale: [0, 1.16, 1], rotate: 0 }}
          transition={{ duration: 0.48, ease: 'easeOut' }}
          className="relative w-16 h-16 rounded-2xl flex items-center justify-center border border-white/25"
          style={{
            background: `linear-gradient(135deg, ${primary}, ${secondary})`,
            boxShadow: `0 10px 28px ${primary}66`,
          }}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-9 h-9 text-white"
            fill="none"
            aria-hidden="true"
          >
            <motion.path
              d="M20 6L9 17l-5-5"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ delay: 0.14, duration: 0.36, ease: 'easeOut' }}
            />
          </svg>
        </motion.div>
      </div>

      <p className="text-lg font-extrabold tracking-tight" style={{ color: text }}>
        {title}
      </p>
      <p
        className="text-xs mt-1.5 mb-5 flex items-center justify-center gap-1.5"
        style={{ color: textSecondary }}
      >
        <Sparkles className="w-3.5 h-3.5" style={{ color: primary }} />
        Preparando tu dashboard...
      </p>

      <div
        className="w-full h-1.5 rounded-full overflow-hidden"
        style={{ backgroundColor: border }}
      >
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: 1.4, ease: 'easeInOut' }}
          className="h-full rounded-full"
          style={{
            background: `linear-gradient(90deg, ${primary}, ${secondary})`,
          }}
        />
      </div>
    </motion.div>
  </motion.div>
);

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, refreshUser } = useAuth();
  const { colors } = useTheme();
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoginSuccess, setIsLoginSuccess] = useState<boolean>(false);
  const [successTitle, setSuccessTitle] = useState<string>('¡Acceso concedido!');
  const [showLoginOptions, setShowLoginOptions] = useState<boolean>(false);

  const [show2FAModal, setShow2FAModal] = useState<boolean>(false);
  const [tempToken, setTempToken] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userFullName, setUserFullName] = useState<string>('');
  const [userAvatar, setUserAvatar] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('user');

  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [generalError, setGeneralError] = useState<string>('');

  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const triggerSuccessAndNavigate = (title = '¡Acceso concedido!') => {
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
    }
    setSuccessTitle(title);
    setIsLoginSuccess(true);
    setLoading(false);

    redirectTimerRef.current = window.setTimeout(() => {
      navigate('/dashboard', { replace: true });
    }, 1450);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof LoginErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (generalError) {
      setGeneralError('');
    }
  };

  const validate = (): boolean => {
    const newErrors: LoginErrors = {};
    if (!formData.email) {
      newErrors.email = 'El email es requerido';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    if (!formData.password) {
      newErrors.password = 'La contraseña es requerida';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setGeneralError('');
    try {
      const result = (await login({
        email: formData.email,
        password: formData.password,
      })) as LoginAuthResult | undefined;

      const nextTempToken = result?.tempToken || result?.temp_token;
      const needs2FA = Boolean(
        result?.requires2FA || result?.requires_2fa || nextTempToken
      );

      if (needs2FA) {
        setTempToken(nextTempToken || '');
        setUserEmail(formData.email);
        setUserFullName(result?.user?.full_name || formData.email.split('@')[0]);
        setUserAvatar(result?.user?.avatar_url || '');
        setUserRole(result?.user?.role || 'user');
        if (nextTempToken) {
          sessionStorage.setItem('temp_2fa_token', nextTempToken);
        }
        setShow2FAModal(true);
        setLoading(false);
        return;
      }

      const activeToken =
        result?.access_token ||
        localStorage.getItem('access_token') ||
        localStorage.getItem('auth_token') ||
        localStorage.getItem('token');

      if (!activeToken) {
        setGeneralError('No se completó la sesión. Intenta nuevamente.');
        setLoading(false);
        return;
      }

      await refreshUser();
      triggerSuccessAndNavigate('¡Acceso concedido!');
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : 'Error al iniciar sesión';
      setGeneralError(errorMessage);
      setLoading(false);
    }
  };

  const handle2FASuccess = async () => {
    setShow2FAModal(false);
    setTempToken('');
    sessionStorage.removeItem('temp_2fa_token');
    try {
      await refreshUser();
    } catch (err) {
      console.error('Error refrescando usuario tras 2FA:', err);
    }
    triggerSuccessAndNavigate('¡2FA verificado!');
  };

  const handle2FAError = (errorMsg: string) => {
    setGeneralError(errorMsg || 'Error de verificación 2FA. Intenta nuevamente.');
  };

  const handle2FABack = () => {
    setShow2FAModal(false);
    setTempToken('');
    setUserEmail('');
    setUserFullName('');
    setUserAvatar('');
    setUserRole('user');
    sessionStorage.removeItem('temp_2fa_token');
  };

  const handlePasskeySuccess = async () => {
    try {
      await refreshUser();
      triggerSuccessAndNavigate('¡Passkey verificado!');
    } catch (error) {
      console.error('Error refreshing user after passkey:', error);
      setGeneralError('Error al cargar los datos del usuario');
    }
  };

  const handlePasskeyError = (error: string) => {
    setGeneralError(error);
  };

  const handleOtpNavigate = () => {
    navigate('/login-otp');
  };

  return (
    <>
      <div
        className="relative min-h-screen flex items-center justify-center p-4 py-8 md:py-12 overflow-hidden"
        style={{
          background: `radial-gradient(circle at 20% 20%, ${colors.primary}18 0%, ${colors.background} 52%, #05090d 100%)`,
        }}
      >
        <div
          className="absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ backgroundColor: colors.primary }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
          style={{ backgroundColor: colors.secondary }}
        />

        <AnimatePresence>
          {isLoginSuccess && (
            <LiquidGlassSuccessOverlay
              title={successTitle}
              primary={colors.primary}
              secondary={colors.secondary}
              surface={colors.surface}
              background={colors.background}
              border={colors.border}
              text={colors.text}
              textSecondary={colors.textSecondary}
            />
          )}
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 w-full max-w-5xl my-4 md:my-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 items-stretch">
            <motion.div
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12, duration: 0.45 }}
              className="hidden lg:flex flex-col justify-center items-center p-8 md:p-10 rounded-3xl backdrop-blur-xl text-center relative overflow-hidden"
              style={{
                background: `linear-gradient(155deg, ${colors.surface}d8 0%, ${colors.primary}14 55%, ${colors.secondary}16 100%)`,
                border: `1px solid ${colors.primary}33`,
                boxShadow: '0 24px 48px rgba(0, 0, 0, 0.25)',
              }}
            >
              <div
                className="w-24 h-24 mx-auto mb-5 rounded-3xl flex items-center justify-center shadow-2xl border border-white/20"
                style={{
                  background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                }}
              >
                <Landmark className="w-12 h-12 text-white" />
              </div>

              <h1
                className="text-4xl font-extrabold tracking-tight mb-3 bg-clip-text text-transparent"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${colors.primary}, ${colors.text} 60%, ${colors.secondary})`,
                }}
              >
                Flutter Play
              </h1>

              <div
                className="w-16 h-1 rounded-full mb-7"
                style={{
                  background: `linear-gradient(90deg, ${colors.primary}, ${colors.secondary})`,
                }}
              />

              <div className="space-y-5 text-left w-full">
                <div
                  className="flex items-start gap-4 p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: `${colors.background}80`,
                    borderColor: `${colors.border}80`,
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${colors.primary}22` }}
                  >
                    <Shield className="w-5 h-5" style={{ color: colors.primary }} />
                  </div>
                  <div>
                    <h3
                      className="font-semibold text-sm mb-0.5"
                      style={{ color: colors.text }}
                    >
                      Seguridad avanzada
                    </h3>
                    <p
                      className="text-xs leading-relaxed"
                      style={{ color: colors.textSecondary }}
                    >
                      Protegemos tus datos con autenticación de dos factores
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-start gap-4 p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: `${colors.background}80`,
                    borderColor: `${colors.border}80`,
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${colors.secondary}22` }}
                  >
                    <PiggyBank
                      className="w-5 h-5"
                      style={{ color: colors.secondary }}
                    />
                  </div>
                  <div>
                    <h3
                      className="font-semibold text-sm mb-0.5"
                      style={{ color: colors.text }}
                    >
                      Control financiero
                    </h3>
                    <p
                      className="text-xs leading-relaxed"
                      style={{ color: colors.textSecondary }}
                    >
                      Gestiona tus gastos, metas y presupuestos fácilmente
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-start gap-4 p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: `${colors.background}80`,
                    borderColor: `${colors.border}80`,
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${colors.success}22` }}
                  >
                    <Sparkles
                      className="w-5 h-5"
                      style={{ color: colors.success }}
                    />
                  </div>
                  <div>
                    <h3
                      className="font-semibold text-sm mb-0.5"
                      style={{ color: colors.text }}
                    >
                      Experiencia moderna
                    </h3>
                    <p
                      className="text-xs leading-relaxed"
                      style={{ color: colors.textSecondary }}
                    >
                      Interfaz fluida con temas personalizados y acceso rápido
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.18, duration: 0.45 }}
              className="flex items-center justify-center"
            >
              <div
                className="w-full rounded-3xl p-6 md:p-8 backdrop-blur-xl max-h-[92vh] overflow-y-auto"
                style={{
                  background: `linear-gradient(180deg, ${colors.surface}ee 0%, ${colors.surface}cc 100%)`,
                  border: `1px solid ${colors.border}`,
                  boxShadow: '0 24px 48px rgba(0, 0, 0, 0.28)',
                }}
              >
                <div className="lg:hidden text-center mb-6">
                  <div
                    className="w-16 h-16 mx-auto mb-3 rounded-2xl flex items-center justify-center shadow-lg"
                    style={{
                      background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                    }}
                  >
                    <Landmark className="w-8 h-8 text-white" />
                  </div>
                  <h1
                    className="text-2xl font-extrabold tracking-tight"
                    style={{ color: colors.text }}
                  >
                    Flutter Play
                  </h1>
                </div>

                <div className="hidden lg:block text-center mb-6">
                  <h2
                    className="text-2xl font-bold tracking-tight"
                    style={{ color: colors.text }}
                  >
                    Bienvenido de vuelta
                  </h2>
                  <p className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                    Inicia sesión para continuar
                  </p>
                </div>

                {generalError && (
                  <div
                    className="mb-4 p-3 rounded-xl text-sm text-center flex items-center justify-center gap-2"
                    style={{
                      backgroundColor: `${colors.error}16`,
                      border: `1px solid ${colors.error}38`,
                      color: colors.error,
                    }}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{generalError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 md:space-y-5">
                  <NeonInput
                    label="Correo Electrónico"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="tu@email.com"
                    error={errors.email}
                    required
                    icon={<Mail className="w-5 h-5" />}
                  />

                  <div>
                    <label
                      className="block text-sm mb-1.5"
                      style={{ color: colors.textSecondary }}
                    >
                      Contraseña *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full rounded-xl px-4 py-3 focus:outline-none transition-all pr-12"
                        style={{
                          backgroundColor: `${colors.background}cc`,
                          border: `1px solid ${
                            errors.password ? colors.error : colors.border
                          }`,
                          color: colors.text,
                        }}
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors p-1 rounded-lg hover:bg-white/5"
                        style={{ color: colors.textSecondary }}
                        aria-label={
                          showPassword
                            ? 'Ocultar contraseña'
                            : 'Mostrar contraseña'
                        }
                      >
                        {showPassword ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-sm mt-1" style={{ color: colors.error }}>
                        {errors.password}
                      </p>
                    )}

                    <StrengthBar password={formData.password} />
                  </div>

                  <div className="flex justify-end">
                    <Link
                      to="/forgot-password"
                      className="text-sm hover:underline inline-flex items-center gap-1 transition-colors"
                      style={{ color: colors.primary }}
                    >
                      ¿Olvidaste tu contraseña?
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <NeonButton
                    type="submit"
                    loading={loading}
                    fullWidth
                    variant="primary"
                  >
                    <LogIn className="w-4 h-4 mr-2" />
                    Iniciar Sesión
                  </NeonButton>
                </form>

                <div className="relative my-5">
                  <div className="absolute inset-0 flex items-center">
                    <div
                      className="w-full border-t"
                      style={{ borderColor: colors.border }}
                    />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span
                      className="px-3 flex items-center gap-1 rounded-full"
                      style={{
                        backgroundColor: colors.surface,
                        color: colors.textSecondary,
                      }}
                    >
                      <Shield className="w-3 h-3" />O
                    </span>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => setShowLoginOptions(true)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-colors text-sm font-medium"
                  style={{
                    backgroundColor: `${colors.background}80`,
                    border: `1px solid ${colors.border}`,
                    color: colors.text,
                  }}
                >
                  <Key className="w-4 h-4" style={{ color: colors.primary }} />
                  Inicie sesión de otras formas
                </motion.button>

                <div className="mt-5 text-center">
                  <p className="text-sm" style={{ color: colors.textSecondary }}>
                    ¿No tienes cuenta?{' '}
                    <Link
                      to="/register"
                      className="font-semibold hover:underline inline-flex items-center gap-1 transition-colors"
                      style={{ color: colors.primary }}
                    >
                      Regístrate aquí
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        <LoginOptionsModal
          isOpen={showLoginOptions}
          onClose={() => setShowLoginOptions(false)}
          onPasskeySuccess={handlePasskeySuccess}
          onPasskeyError={handlePasskeyError}
          onOtpNavigate={handleOtpNavigate}
        />
      </AnimatePresence>

      {show2FAModal && (
        <TwoFactorVerifyModal
          isOpen={show2FAModal}
          email={userEmail}
          tempToken={tempToken}
          userFullName={userFullName}
          userAvatar={userAvatar || undefined}
          userRole={userRole}
          isVerified={true}
          onSuccess={handle2FASuccess}
          onError={handle2FAError}
          onBack={handle2FABack}
        />
      )}
    </>
  );
}