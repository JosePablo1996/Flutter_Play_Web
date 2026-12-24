// src/pages/SettingsPage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { profileApi } from '../services/api';
import { NeonButton } from '../components/UI/NeonButton';
import LogoutModal from '../components/UI/LogoutModal';
import UserProfileCard from '../components/Settings/UserProfileCard';
import ColorThemeModal from '../components/Settings/ColorThemeModal';
import PasskeySection from '../components/Security/PasskeySection';
import { TwoFactorSetupPage } from './TwoFactorSetup';
import { twoFactorService } from '../services/twoFactorService';
import type { User as UserType } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Moon,
  Sun,
  Bell,
  BellRing,
  DollarSign,
  Key,
  Shield,
  History,
  Info,
  Gift,
  HelpCircle,
  User,
  LogOut,
  AlertTriangle,
  Smartphone,
  Award,
  ChevronRight,
  Palette,
  Sparkles,
} from 'lucide-react';

// ============================================
// PALETA POR SECCIÓN
// ============================================

const SECTION_ACCENTS = {
  appearance: '#8B5CF6',
  notifications: '#F59E0B',
  security: '#10B981',
  about: '#0EA5E9',
  developer: '#EC4899',
} as const;

interface ViteEnvLike {
  DEV?: boolean;
  VITE_API_URL?: string;
}

type ExtendedUser = UserType & {
  email_verified?: boolean;
  is_verified?: boolean;
};

// ============================================
// COMPONENTES AUXILIARES CON LIQUID GLASS
// ============================================

interface SettingsSectionProps {
  title: string;
  icon: React.ReactNode;
  accentColor: string;
  children: React.ReactNode;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({
  title,
  icon,
  accentColor,
  children,
}) => {
  const { colors } = useTheme();

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mb-4 px-4"
    >
      <div className="flex items-center gap-2 mb-2 px-1">
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: accentColor }}
        />
        <span
          className="flex items-center justify-center"
          style={{ color: accentColor }}
        >
          {icon}
        </span>
        <h2
          className="text-[11px] tracking-wider font-bold uppercase"
          style={{ color: accentColor }}
        >
          {title}
        </h2>
        <div
          className="flex-1 h-px ml-1"
          style={{
            background: `linear-gradient(90deg, ${accentColor}45, transparent)`,
          }}
        />
      </div>

      <div
        className="rounded-2xl overflow-hidden transition-all duration-300 backdrop-blur-xl divide-y"
        style={{
          background: `linear-gradient(135deg, ${colors.surface}e0, ${colors.surface}b8)`,
          border: `1px solid ${accentColor}30`,
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14)',
        }}
      >
        {children}
      </div>
    </motion.section>
  );
};

interface SettingsItemProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  accentColor?: string;
  children?: React.ReactNode;
  onClick?: () => void;
  showArrow?: boolean;
  expandable?: boolean;
  isExpanded?: boolean;
  danger?: boolean;
}

const SettingsItem: React.FC<SettingsItemProps> = ({
  icon,
  title,
  subtitle,
  accentColor,
  children,
  onClick,
  showArrow = true,
  expandable = false,
  isExpanded = false,
  danger = false,
}) => {
  const { colors } = useTheme();
  const tone = danger ? colors.error : accentColor || colors.primary;

  return (
    <>
      <motion.div
        whileHover={onClick ? { backgroundColor: `${tone}0d` } : undefined}
        onClick={onClick}
        className={`flex items-center gap-3 px-4 py-2.5 transition-colors duration-200 ${
          onClick ? 'cursor-pointer' : ''
        } ${expandable && isExpanded ? 'border-b' : ''}`}
        style={{ borderColor: `${colors.border}80` }}
      >
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
          style={{
            backgroundColor: `${tone}1a`,
            borderColor: `${tone}35`,
          }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p
            className="font-medium text-sm truncate"
            style={{ color: danger ? colors.error : colors.text }}
          >
            {title}
          </p>
          <p
            className="text-xs truncate"
            style={{ color: colors.textSecondary }}
          >
            {subtitle}
          </p>
        </div>
        {children}
        {showArrow && !children && !danger && onClick && (
          <ChevronRight
            className="w-4 h-4 shrink-0"
            style={{ color: colors.textSecondary }}
          />
        )}
      </motion.div>

      {expandable && isExpanded && children && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className="border-b last:border-b-0"
          style={{ borderColor: `${colors.border}80` }}
        >
          {children}
        </motion.div>
      )}
    </>
  );
};

