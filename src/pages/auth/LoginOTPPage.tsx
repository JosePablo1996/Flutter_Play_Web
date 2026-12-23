import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { NeonButton } from '../../components/UI/NeonButton';
import { NeonInput } from '../../components/UI/NeonInput';
import WelcomeModal from '../../components/Layout/WelcomeModal';
import TwoFactorVerifyModal from '../TwoFactorSetup/TwoFactorVerifyModal';
import api from '../../services/api';
import {
  Mail,
  Smartphone,
  Key,
  ArrowLeft,
  User,
  CheckCircle,
  Clock,
  Shield,
  Send,
  LogIn,
  Sparkles,
} from 'lucide-react';

type Step = 'email' | 'otp';

interface UserInfo {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role?: string;
}

interface UserDataType {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  role?: string;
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

export default function LoginOTPPage() {
  const navigate = useNavigate();
  const { completeAuthSession, refreshUser } = useAuth();
  const { colors } = useTheme();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(() =>
    Array(OTP_LENGTH).fill('')
  );
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isVerifiedSuccess, setIsVerifiedSuccess] = useState(false);

  const [showWelcome, setShowWelcome] = useState(false);
  const [loggedUser, setLoggedUser] = useState<UserDataType | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [canResend, setCanResend] = useState(true);
  const [avatarError, setAvatarError] = useState(false);

  // Estados para manejar el 2FA
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [pendingUser, setPendingUser] = useState<UserDataType | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const countdownTimerRef = useRef<number | null>(null);
  const confirmTimeoutRef = useRef<number | null>(null);

