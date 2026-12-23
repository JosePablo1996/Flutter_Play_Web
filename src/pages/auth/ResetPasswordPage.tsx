import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { NeonButton } from '../../components/UI/NeonButton';
import { NeonInput } from '../../components/UI/NeonInput';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import {
  ArrowLeft,
  Key,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  Mail,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';

type Step = 'welcome' | 'otp' | 'newPassword';

interface LocationState {
  email?: string;
  otpSent?: boolean;
}

interface ApiError {
  response?: {
    data?: {
      detail?: string;
    };
  };
  message?: string;
}

const OTP_LENGTH = 6;

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (err && typeof err === 'object' && 'response' in err) {
    const detail = (err as ApiError).response?.data?.detail;
    if (detail) return detail;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
};

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { colors } = useTheme();

  const initialState = (location.state as LocationState | null) ?? null;

  const [step, setStep] = useState<Step>(() =>
    initialState?.email && initialState?.otpSent ? 'otp' : 'welcome'
  );
  const [email, setEmail] = useState<string>(() => initialState?.email ?? '');
  const [otpDigits, setOtpDigits] = useState<string[]>(() =>
    Array(OTP_LENGTH).fill('')
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [canResend, setCanResend] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const countdownTimerRef = useRef<number | null>(null);
  const redirectTimerRef = useRef<number | null>(null);

  const otpCode = otpDigits.join('');

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const startCountdown = (seconds = 60) => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
    }
    setCountdown(seconds);
    setCanResend(false);

    countdownTimerRef.current = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (countdownTimerRef.current !== null) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleRequestOTP = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('El email es requerido');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(cleanEmail)) {
      setError('Email inválido');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.post('/auth/request-otp', null, { params: { email: cleanEmail } });
      setEmail(cleanEmail);
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setStep('otp');
      startCountdown(60);
      window.setTimeout(() => inputRefs.current[0]?.focus(), 120);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Error al enviar el código'));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!canResend || loading) return;
    setLoading(true);
    setError('');

    try {
      await api.post('/auth/request-otp', null, { params: { email } });
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      startCountdown(60);
      window.setTimeout(() => inputRefs.current[0]?.focus(), 80);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Error al reenviar el código'));
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, '');
    if (error) setError('');

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, OTP_LENGTH).split('');
      const nextDigits = Array(OTP_LENGTH).fill('');
      pasted.forEach((char, idx) => {
        nextDigits[idx] = char;
      });
      setOtpDigits(nextDigits);
      inputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
      return;
    }

    const nextDigits = [...otpDigits];
    nextDigits[index] = cleaned;
    setOtpDigits(nextDigits);

    if (cleaned && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    if (otpCode.length !== OTP_LENGTH) {
      setError('Ingresa un código válido de 6 dígitos');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/verify-otp', null, {
        params: { email, otp_code: otpCode },
      });
      setResetToken(response.data.reset_token);
      setStep('newPassword');
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Código inválido'));
    } finally {
      setLoading(false);
    }
  };

  const getPasswordStrength = (
    password: string
  ): { score: number; text: string; color: string } => {
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 1) return { score: 20, text: 'Muy débil', color: colors.error };
    if (score === 2) return { score: 40, text: 'Débil', color: colors.warning };
    if (score === 3) return { score: 60, text: 'Media', color: colors.warning };
    if (score === 4) return { score: 80, text: 'Fuerte', color: colors.success };
    return { score: 100, text: 'Muy fuerte', color: colors.success };
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (newPassword.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.post('/auth/reset-password-with-otp', null, {
        params: { reset_token: resetToken, new_password: newPassword },
      });
      setSuccess(true);
      redirectTimerRef.current = window.setTimeout(() => {
        navigate('/login', { replace: true });
      }, 2200);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Error al restablecer la contraseña'));
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(newPassword);
  const passwordsMatch = newPassword !== '' && newPassword === confirmPassword;
  const isPasswordValid = newPassword.length >= 6;
  const stepIndex = step === 'welcome' ? 1 : step === 'otp' ? 2 : 3;

  if (success) {
    return (
      <div
        className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden"
        style={{
          background: `radial-gradient(circle at 50% 35%, ${colors.success}24 0%, ${colors.background} 58%, #05090d 100%)`,
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md rounded-3xl p-8 text-center backdrop-blur-xl shadow-2xl"
          style={{
            background: `linear-gradient(180deg, ${colors.surface}f5 0%, ${colors.background}f8 100%)`,
            border: `1px solid ${colors.success}50`,
          }}
        >
          <div className="relative w-24 h-24 mx-auto mb-5 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.6, opacity: 0.8 }}
              animate={{ scale: 1.45, opacity: 0 }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
              className="absolute inset-0 rounded-full"
              style={{ backgroundColor: `${colors.success}40` }}
            />
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.18, 1] }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="relative w-20 h-20 rounded-full flex items-center justify-center shadow-xl"
              style={{
                background: 'linear-gradient(135deg, #10B981, #059669)',
                boxShadow: '0 0 32px rgba(16, 185, 129, 0.5)',
              }}
            >
              <CheckCircle className="w-10 h-10 text-white" />
            </motion.div>
          </div>

          <h2
            className="text-2xl font-extrabold mb-2"
            style={{ color: colors.text }}
          >
            ¡Contraseña actualizada!
          </h2>
          <p className="text-sm mb-6" style={{ color: colors.textSecondary }}>
            Tu contraseña ha sido restablecida correctamente. Te llevamos al
            inicio de sesión...
          </p>

          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: colors.border }}
          >
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 2.1, ease: 'linear' }}
              className="h-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, #10B981, #34D399)',
              }}
            />
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      className="relative min-h-screen flex items-center justify-center p-4 py-8 overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 15%, ${colors.primary}20 0%, ${colors.background} 55%, #05090d 100%)`,
      }}
    >
      <div
        className="absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ backgroundColor: colors.primary }}
      />
      <div
        className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full blur-3xl opacity-15 pointer-events-none"
        style={{ backgroundColor: colors.secondary }}
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-md rounded-3xl p-6 sm:p-7 backdrop-blur-xl shadow-2xl overflow-hidden"
        style={{
          background: `linear-gradient(180deg, ${colors.surface}f2 0%, ${colors.background}f5 100%)`,
          border: `1px solid ${colors.border}`,
        }}
      >
        {/* Stepper móvil de 3 pasos */}
        <div className="flex items-center justify-center gap-2 mb-6">
          {[1, 2, 3].map((num, idx) => {
            const active = stepIndex === num;
            const done = stepIndex > num;
            return (
              <React.Fragment key={num}>
                <div
                  className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-all"
                  style={{
                    background:
                      active || done
                        ? `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`
                        : `${colors.surface}cc`,
                    color: active || done ? '#0b1117' : colors.textSecondary,
                    border: `1px solid ${
                      active || done ? 'transparent' : colors.border
                    }`,
                    boxShadow: active
                      ? `0 0 0 3px ${colors.primary}30`
                      : 'none',
                  }}
                >
                  {done ? '✓' : num}
                </div>
                {idx < 2 && (
                  <div
                    className="w-9 h-0.5 rounded-full transition-colors"
                    style={{
                      background:
                        stepIndex > num
                          ? `linear-gradient(90deg, ${colors.primary}, ${colors.secondary})`
                          : colors.border,
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {step === 'welcome' && (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22 }}
            >
              <div className="text-center mb-6">
                <div
                  className="w-20 h-20 mx-auto mb-4 rounded-3xl flex items-center justify-center shadow-xl border border-white/20"
                  style={{
                    background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                  }}
                >
                  <Lock className="w-9 h-9 text-white" />
                </div>
                <h1
                  className="text-2xl font-extrabold tracking-tight"
                  style={{ color: colors.text }}
                >
                  Restablecer clave
                </h1>
                <p
                  className="text-xs sm:text-sm mt-1"
                  style={{ color: colors.textSecondary }}
                >
                  Te enviaremos un código OTP válido por 10 minutos
                </p>
              </div>

              <div className="space-y-2.5 mb-5">
                {[
                  {
                    text: 'Código de verificación de 6 dígitos',
                    color: colors.primary,
                  },
                  {
                    text: 'Cambio seguro en tres pasos rápidos',
                    color: colors.secondary,
                  },
                ].map((item) => (
                  <div
                    key={item.text}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border text-xs"
                    style={{
                      backgroundColor: `${colors.background}80`,
                      borderColor: `${colors.border}80`,
                      color: colors.text,
                    }}
                  >
                    <ShieldCheck
                      className="w-4 h-4 shrink-0"
                      style={{ color: item.color }}
                    />
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>

              {error && (
                <div
                  className="mb-4 p-3 rounded-xl text-xs sm:text-sm text-center flex items-center justify-center gap-2"
                  style={{
                    backgroundColor: `${colors.error}18`,
                    border: `1px solid ${colors.error}45`,
                    color: colors.error,
                  }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <NeonInput
                label="Correo Electrónico"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="tu@email.com"
                required
                icon={<Mail className="w-5 h-5" />}
              />

              <div className="mt-5 space-y-3">
                <NeonButton
                  onClick={handleRequestOTP}
                  loading={loading}
                  fullWidth
                  variant="primary"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Enviar código de verificación
                </NeonButton>
              </div>
            </motion.div>
          )}

          {step === 'otp' && (
            <motion.div
              key="otp"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22 }}
            >
              <div className="text-center mb-5">
                <div
                  className="w-16 h-16 mx-auto mb-3 rounded-2xl flex items-center justify-center shadow-lg border border-white/20"
                  style={{
                    background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                  }}
                >
                  <Key className="w-8 h-8 text-white" />
                </div>
                <h2
                  className="text-xl font-bold"
                  style={{ color: colors.text }}
                >
                  Verificar código
                </h2>
                <p
                  className="text-xs mt-1"
                  style={{ color: colors.textSecondary }}
                >
                  Enviado a{' '}
                  <strong style={{ color: colors.primary }}>{email}</strong>
                </p>
              </div>

              {error && (
                <div
                  className="mb-4 p-3 rounded-xl text-xs sm:text-sm text-center flex items-center justify-center gap-2"
                  style={{
                    backgroundColor: `${colors.error}18`,
                    border: `1px solid ${colors.error}45`,
                    color: colors.error,
                  }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleVerifyOTP} className="space-y-5">
                <div className="grid grid-cols-6 gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                      aria-label={`Dígito ${idx + 1} del código OTP`}
                      className="h-12 rounded-xl text-center text-lg font-bold tabular-nums focus:outline-none transition-all"
                      style={{
                        backgroundColor: `${colors.background}d9`,
                        border: `1.5px solid ${
                          error
                            ? colors.error
                            : digit
                            ? colors.primary
                            : colors.border
                        }`,
                        color: colors.text,
                      }}
                    />
                  ))}
                </div>

                <NeonButton
                  type="submit"
                  loading={loading}
                  fullWidth
                  variant="primary"
                >
                  Verificar código
                </NeonButton>

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={handleResendOTP}
                    disabled={!canResend || loading}
                    className="font-medium hover:underline disabled:opacity-50"
                    style={{ color: colors.primary }}
                  >
                    {canResend ? 'Reenviar código' : `Reenviar en ${countdown}s`}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStep('welcome');
                      setError('');
                    }}
                    className="inline-flex items-center gap-1 hover:underline"
                    style={{ color: colors.textSecondary }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Otro correo
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {step === 'newPassword' && (
            <motion.div
              key="newPassword"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22 }}
            >
              <div className="text-center mb-5">
                <div
                  className="w-16 h-16 mx-auto mb-3 rounded-2xl flex items-center justify-center shadow-lg border border-white/20"
                  style={{
                    background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                  }}
                >
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <h2
                  className="text-xl font-bold"
                  style={{ color: colors.text }}
                >
                  Nueva contraseña
                </h2>
                <p
                  className="text-xs mt-1"
                  style={{ color: colors.textSecondary }}
                >
                  Crea una clave segura para tu cuenta
                </p>
              </div>

              {error && (
                <div
                  className="mb-4 p-3 rounded-xl text-xs sm:text-sm text-center flex items-center justify-center gap-2"
                  style={{
                    backgroundColor: `${colors.error}18`,
                    border: `1px solid ${colors.error}45`,
                    color: colors.error,
                  }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: colors.textSecondary }}
                  >
                    Nueva contraseña *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-xl px-4 py-3 focus:outline-none transition-all pr-12"
                      style={{
                        backgroundColor: `${colors.background}cc`,
                        border: `1px solid ${colors.border}`,
                        color: colors.text,
                      }}
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-white/5"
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

                  {newPassword.length > 0 && (
                    <div className="mt-2">
                      <div className="flex justify-between items-center mb-1">
                        <span
                          className="text-[11px]"
                          style={{ color: colors.textSecondary }}
                        >
                          Fortaleza
                        </span>
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: passwordStrength.color }}
                        >
                          {passwordStrength.text}
                        </span>
                      </div>
                      <div
                        className="w-full h-1.5 rounded-full overflow-hidden"
                        style={{ backgroundColor: colors.border }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${passwordStrength.score}%`,
                            backgroundColor: passwordStrength.color,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: colors.textSecondary }}
                  >
                    Confirmar contraseña *
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-xl px-4 py-3 focus:outline-none transition-all pr-12"
                      style={{
                        backgroundColor: `${colors.background}cc`,
                        border: `1px solid ${
                          confirmPassword && !passwordsMatch
                            ? colors.error
                            : colors.border
                        }`,
                        color: colors.text,
                      }}
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-white/5"
                      style={{ color: colors.textSecondary }}
                      aria-label={
                        showConfirmPassword
                          ? 'Ocultar contraseña'
                          : 'Mostrar contraseña'
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>

                  {confirmPassword && passwordsMatch && isPasswordValid && (
                    <p
                      className="text-xs mt-1.5 flex items-center gap-1"
                      style={{ color: colors.success }}
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      Las contraseñas coinciden
                    </p>
                  )}
                </div>

                <NeonButton
                  type="submit"
                  loading={loading}
                  fullWidth
                  variant="primary"
                  disabled={!isPasswordValid || !passwordsMatch}
                >
                  Restablecer contraseña
                </NeonButton>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="text-center mt-6">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-xs sm:text-sm font-medium hover:underline inline-flex items-center gap-1.5 transition-colors"
            style={{ color: colors.primary }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al inicio de sesión
          </button>
        </div>
      </motion.div>
    </div>
  );
}