interface SwitchToggleProps {
  value: boolean;
  accentColor?: string;
  onToggle: (value: boolean) => void;
}

const SwitchToggle: React.FC<SwitchToggleProps> = ({
  value,
  accentColor,
  onToggle,
}) => {
  const { colors } = useTheme();
  const activeColor = accentColor || colors.primary;

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      onClick={(e) => {
        e.stopPropagation();
        onToggle(!value);
      }}
      className="w-12 h-6 rounded-full transition-all duration-300 shrink-0"
      style={{
        backgroundColor: value ? activeColor : 'rgba(148, 163, 184, 0.35)',
        boxShadow: value ? `0 0 10px ${activeColor}4d` : 'none',
      }}
      aria-label={value ? 'Desactivar' : 'Activar'}
      title={value ? 'Desactivar' : 'Activar'}
    >
      <motion.div
        animate={{ x: value ? 24 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="w-5 h-5 rounded-full bg-white shadow-md"
      />
    </motion.button>
  );
};

interface ThemeToggleProps {
  isDark: boolean;
  accentColor?: string;
  onToggle: () => void;
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({
  isDark,
  accentColor,
  onToggle,
}) => {
  const { colors } = useTheme();
  const tone = accentColor || colors.primary;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className="w-20 h-9 rounded-full relative overflow-hidden hover:scale-105 active:scale-95 transition-transform duration-300 shrink-0 border"
      style={{
        backgroundColor: `${tone}22`,
        borderColor: `${tone}45`,
      }}
      aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    >
      <div
        className={`absolute top-0.5 w-8 h-8 rounded-full transition-all duration-300 flex items-center justify-center ${
          isDark ? 'translate-x-10' : 'translate-x-0.5'
        }`}
        style={{
          background: isDark
            ? 'linear-gradient(135deg, #6366F1, #8B5CF6)'
            : 'linear-gradient(135deg, #F59E0B, #EA580C)',
        }}
      >
        {isDark ? (
          <Moon className="w-4 h-4 text-white" />
        ) : (
          <Sun className="w-4 h-4 text-white" />
        )}
      </div>
    </button>
  );
};

// ============================================
// MODAL DE CAMBIO DE CONTRASEÑA
// ============================================

interface PasswordResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
}