  const otpCode = otpDigits.join('');

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
      if (confirmTimeoutRef.current !== null) {
        window.clearTimeout(confirmTimeoutRef.current);
      }
    };
  }, []);

  const getErrorMessage = (err: unknown): string => {
    if (err && typeof err === 'object' && 'response' in err) {
      const apiError = err as ApiError;
      if (apiError.response?.data?.detail) {
        return apiError.response.data.detail;
      }
    }
    if (err instanceof Error) {
      return err.message;
    }
    return 'Error al procesar la solicitud';
  };

  const startCountdown = (seconds = 60) => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
    }
    setCanResend(false);
    setCountdown(seconds);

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

  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      setError('El email es requerido');
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setError('Email inválido');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/login-otp-request', null, {
        params: { email: email.trim() },
      });
      setUserInfo(response.data.user ?? null);
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setAvatarError(false);
      setStep('otp');
      startCountdown(60);
      window.setTimeout(() => inputRefs.current[0]?.focus(), 120);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!canResend || loading) return;
    setLoading(true);
    setError('');

    try {
      await api.post('/auth/login-otp-request', null, {
        params: { email: email.trim() },
      });
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      startCountdown(60);
      window.setTimeout(() => inputRefs.current[0]?.focus(), 80);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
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
      const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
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
      const response = await api.post('/auth/login-with-otp', null, {
        params: { email: email.trim(), otp_code: otpCode },
      });

      const data = response.data ?? {};
      setIsVerifiedSuccess(true);

      confirmTimeoutRef.current = window.setTimeout(async () => {
        if (data.requires_2fa === true) {
          setTempToken(data.temp_token ?? null);
          setPendingUser(data.user ?? null);
          setShow2FAModal(true);
          setIsVerifiedSuccess(false);
          setLoading(false);
          return;
        }

        const token: string | undefined = data.access_token;
        const refreshToken: string | undefined = data.refresh_token;
        const userData: UserDataType | undefined = data.user;

        if (!token) {
          setIsVerifiedSuccess(false);
          setError('No se recibió token de acceso');
          setLoading(false);
          return;
        }

        try {
          await completeAuthSession({
            access_token: token,
            refresh_token: refreshToken,
            user: userData as Parameters<typeof completeAuthSession>[0]['user'],
          });
        } catch (sessionError) {
          console.error('Error sincronizando sesión OTP:', sessionError);
          setIsVerifiedSuccess(false);
          setError('No se pudo validar tu sesión. Intenta de nuevo.');
          setLoading(false);
          return;
        }

        if (userData) {
          setLoggedUser(userData);
        }

        setIsVerifiedSuccess(false);
        setLoading(false);
        setShowWelcome(true);
      }, 950);
    } catch (err: unknown) {
      setIsVerifiedSuccess(false);
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  const handle2FASuccess = async () => {
    setShow2FAModal(false);
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setLoggedUser(JSON.parse(storedUser) as UserDataType);
      } catch {
        setLoggedUser(pendingUser);
      }
    }
    try {
      await refreshUser();
    } catch (err) {
      console.error('Error refrescando usuario tras 2FA:', err);
    }
    setShowWelcome(true);
  };

  const handle2FAError = (errorMsg: string) => {
    setError(errorMsg || 'Error al verificar 2FA');
  };

  const handle2FABack = () => {
    setShow2FAModal(false);
    setTempToken(null);
    setPendingUser(null);
  };

  const handleWelcomeClose = () => {
    setShowWelcome(false);
    navigate('/dashboard', { replace: true });
  };

  return (
    <>
      <div
        className="relative min-h-screen flex items-center justify-center p-4 py-8 overflow-hidden"
        style={{
          background: `radial-gradient(circle at 50% 15%, ${colors.primary}20 0%, ${colors.background} 55%, #05090d 100%)`,
        }}
      >
        {/* Destellos ambientales */}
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
          {/* Stepper de 2 pasos */}
          <div className="flex items-center justify-center gap-2.5 mb-6">
            <div className="flex items-center gap-1.5">
              <span
                className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center"
                style={{
                  background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                  color: '#0b1117',
                }}
              >
                1
              </span>
              <span
                className="text-xs font-semibold"
                style={{ color: colors.text }}
              >
                Correo
              </span>
            </div>

            <div
              className="w-10 h-0.5 rounded-full transition-colors duration-300"
              style={{
                background:
                  step === 'otp'
                    ? `linear-gradient(90deg, ${colors.primary}, ${colors.secondary})`
                    : colors.border,
              }}
            />

            <div className="flex items-center gap-1.5">
              <span
                className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center transition-all"
                style={{
                  background:
                    step === 'otp'
                      ? `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`
                      : `${colors.surface}cc`,
                  color: step === 'otp' ? '#0b1117' : colors.textSecondary,
                  border: `1px solid ${
                    step === 'otp' ? 'transparent' : colors.border
                  }`,
                }}
              >
                2
              </span>
              <span
                className="text-xs font-semibold"
                style={{
                  color: step === 'otp' ? colors.text : colors.textSecondary,
                }}
              >
                Código
              </span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {step === 'email' ? (
              <motion.div
                key="step-email"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.22 }}
              >
                <div className="text-center mb-6">
                  <div
                    className="w-20 h-20 mx-auto mb-4 rounded-3xl flex items-center justify-center shadow-xl border border-white/20"
                    style={{
                      background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                    }}
                  >
                    <Smartphone className="w-10 h-10 text-white" />
                  </div>
                  <h1
                    className="text-2xl font-extrabold tracking-tight"
                    style={{ color: colors.text }}
                  >
                    Flutter Play
                  </h1>
                  <div
                    className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: `${colors.primary}18`,
                      color: colors.primary,
                      border: `1px solid ${colors.primary}35`,
                    }}
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>Acceso rápido con OTP</span>
                  </div>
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
                    <Shield className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleRequestOTP} className="space-y-4">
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

                  <NeonButton
                    type="submit"
                    loading={loading}
                    fullWidth
                    variant="primary"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Enviar código
                  </NeonButton>

                  <div className="text-center pt-2">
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
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="step-otp"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.22 }}
                className="relative"
              >
                {/* Animación de confirmación cuando el código es correcto */}
                <AnimatePresence>
                  {isVerifiedSuccess && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 z-20 rounded-2xl flex flex-col items-center justify-center p-6 text-center backdrop-blur-md"
                      style={{
                        backgroundColor: `${colors.surface}f2`,
                        border: `1px solid ${colors.success}55`,
                      }}
                    >
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: [0, 1.2, 1] }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className="w-16 h-16 rounded-full flex items-center justify-center mb-3 shadow-lg"
                        style={{
                          background:
                            'linear-gradient(135deg, #10B981, #059669)',
                          boxShadow: '0 0 28px rgba(16, 185, 129, 0.5)',
                        }}
                      >
                        <CheckCircle className="w-9 h-9 text-white" />
                      </motion.div>
                      <p
                        className="text-base font-bold"
                        style={{ color: colors.text }}
                      >
                        Código verificado
                      </p>
                      <p
                        className="text-xs mt-1 flex items-center gap-1"
                        style={{ color: colors.textSecondary }}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                        Preparando tu sesión...
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="text-center mb-5">
                  <div
                    className="w-16 h-16 mx-auto mb-3 rounded-2xl flex items-center justify-center shadow-lg border border-white/20"
                    style={{
                      background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                    }}
                  >
                    <LogIn className="w-8 h-8 text-white" />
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
                    Ingresa los 6 dígitos enviados a tu correo
                  </p>
                </div>

                {userInfo && (
                  <div
                    className="mb-5 p-3.5 rounded-2xl border flex items-center gap-3.5"
                    style={{
                      background: `linear-gradient(135deg, ${colors.primary}14, ${colors.secondary}12)`,
                      borderColor: `${colors.border}`,
                    }}
                  >
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center overflow-hidden shrink-0 border-2"
                      style={{
                        background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                        borderColor: colors.primary,
                      }}
                    >
                      {userInfo.avatar_url && !avatarError ? (
                        <img
                          src={userInfo.avatar_url}
                          alt="Avatar"
                          decoding="async"
                          className="w-full h-full object-cover object-[50%_20%]"
                          onError={() => setAvatarError(true)}
                        />
                      ) : (
                        <User className="w-6 h-6 text-white" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className="font-semibold text-sm truncate"
                        style={{ color: colors.text }}
                      >
                        {userInfo.full_name}
                      </p>
                      <p
                        className="text-xs truncate"
                        style={{ color: colors.textSecondary }}
                      >
                        {userInfo.email}
                      </p>
                    </div>
                  </div>
                )}

                {error && (
                  <div
                    className="mb-4 p-3 rounded-xl text-xs sm:text-sm text-center flex items-center justify-center gap-2"
                    style={{
                      backgroundColor: `${colors.error}18`,
                      border: `1px solid ${colors.error}45`,
                      color: colors.error,
                    }}
                  >
                    <Shield className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleVerifyOTP} className="space-y-5">
                  <div>
                    <label
                      className="block text-xs font-medium text-center mb-2.5"
                      style={{ color: colors.textSecondary }}
                    >
                      Código de verificación
                    </label>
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
                            boxShadow: digit
                              ? `0 0 10px ${colors.primary}26`
                              : 'none',
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <NeonButton
                    type="submit"
                    loading={loading}
                    fullWidth
                    variant="primary"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Verificar y acceder
                  </NeonButton>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleResendOTP}
                      disabled={!canResend || loading}
                      className="text-xs sm:text-sm font-medium hover:underline disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
                      style={{ color: colors.primary }}
                    >
                      {canResend ? (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          Reenviar código
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          Reenviar código en {countdown}s
                        </>
                      )}
                    </button>
                  </div>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStep('email');
                        setError('');
                        setOtpDigits(Array(OTP_LENGTH).fill(''));
                      }}
                      className="text-xs transition-colors inline-flex items-center gap-1.5 hover:underline"
                      style={{ color: colors.textSecondary }}
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Usar otro correo
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* MODAL DE VERIFICACIÓN 2FA */}
      <TwoFactorVerifyModal
        isOpen={show2FAModal}
        email={pendingUser?.email || email}
        tempToken={tempToken || ''}
        userFullName={pendingUser?.full_name}
        userAvatar={pendingUser?.avatar_url || undefined}
        userRole={pendingUser?.role}
        isVerified={true}
        onSuccess={handle2FASuccess}
        onError={handle2FAError}
        onBack={handle2FABack}
      />

      {/* Modal de bienvenida */}
      <WelcomeModal
        isOpen={showWelcome}
        onClose={handleWelcomeClose}
        userData={loggedUser}
        autoCloseSeconds={5}
      />
    </>
  );
}