import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { NeonButton } from '../../components/UI/NeonButton';
import { NeonInput } from '../../components/UI/NeonInput';
import { motion } from 'framer-motion';
import {
  User,
  Mail,
  IdCard,
  Building2,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  Landmark,
  PiggyBank,
  ArrowRight,
  Shield,
  Sparkles,
} from 'lucide-react';

interface RegisterFormData {
  email: string;
  password: string;
  confirmPassword: string;
  full_name: string;
  student_id: string;
  university: string;
}

interface RegisterErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
  full_name?: string;
  student_id?: string;
  university?: string;
  general?: string;
}

interface ApiError {
  response?: {
    data?: {
      detail?: string;
    };
  };
  message?: string;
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
    <div className="mt-2.5 space-y-2">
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
        style={{ backgroundColor: colors.border }}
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

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { colors } = useTheme();
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [formData, setFormData] = useState<RegisterFormData>({
    email: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    student_id: '',
    university: '',
  });
  const [errors, setErrors] = useState<RegisterErrors>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof RegisterErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const validate = (): boolean => {
    const newErrors: RegisterErrors = {};

    if (!formData.email) {
      newErrors.email = 'El email es requerido';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    if (!formData.password) {
      newErrors.password = 'La contraseña es requerida';
    } else if (formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }

    if (!formData.full_name) {
      newErrors.full_name = 'El nombre completo es requerido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getErrorMessage = (error: unknown): string => {
    if (error && typeof error === 'object' && 'response' in error) {
      const apiError = error as ApiError;
      if (apiError.response?.data?.detail) {
        return apiError.response.data.detail;
      }
    }
    if (error instanceof Error) {
      return error.message;
    }
    return 'Error al registrar usuario';
  };

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await register({
        email: formData.email,
        password: formData.password,
        full_name: formData.full_name,
        student_id: formData.student_id || undefined,
        university: formData.university || undefined,
      });
      navigate('/dashboard', { replace: true });
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      setErrors({ general: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const passwordsMatch =
    formData.confirmPassword.length > 0 &&
    formData.password === formData.confirmPassword &&
    formData.password.length > 0;

  return (
    <div
      className="relative min-h-screen flex items-center justify-center p-4 py-8 md:py-10 overflow-hidden"
      style={{
        background: `radial-gradient(circle at 18% 20%, ${colors.primary}18 0%, ${colors.background} 52%, #05090d 100%)`,
      }}
    >
      {/* Destellos ambientales */}
      <div
        className="absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ backgroundColor: colors.primary }}
      />
      <div
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-15 pointer-events-none"
        style={{ backgroundColor: colors.secondary }}
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-6xl"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-stretch">
          {/* Columna izquierda - Marca y beneficios */}
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.12, duration: 0.45 }}
            className="hidden lg:flex lg:col-span-5 flex-col justify-center items-center p-8 rounded-3xl backdrop-blur-xl text-center relative overflow-hidden"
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

            <div className="space-y-4 text-left w-full">
              <div
                className="flex items-start gap-3.5 p-3.5 rounded-2xl border"
                style={{
                  backgroundColor: `${colors.background}80`,
                  borderColor: `${colors.border}80`,
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${colors.primary}22` }}
                >
                  <Shield
                    className="w-5 h-5"
                    style={{ color: colors.primary }}
                  />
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
                    Tus datos financieros protegidos en todo momento
                  </p>
                </div>
              </div>

              <div
                className="flex items-start gap-3.5 p-3.5 rounded-2xl border"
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
                    Gestiona gastos, metas y presupuestos con claridad
                  </p>
                </div>
              </div>

              <div
                className="flex items-start gap-3.5 p-3.5 rounded-2xl border"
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

          {/* Columna derecha - Formulario de registro */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.18, duration: 0.45 }}
            className="lg:col-span-7 flex items-center justify-center"
          >
            <div
              className="w-full rounded-3xl p-6 md:p-8 backdrop-blur-xl"
              style={{
                background: `linear-gradient(180deg, ${colors.surface}ee 0%, ${colors.surface}cc 100%)`,
                border: `1px solid ${colors.border}`,
                boxShadow: '0 24px 48px rgba(0, 0, 0, 0.28)',
              }}
            >
              {/* Encabezado móvil */}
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

              {/* Encabezado escritorio */}
              <div className="hidden lg:block text-center mb-6">
                <h2
                  className="text-2xl font-bold tracking-tight"
                  style={{ color: colors.text }}
                >
                  Crear cuenta
                </h2>
                <p
                  className="text-sm mt-1"
                  style={{ color: colors.textSecondary }}
                >
                  Comienza a gestionar tus finanzas
                </p>
              </div>

              {errors.general && (
                <div
                  className="mb-4 p-3 rounded-xl text-sm text-center flex items-center justify-center gap-2"
                  style={{
                    backgroundColor: `${colors.error}16`,
                    border: `1px solid ${colors.error}38`,
                    color: colors.error,
                  }}
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errors.general}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <NeonInput
                    label="Nombre Completo"
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleChange}
                    placeholder="Juan Pérez"
                    error={errors.full_name}
                    required
                    icon={<User className="w-5 h-5" />}
                  />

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

                  <NeonInput
                    label="ID de Estudiante (opcional)"
                    type="text"
                    name="student_id"
                    value={formData.student_id}
                    onChange={handleChange}
                    placeholder="Ej: 20240001"
                    icon={<IdCard className="w-5 h-5" />}
                  />

                  <NeonInput
                    label="Universidad (opcional)"
                    type="text"
                    name="university"
                    value={formData.university}
                    onChange={handleChange}
                    placeholder="Ej: Universidad Nacional"
                    icon={<Building2 className="w-5 h-5" />}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                      <p
                        className="text-xs mt-1"
                        style={{ color: colors.error }}
                      >
                        {errors.password}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      className="block text-sm mb-1.5"
                      style={{ color: colors.textSecondary }}
                    >
                      Confirmar Contraseña *
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className="w-full rounded-xl px-4 py-3 focus:outline-none transition-all pr-12"
                        style={{
                          backgroundColor: `${colors.background}cc`,
                          border: `1px solid ${
                            errors.confirmPassword ? colors.error : colors.border
                          }`,
                          color: colors.text,
                        }}
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors p-1 rounded-lg hover:bg-white/5"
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
                    {errors.confirmPassword && (
                      <p
                        className="text-xs mt-1"
                        style={{ color: colors.error }}
                      >
                        {errors.confirmPassword}
                      </p>
                    )}
                    {passwordsMatch && (
                      <p
                        className="text-xs mt-1 flex items-center gap-1"
                        style={{ color: colors.success }}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Las contraseñas coinciden
                      </p>
                    )}
                  </div>
                </div>

                <StrengthBar password={formData.password} />

                <div className="pt-1">
                  <NeonButton
                    type="submit"
                    loading={loading}
                    fullWidth
                    variant="primary"
                  >
                    Crear Cuenta
                  </NeonButton>
                </div>
              </form>

              <div className="mt-5 text-center">
                <p
                  className="text-sm flex items-center justify-center gap-1"
                  style={{ color: colors.textSecondary }}
                >
                  ¿Ya tienes cuenta?{' '}
                  <Link
                    to="/login"
                    className="font-semibold hover:underline inline-flex items-center gap-1 transition-colors"
                    style={{ color: colors.primary }}
                  >
                    Inicia Sesión aquí
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}