const PasswordResetModal: React.FC<PasswordResetModalProps> = ({
  isOpen,
  onClose,
  email,
}) => {
  const navigate = useNavigate();
  const { colors } = useTheme();

  if (!isOpen) return null;

  const handleReset = () => {
    onClose();
    window.setTimeout(() => {
      navigate('/reset-password');
    }, 100);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        className="relative rounded-2xl w-full max-w-sm shadow-2xl backdrop-blur-xl"
        style={{
          background: `linear-gradient(135deg, ${colors.surface}ee, ${colors.surface}cc)`,
          border: `1px solid ${colors.border}`,
        }}
      >
        <div className="p-6 text-center">
          <div
            className="w-14 h-14 mx-auto mb-3 rounded-full flex items-center justify-center"
            style={{ backgroundColor: `${colors.error}20` }}
          >
            <Key className="w-7 h-7" style={{ color: colors.error }} />
          </div>
          <h2 className="text-lg font-bold mb-1.5" style={{ color: colors.text }}>
            ¿Olvidaste tu contraseña?
          </h2>
          <p className="text-sm" style={{ color: colors.textSecondary }}>
            Te ayudaremos a restablecer tu contraseña mediante un código de
            verificación OTP.
          </p>
          <p className="text-xs mt-3" style={{ color: colors.textSecondary }}>
            Se enviará un código de 6 dígitos a{' '}
            <span style={{ color: colors.primary }}>{email}</span>
          </p>
        </div>
        <div
          className="p-4 border-t flex gap-3"
          style={{ borderColor: colors.border }}
        >
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 rounded-xl transition-colors text-sm font-medium"
            style={{
              backgroundColor: `${colors.text}10`,
              color: colors.textSecondary,
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex-1 px-4 py-2 rounded-xl transition-colors text-sm font-medium"
            style={{
              backgroundColor: `${colors.primary}20`,
              color: colors.primary,
            }}
          >
            Restablecer
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { mode, toggleMode, colors, color } = useTheme();
  const [profile, setProfile] = useState<ExtendedUser | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [budgetAlertsEnabled, setBudgetAlertsEnabled] = useState(true);
  const [showPasswordDropdown, setShowPasswordDropdown] = useState(false);
  const [show2FADropdown, setShow2FADropdown] = useState(false);
  const [showColorModal, setShowColorModal] = useState(false);
  const [show2FASetup, setShow2FASetup] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showPasswordResetModal, setShowPasswordResetModal] = useState(false);

  const metaEnv = (
    import.meta as ImportMeta & { env?: ViteEnvLike }
  ).env;
  const isDevelopment = Boolean(metaEnv?.DEV);
  const authUser = user as ExtendedUser | null;
  const userRole = profile?.role || user?.role || 'user';
  const isAdmin = userRole === 'admin';
  const isVerified = Boolean(
    profile?.email_verified ??
      profile?.is_verified ??
      authUser?.email_verified ??
      authUser?.is_verified ??
      Boolean(user?.email || profile?.email)
  );

  const getCurrentColorName = () => {
    switch (color) {
      case 'neon':
        return 'Neon (Verde/Azul)';
      case 'blue':
        return 'Azul';
      case 'purple':
        return 'Púrpura';
      case 'green':
        return 'Verde';
      case 'red':
        return 'Rojo';
      case 'orange':
        return 'Naranja';
      case 'pink':
        return 'Rosa';
      case 'cyan':
        return 'Cian';
      case 'yellow':
        return 'Amarillo';
      case 'teal':
        return 'Verde azulado';
      case 'indigo':
        return 'Índigo';
      case 'brown':
        return 'Marrón';
      default:
        return 'Neon (Verde/Azul)';
    }
  };

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await profileApi.get();
        if (active) {
          setProfile(response.data as ExtendedUser);
        }
      } catch (error) {
        console.error('Error loading profile in settings:', error);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const check2FAStatus = async () => {
      try {
        const data = await twoFactorService.getStatus();
        if (active) {
          setTwoFactorEnabled(data.enabled);
        }
      } catch (error) {
        console.error('Error checking 2FA status:', error);
      }
    };
    check2FAStatus();
    return () => {
      active = false;
    };
  }, []);

  const getUserEmail = () => user?.email || profile?.email || 'usuario@email.com';

  const getUserName = () =>
    profile?.full_name ||
    user?.full_name ||
    user?.email?.split('@')[0] ||
    'Usuario';

  const getInitials = () => getUserName().charAt(0).toUpperCase();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setShowLogoutModal(false);
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Error during logout:', error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleDisable2FA = async () => {
    if (!window.confirm('¿Estás seguro? Desactivar 2FA hará tu cuenta menos segura.')) {
      return;
    }

    try {
      await twoFactorService.disable();
      setTwoFactorEnabled(false);
      alert('2FA desactivado correctamente');
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      alert('Error al desactivar 2FA');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="min-h-screen pb-8 transition-colors duration-300"
      style={{ backgroundColor: colors.background }}
    >
      {/* Header con efecto Liquid Glass */}
      <div
        className="sticky top-0 z-10 backdrop-blur-xl border-b px-4 py-4 transition-colors duration-300"
        style={{
          background: `linear-gradient(135deg, ${colors.surface}dc, ${colors.surface}b0)`,
          borderColor: colors.border,
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.12)',
        }}
      >
        <div className="max-w-4xl mx-auto">
          <h1
            className="text-xl sm:text-2xl font-bold flex items-center gap-2"
            style={{ color: colors.text }}
          >
            <Sparkles className="w-5 h-5" style={{ color: colors.primary }} />
            Configuración
          </h1>
        </div>
      </div>

      <div className="max-w-4xl mx-auto">
        {/* Tarjeta de perfil de usuario */}
        <div className="px-4 mt-4 mb-2">
          <UserProfileCard onNavigateToProfile={() => navigate('/profile')} />
        </div>

        {/* Sección Apariencia */}
        <SettingsSection
          title="Apariencia"
          accentColor={SECTION_ACCENTS.appearance}
          icon={<Palette className="w-3.5 h-3.5" />}
        >
          <SettingsItem
            icon={
              mode === 'dark' ? (
                <Moon
                  className="w-4 h-4"
                  style={{ color: SECTION_ACCENTS.appearance }}
                />
              ) : (
                <Sun
                  className="w-4 h-4"
                  style={{ color: SECTION_ACCENTS.appearance }}
                />
              )
            }
            accentColor={SECTION_ACCENTS.appearance}
            title="Modo oscuro"
            subtitle="Cambiar entre tema claro y oscuro"
            showArrow={false}
          >
            <ThemeToggle
              isDark={mode === 'dark'}
              accentColor={SECTION_ACCENTS.appearance}
              onToggle={toggleMode}
            />
          </SettingsItem>

          <SettingsItem
            icon={
              <Palette
                className="w-4 h-4"
                style={{ color: SECTION_ACCENTS.appearance }}
              />
            }
            accentColor={SECTION_ACCENTS.appearance}
            title="Color de tema"
            subtitle={getCurrentColorName()}
            onClick={() => setShowColorModal(true)}
            showArrow
          />
        </SettingsSection>

        {/* Sección Notificaciones */}
        <SettingsSection
          title="Notificaciones"
          accentColor={SECTION_ACCENTS.notifications}
          icon={<Bell className="w-3.5 h-3.5" />}
        >
          <SettingsItem
            icon={
              notificationsEnabled ? (
                <BellRing
                  className="w-4 h-4"
                  style={{ color: SECTION_ACCENTS.notifications }}
                />
              ) : (
                <Bell
                  className="w-4 h-4"
                  style={{ color: colors.textSecondary }}
                />
              )
            }
            accentColor={SECTION_ACCENTS.notifications}
            title="Notificaciones push"
            subtitle="Recibir alertas sobre tus movimientos"
            showArrow={false}
          >
            <SwitchToggle
              value={notificationsEnabled}
              accentColor={SECTION_ACCENTS.notifications}
              onToggle={setNotificationsEnabled}
            />
          </SettingsItem>

          <SettingsItem
            icon={
              <DollarSign
                className="w-4 h-4"
                style={{ color: SECTION_ACCENTS.notifications }}
              />
            }
            accentColor={SECTION_ACCENTS.notifications}
            title="Alertas de presupuesto"
            subtitle="Notificar cuando te acerques al límite"
            showArrow={false}
          >
            <SwitchToggle
              value={budgetAlertsEnabled}
              accentColor={SECTION_ACCENTS.notifications}
              onToggle={setBudgetAlertsEnabled}
            />
          </SettingsItem>
        </SettingsSection>

        {/* Sección Seguridad */}
        <SettingsSection
          title="Seguridad"
          accentColor={SECTION_ACCENTS.security}
          icon={<Shield className="w-3.5 h-3.5" />}
        >
          <SettingsItem
            icon={
              <Key
                className="w-4 h-4"
                style={{ color: SECTION_ACCENTS.security }}
              />
            }
            accentColor={SECTION_ACCENTS.security}
            title="Cambiar contraseña"
            subtitle="Restablece tu contraseña con verificación OTP"
            onClick={() => setShowPasswordDropdown((prev) => !prev)}
            expandable
            isExpanded={showPasswordDropdown}
          />
          {showPasswordDropdown && (
            <div className="px-4 py-3">
              <div
                className="rounded-xl p-3.5 backdrop-blur-sm"
                style={{
                  backgroundColor: `${colors.background}cc`,
                  border: `1px solid ${colors.border}`,
                }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle
                    className="w-4 h-4 shrink-0"
                    style={{ color: colors.warning }}
                  />
                  <p className="text-xs" style={{ color: colors.textSecondary }}>
                    Recibirás un código de verificación (OTP) a tu correo
                    electrónico
                  </p>
                </div>
                <NeonButton
                  onClick={() => setShowPasswordResetModal(true)}
                  variant="primary"
                  fullWidth
                >
                  Restablecer contraseña con OTP
                </NeonButton>
                <p
                  className="text-xs text-center mt-2"
                  style={{ color: colors.textSecondary }}
                >
                  Se enviará a {getUserEmail()}
                </p>
              </div>
            </div>
          )}

          <SettingsItem
            icon={
              <Shield
                className="w-4 h-4"
                style={{ color: SECTION_ACCENTS.security }}
              />
            }
            accentColor={SECTION_ACCENTS.security}
            title="Autenticación en Dos Pasos (2FA)"
            subtitle={
              twoFactorEnabled
                ? 'Protección activada'
                : 'Añade capa extra de seguridad'
            }
            onClick={() => setShow2FADropdown((prev) => !prev)}
            expandable
            isExpanded={show2FADropdown}
          >
            {twoFactorEnabled && (
              <span
                className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{
                  backgroundColor: `${SECTION_ACCENTS.security}22`,
                  color: SECTION_ACCENTS.security,
                }}
              >
                Activado
              </span>
            )}
          </SettingsItem>
          {show2FADropdown && (
            <div className="px-4 py-3">
              <div
                className="rounded-xl p-3.5 backdrop-blur-sm"
                style={{
                  backgroundColor: `${colors.background}cc`,
                  border: `1px solid ${colors.border}`,
                }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Smartphone
                    className="w-4 h-4 shrink-0"
                    style={{ color: SECTION_ACCENTS.security }}
                  />
                  <p className="text-xs" style={{ color: colors.textSecondary }}>
                    {twoFactorEnabled
                      ? 'Tu cuenta está protegida con autenticación de dos factores'
                      : 'Protege tu cuenta con un segundo factor de autenticación'}
                  </p>
                </div>
                {!twoFactorEnabled ? (
                  <NeonButton
                    onClick={() => setShow2FASetup(true)}
                    variant="secondary"
                    fullWidth
                  >
                    Configurar 2FA
                  </NeonButton>
                ) : (
                  <button
                    type="button"
                    onClick={handleDisable2FA}
                    className="w-full px-4 py-2 rounded-xl transition-colors text-sm font-medium"
                    style={{
                      border: `1px solid ${colors.error}35`,
                      color: colors.error,
                    }}
                  >
                    Desactivar 2FA
                  </button>
                )}
              </div>
            </div>
          )}

          {isDevelopment && <PasskeySection />}

          <SettingsItem
            icon={
              <History
                className="w-4 h-4"
                style={{ color: SECTION_ACCENTS.security }}
              />
            }
            accentColor={SECTION_ACCENTS.security}
            title="Historial de accesos"
            subtitle="Revisa todos los inicios de sesión en tu cuenta"
            onClick={() => navigate('/access-history')}
            showArrow
          />
        </SettingsSection>

        {/* Sección Acerca de */}
        <SettingsSection
          title="Acerca de"
          accentColor={SECTION_ACCENTS.about}
          icon={<Info className="w-3.5 h-3.5" />}
        >
          <SettingsItem
            icon={
              <Award
                className="w-4 h-4"
                style={{ color: SECTION_ACCENTS.about }}
              />
            }
            accentColor={SECTION_ACCENTS.about}
            title="Versión"
            subtitle="Flutter Play v2.6.0"
            showArrow={false}
          />
          <SettingsItem
            icon={
              <Gift
                className="w-4 h-4"
                style={{ color: SECTION_ACCENTS.about }}
              />
            }
            accentColor={SECTION_ACCENTS.about}
            title="Registro de cambios"
            subtitle="Ver todas las novedades"
            onClick={() => navigate('/changelog')}
          />
          <SettingsItem
            icon={
              <HelpCircle
                className="w-4 h-4"
                style={{ color: SECTION_ACCENTS.about }}
              />
            }
            accentColor={SECTION_ACCENTS.about}
            title="Centro de ayuda"
            subtitle="Preguntas frecuentes y soporte"
            onClick={() => navigate('/help')}
          />
        </SettingsSection>

        {/* Sección Información del desarrollador */}
        <SettingsSection
          title="Información del desarrollador"
          accentColor={SECTION_ACCENTS.developer}
          icon={<User className="w-3.5 h-3.5" />}
        >
          <div className="p-4 text-center">
            <p className="text-xs mb-1" style={{ color: colors.textSecondary }}>
              Desarrollado con ❤️ por
            </p>
            <p
              className="font-bold text-base bg-clip-text text-transparent"
              style={{
                backgroundImage: `linear-gradient(135deg, ${SECTION_ACCENTS.developer}, ${colors.primary})`,
              }}
            >
              José Pablo Miranda Quintanilla
            </p>
          </div>
        </SettingsSection>

        {/* Botón de cerrar sesión */}
        <div className="px-4 pb-6 mt-3">
          <div
            className="rounded-2xl overflow-hidden transition-all duration-300 backdrop-blur-xl"
            style={{
              background: `linear-gradient(135deg, ${colors.surface}e0, ${colors.surface}b8)`,
              border: `1px solid ${colors.error}35`,
            }}
          >
            <motion.button
              type="button"
              whileHover={{ backgroundColor: `${colors.error}18` }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setShowLogoutModal(true)}
              disabled={isLoggingOut}
              className="w-full flex items-center gap-3 px-4 py-3.5 transition-all duration-300"
              style={{ backgroundColor: `${colors.error}0c` }}
            >
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${colors.error}22` }}
              >
                <LogOut className="w-4 h-4" style={{ color: colors.error }} />
              </div>
              <span
                className="font-medium text-sm flex-1 text-left"
                style={{ color: colors.error }}
              >
                {isLoggingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
              </span>
              <ChevronRight
                className="w-4 h-4"
                style={{ color: colors.error }}
              />
            </motion.button>
          </div>
        </div>
      </div>

      {/* MODALES */}
      <AnimatePresence>
        <ColorThemeModal
          isOpen={showColorModal}
          onClose={() => setShowColorModal(false)}
        />

        <PasswordResetModal
          isOpen={showPasswordResetModal}
          onClose={() => setShowPasswordResetModal(false)}
          email={getUserEmail()}
        />
      </AnimatePresence>

      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
        isLoading={isLoggingOut}
        userName={getUserName()}
        userEmail={getUserEmail()}
        avatarUrl={profile?.avatar_url ?? null}
        initials={getInitials()}
        isVerified={isVerified}
        isAdmin={isAdmin}
      />

      <TwoFactorSetupPage
        isOpen={show2FASetup}
        onClose={() => setShow2FASetup(false)}
        onComplete={() => {
          setTwoFactorEnabled(true);
          setShow2FASetup(false);
        }}
      />
    </motion.div>
  );
}