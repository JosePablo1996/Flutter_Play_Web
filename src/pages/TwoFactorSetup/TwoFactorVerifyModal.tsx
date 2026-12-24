// src/pages/TwoFactorSetup/TwoFactorVerifyModal.tsx
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  AlertCircle,
  Smartphone,
  Key,
  CheckCircle,
  ArrowLeft,
  X,
  User,
  Lock,
  HelpCircle,
  Sparkles,
  Crown,
  ShieldCheck,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { getClientBrowserHeader } from '../../utils/clientBrowser';

interface ViteEnvLike {
  VITE_API_URL?: string;
}

export interface TwoFactorVerifyModalProps {
  isOpen: boolean;
  email: string;
  tempToken: string;
  userFullName?: string;
  userAvatar?: string;
  userRole?: string;
  isVerified?: boolean;
  onSuccess: () => void | Promise<void>;
  onError: (error: string) => void;
  onBack: () => void;
}

export const TwoFactorVerifyModal: React.FC<TwoFactorVerifyModalProps> = ({
  isOpen,
  email,
  tempToken,
  userFullName,
  userAvatar,
  userRole,
  isVerified = true,
  onSuccess,
  onError,
  onBack,
}) => {
  const { colors } = useTheme();
  const [code, setCode] = useState<string[]>(['', '', '', '', '', '']);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [attempts, setAttempts] = useState<number>(0);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [avatarError, setAvatarError] = useState<boolean>(false);
  const [focusedInput, setFocusedInput] = useState<number | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const hasCalledSuccess = useRef<boolean>(false);
  const successTimerRef = useRef<number | null>(null);
  const backTimerRef = useRef<number | null>(null);

  const metaEnv = (
    import.meta as ImportMeta & { env?: ViteEnvLike }
  ).env;

  const API_BASE_URL =
    metaEnv?.VITE_API_URL || 'https://flutter-play-api.onrender.com';

  const isAdmin = userRole === 'admin';

  const clearTimers = () => {
    if (successTimerRef.current !== null) {
      window.clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    if (backTimerRef.current !== null) {
      window.clearTimeout(backTimerRef.current);
      backTimerRef.current = null;
    }
  };

  const resetModalState = () => {
    setLoading(false);
    setError('');
    setAttempts(0);
    setIsSuccess(false);
    setCode(['', '', '', '', '', '']);
    setFocusedInput(null);
    hasCalledSuccess.current = false;
  };

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 100);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow || 'auto';
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  if (!isOpen) return null;

  const handleBackClick = () => {
    clearTimers();
    resetModalState();
    onBack();
  };

  const handleCodeChange = (index: number, value: string): void => {
    if (value && !/^\d+$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value.slice(-1);
    setCode(newCode);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ): void => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>): void => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text');
    const digits = pastedData.replace(/\D/g, '').slice(0, 6);

    if (digits) {
      const newCode = [...code];
      for (let i = 0; i < digits.length; i++) {
        if (i < 6) {
          newCode[i] = digits[i];
        }
      }
      setCode(newCode);

      const lastIndex = Math.min(digits.length, 5);
      inputRefs.current[lastIndex]?.focus();
    }
  };

  const getFullCode = (): string => code.join('');

  const handleVerify = async (): Promise<void> => {
    const fullCode = getFullCode();

    if (fullCode.length !== 6) {
      setError('Ingresa el código de 6 dígitos');
      return;
    }

    if (loading || hasCalledSuccess.current) return;

    setLoading(true);
    setError('');

    try {
      const clientBrowser = await getClientBrowserHeader();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (clientBrowser) {
        headers['X-Client-Browser'] = clientBrowser;
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/auth/2fa/verify-login`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          code: fullCode,
          temp_token: tempToken,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Código 2FA inválido');
      }

      if (data.access_token) {
        localStorage.setItem('auth_token', data.access_token);
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('token', data.access_token);

        if (data.refresh_token) {
          localStorage.setItem('refresh_token', data.refresh_token);
        }

        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
        }

        hasCalledSuccess.current = true;
        setLoading(false);
        setIsSuccess(true);

        successTimerRef.current = window.setTimeout(() => {
          void onSuccess();
        }, 1250);
      } else {
        throw new Error('Respuesta inválida del servidor');
      }
    } catch (err) {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);

      const errorMsg =
        err instanceof Error ? err.message : 'Código 2FA inválido';

      if (newAttempts >= 3) {
        setError('Demasiados intentos fallidos. Por favor, vuelve a iniciar sesión.');
        backTimerRef.current = window.setTimeout(() => {
          handleBackClick();
        }, 2000);
      } else {
        setError(errorMsg);
        onError(errorMsg);
      }

      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
      setLoading(false);
    }
  };

  const getInitials = (name: string): string => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getAvatarColor = (name: string): string => {
    const colorsList = [
      `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
      `linear-gradient(135deg, ${colors.success}, ${colors.success}dd)`,
      `linear-gradient(135deg, ${colors.warning}, ${colors.warning}dd)`,
      `linear-gradient(135deg, ${colors.info}, ${colors.info}dd)`,
      `linear-gradient(135deg, ${colors.error}, ${colors.error}dd)`,
    ];
    const index = name
      .split('')
      .reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colorsList[Math.abs(index) % colorsList.length];
  };

  const setInputRef = (index: number) => (el: HTMLInputElement | null): void => {
    inputRefs.current[index] = el;
  };

  if (isSuccess) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${colors.primary}26 0%, rgba(5, 9, 13, 0.84) 70%)`,
        }}
      >
        <motion.div
          initial={{ scale: 0.84, y: 18, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 20, stiffness: 260 }}
          className="relative w-full max-w-xs rounded-[28px] p-7 text-center shadow-2xl overflow-hidden"
          style={{
            background: `linear-gradient(165deg, ${colors.surface}ee 0%, ${colors.background}f5 100%)`,
            border: `1px solid ${colors.primary}55`,
          }}
        >
          <div className="relative w-20 h-20 mx-auto mb-4 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.16, 1] }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="w-16 h-16 rounded-2xl flex items-center justify-center border border-white/25"
              style={{
                background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
              }}
            >
              <svg viewBox="0 0 24 24" className="w-9 h-9 text-white" fill="none">
                <motion.path
                  d="M20 6L9 17l-5-5"
                  stroke="currentColor"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ delay: 0.12, duration: 0.35, ease: 'easeOut' }}
                />
              </svg>
            </motion.div>
          </div>
          <p className="text-lg font-extrabold" style={{ color: colors.text }}>
            ¡2FA verificado!
          </p>
          <p
            className="text-xs mt-1.5 flex items-center justify-center gap-1"
            style={{ color: colors.textSecondary }}
          >
            <Sparkles className="w-3.5 h-3.5" style={{ color: colors.primary }} />
            Preparando tu sesión...
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{
            background: `linear-gradient(135deg, ${colors.background}cc, ${colors.surface}99)`,
            backdropFilter: 'blur(8px)',
          }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="w-full max-w-5xl"
          >
            <div
              className="relative rounded-3xl shadow-2xl overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${colors.surface}cc, ${colors.surface}99)`,
                border: `1px solid ${colors.border}`,
                backdropFilter: 'blur(20px)',
              }}
            >
              <div
                className="relative p-4 border-b"
                style={{ borderColor: colors.border }}
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5" style={{ color: colors.primary }} />
                    <h2 className="text-lg font-bold" style={{ color: colors.text }}>
                      Verificación 2FA
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleBackClick}
                    className="p-1 rounded-lg hover:bg-white/10 transition"
                    aria-label="Cerrar"
                  >
                    <X className="w-5 h-5" style={{ color: colors.textSecondary }} />
                  </button>
                </div>
              </div>

              <div className="relative z-10 p-6 lg:p-8 max-h-[calc(100vh-120px)] overflow-y-auto">
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-center">
                  <div className="flex-1 text-center">
                    <div
                      className="relative rounded-2xl p-6 shadow-xl backdrop-blur-sm max-w-sm mx-auto"
                      style={{
                        backgroundColor: `${colors.surface}cc`,
                        border: `1px solid ${colors.border}`,
                      }}
                    >
                      <div className="flex justify-center mb-4">
                        {userAvatar && !avatarError ? (
                          <img
                            src={userAvatar}
                            alt={userFullName || email}
                            className="w-20 h-20 rounded-full object-cover border-2"
                            style={{ borderColor: colors.primary }}
                            onError={() => setAvatarError(true)}
                          />
                        ) : (
                          <div
                            className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold text-white"
                            style={{
                              background: getAvatarColor(userFullName || email),
                            }}
                          >
                            {userFullName ? getInitials(userFullName) : <User className="w-10 h-10" />}
                          </div>
                        )}
                      </div>
                      <h3 className="text-xl font-bold" style={{ color: colors.text }}>
                        {userFullName || email.split('@')[0]}
                      </h3>
                      <div className="flex items-center justify-center gap-1.5 mt-1 text-sm" style={{ color: colors.textSecondary }}>
                        <Lock size={14} style={{ color: colors.primary }} />
                        <span className="break-all">{email}</span>
                      </div>
                      <div className="flex justify-center gap-2 mt-3">
                        {isVerified && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-emerald-500/15 text-emerald-400">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Verificada
                          </span>
                        )}
                        {isAdmin && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-amber-500/15 text-amber-400">
                            <Crown className="w-3.5 h-3.5" />
                            Admin
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 w-full max-w-md">
                    <div
                      className="rounded-2xl shadow-xl p-6 lg:p-8 backdrop-blur-sm"
                      style={{
                        backgroundColor: `${colors.surface}cc`,
                        border: `1px solid ${colors.border}`,
                      }}
                    >
                      <div className="text-center mb-6">
                        <div
                          className="inline-flex items-center justify-center w-14 h-14 rounded-xl mb-3 shadow-lg"
                          style={{
                            background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                          }}
                        >
                          <Smartphone className="w-7 h-7 text-white" />
                        </div>
                        <h2 className="text-xl font-bold" style={{ color: colors.text }}>
                          Ingresa el código
                        </h2>
                        <p className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                          Código de 6 dígitos de Google Authenticator
                        </p>
                      </div>

                      <div className="flex justify-center gap-2 sm:gap-3 mb-6">
                        {code.map((digit, index) => (
                          <input
                            key={index}
                            ref={setInputRef(index)}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleCodeChange(index, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(index, e)}
                            onPaste={index === 0 ? handlePaste : undefined}
                            onFocus={() => setFocusedInput(index)}
                            onBlur={() => setFocusedInput(null)}
                            className="w-12 h-14 text-center text-2xl font-bold border-2 rounded-xl focus:outline-none"
                            style={{
                              backgroundColor: `${colors.background}cc`,
                              borderColor:
                                focusedInput === index || digit
                                  ? colors.primary
                                  : colors.border,
                              color: colors.text,
                            }}
                            disabled={loading}
                            aria-label={`Dígito ${index + 1}`}
                            placeholder="•"
                          />
                        ))}
                      </div>

                      {error && (
                        <div
                          className="rounded-xl p-3 mb-4 flex items-center gap-2 text-sm"
                          style={{
                            backgroundColor: `${colors.error}15`,
                            color: colors.error,
                          }}
                        >
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{error}</span>
                        </div>
                      )}

                      {attempts > 0 && attempts < 3 && (
                        <div
                          className="rounded-xl p-3 mb-4 flex items-center gap-2 text-sm"
                          style={{
                            backgroundColor: `${colors.warning}15`,
                            color: colors.warning,
                          }}
                        >
                          <Key className="w-4 h-4 shrink-0" />
                          <span>Intentos restantes: {3 - attempts} de 3</span>
                        </div>
                      )}

                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleVerify}
                        disabled={loading || getFullCode().length !== 6}
                        className="w-full text-white font-semibold py-3 rounded-xl disabled:opacity-50 flex items-center justify-center gap-2"
                        style={{
                          background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                        }}
                      >
                        {loading ? 'Verificando...' : 'Verificar y acceder'}
                        <CheckCircle size={18} />
                      </motion.button>

                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleBackClick}
                        disabled={loading}
                        className="w-full mt-3 py-2.5 rounded-xl font-medium flex items-center justify-center gap-2 text-sm"
                        style={{
                          border: `1px solid ${colors.border}`,
                          color: colors.textSecondary,
                        }}
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Volver al login
                      </motion.button>

                      <div className="mt-5 pt-4 border-t" style={{ borderColor: colors.border }}>
                        <details>
                          <summary
                            className="cursor-pointer text-xs text-center flex items-center justify-center gap-1"
                            style={{ color: colors.textSecondary }}
                          >
                            <HelpCircle size={13} style={{ color: colors.primary }} />
                            ¿Cómo obtener el código?
                          </summary>
                          <p className="mt-2 text-xs text-center" style={{ color: colors.textSecondary }}>
                            Abre Google Authenticator o Authy y escribe el código de 6 dígitos de Flutter Play.
                          </p>
                        </details>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default TwoFactorVerifyModal;