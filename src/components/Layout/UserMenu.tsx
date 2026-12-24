import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { profileApi } from '../../services/api';
import LogoutModal from '../UI/LogoutModal';
import { motion, AnimatePresence } from 'framer-motion';
import type { User as UserType } from '../../types';
import {
  UserIcon,
  Settings,
  Lock,
  LogOut,
  ChevronDown,
  Moon,
  Sun,
  Crown,
  Sparkles,
  BadgeCheck,
  Mail,
} from 'lucide-react';

const VERIFIED_BLUE = '#3B82F6';
const ADMIN_GOLD = '#F59E0B';
const SETTINGS_ACCENT = '#F97316';
const SECURITY_ACCENT = '#EF4444';

export default function UserMenu() {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const { mode, toggleMode, colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [profile, setProfile] = useState<UserType | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const userRole = profile?.role || user?.role || 'user';
  const isAdmin = userRole === 'admin';
  const isVerified = Boolean(
    (profile as (UserType & { email_verified?: boolean; is_verified?: boolean }) | null)
      ?.email_verified ??
      (profile as (UserType & { is_verified?: boolean }) | null)?.is_verified ??
      user?.email !== undefined
  );

  // Cargar perfil para obtener el avatar y rol actualizados
  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await profileApi.get();
        if (active) {
          setProfile(response.data);
          setAvatarError(false);
        }
      } catch (error) {
        console.error('Error loading profile for avatar:', error);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Calcular posición del menú cuando se abre
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setMenuPosition({
        top: rect.bottom + 8,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    }
  }, [isOpen]);

  // Cerrar el menú al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const handleNavigate = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  const getInitials = (): string => {
    const name =
      profile?.full_name || user?.full_name || user?.email?.split('@')[0] || 'U';
    return name.charAt(0).toUpperCase();
  };

  const getUserName = (): string => {
    return (
      profile?.full_name || user?.full_name || user?.email?.split('@')[0] || 'Usuario'
    );
  };

  const getUserEmail = (): string => {
    return user?.email || 'usuario@email.com';
  };

  const avatarUrl =
    profile?.avatar_url && !avatarError ? profile.avatar_url : null;
  const userName = getUserName();
  const userEmail = getUserEmail();
  const accentRing = isAdmin ? ADMIN_GOLD : colors.primary;

  return (
    <>
      <div className="relative" ref={menuRef}>
        {/* Botón superior */}
        <button
          type="button"
          ref={buttonRef}
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex items-center gap-2.5 px-2 py-1 rounded-full transition-colors focus:outline-none group"
          style={{
            backgroundColor: isOpen ? `${colors.surface}cc` : 'transparent',
            border: `1px solid ${isOpen ? `${accentRing}55` : 'transparent'}`,
          }}
          aria-label="Menú de usuario"
        >
          <div className="relative">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 overflow-hidden shadow-md"
              style={{
                background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                boxShadow: isOpen ? `0 0 0 2px ${accentRing}66` : 'none',
              }}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Avatar"
                  decoding="async"
                  className="w-full h-full object-cover object-[50%_20%]"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <span className="text-white font-bold text-sm">
                  {getInitials()}
                </span>
              )}
            </div>

            {isVerified && (
              <div
                className="absolute -bottom-1 -left-1 w-4 h-4 rounded-full flex items-center justify-center border shadow-sm"
                style={{
                  background: `linear-gradient(135deg, #60A5FA, ${VERIFIED_BLUE})`,
                  borderColor: colors.surface,
                }}
                title="Cuenta verificada"
              >
                <BadgeCheck className="w-2.5 h-2.5 text-white" />
              </div>
            )}

            {isAdmin && (
              <div
                className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border shadow-sm"
                style={{
                  background: `linear-gradient(135deg, #FBBF24, ${ADMIN_GOLD})`,
                  borderColor: colors.surface,
                }}
                title="Administrador"
              >
                <Crown className="w-2.5 h-2.5 text-slate-950" />
              </div>
            )}
          </div>

          <span
            className="hidden md:block text-sm font-medium max-w-[140px] truncate"
            style={{ color: colors.text }}
          >
            {userName}
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-300 hidden md:block ${
              isOpen ? 'rotate-180' : ''
            }`}
            style={{ color: colors.textSecondary }}
          />
        </button>

        {/* Menú desplegable */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="fixed z-[1000]"
              style={{
                top: menuPosition.top,
                right: menuPosition.right,
                width: '312px',
                maxWidth: 'calc(100vw - 24px)',
                maxHeight: 'calc(100vh - 96px)',
                overflowY: 'auto',
              }}
            >
              <div
                className="rounded-3xl shadow-2xl overflow-hidden backdrop-blur-xl"
                style={{
                  background: `linear-gradient(180deg, ${colors.surface}f5 0%, ${colors.background}f8 100%)`,
                  border: `1px solid ${accentRing}48`,
                  boxShadow: '0 24px 48px rgba(0, 0, 0, 0.42)',
                }}
              >
                {/* Header panorámico centrado */}
                <div
                  className="px-6 py-6 border-b relative overflow-hidden"
                  style={{
                    background: `radial-gradient(circle at 50% 0%, ${accentRing}24, transparent 72%)`,
                    borderColor: `${colors.border}aa`,
                  }}
                >
                  <div className="flex flex-col items-center text-center relative z-10">
                    <div className="relative mb-3.5">
                      <div
                        className="absolute -inset-1.5 rounded-full blur-md opacity-45"
                        style={{
                          background: isAdmin
                            ? `linear-gradient(135deg, #FBBF24, ${ADMIN_GOLD})`
                            : `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                        }}
                      />
                      <div
                        className="relative w-20 h-20 rounded-full flex items-center justify-center shadow-xl overflow-hidden border-2"
                        style={{
                          background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                          borderColor: accentRing,
                        }}
                      >
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt="Avatar"
                            decoding="async"
                            className="w-full h-full object-cover object-[50%_20%]"
                            onError={() => setAvatarError(true)}
                          />
                        ) : (
                          <span className="text-white font-bold text-3xl">
                            {getInitials()}
                          </span>
                        )}
                      </div>

                      {isVerified && (
                        <div
                          className="absolute -bottom-1 -left-1 w-6 h-6 rounded-full flex items-center justify-center border-2 shadow-lg"
                          style={{
                            background: `linear-gradient(135deg, #60A5FA, ${VERIFIED_BLUE})`,
                            borderColor: colors.surface,
                            boxShadow: '0 6px 14px rgba(59, 130, 246, 0.45)',
                          }}
                          title="Cuenta verificada"
                        >
                          <BadgeCheck className="w-3.5 h-3.5 text-white" />
                        </div>
                      )}

                      {isAdmin && (
                        <div
                          className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center border-2 shadow-lg"
                          style={{
                            background: `linear-gradient(135deg, #FBBF24, ${ADMIN_GOLD})`,
                            borderColor: colors.surface,
                            boxShadow: '0 6px 14px rgba(245, 158, 11, 0.45)',
                          }}
                          title="Administrador"
                        >
                          <Crown className="w-3.5 h-3.5 text-slate-950" />
                        </div>
                      )}
                    </div>

                    <h3
                      className="font-bold text-lg tracking-tight truncate max-w-full"
                      style={{ color: colors.text }}
                    >
                      {userName}
                    </h3>

                    <div
                      className="flex items-center justify-center gap-1.5 mt-1 max-w-full"
                      style={{ color: colors.textSecondary }}
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <p className="text-xs truncate">{userEmail}</p>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-wrap justify-center gap-2 mt-3.5">
                      {isVerified && (
                        <div
                          className="flex items-center gap-1.5 px-3 py-1 rounded-full border"
                          style={{
                            backgroundColor: 'rgba(59, 130, 246, 0.14)',
                            borderColor: 'rgba(59, 130, 246, 0.42)',
                          }}
                        >
                          <BadgeCheck className="w-3.5 h-3.5 text-blue-400" />
                          <span className="text-[11px] font-semibold text-blue-300">
                            Verificada
                          </span>
                        </div>
                      )}

                      {isAdmin && (
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-500/45 shadow-sm">
                          <Crown className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-[11px] font-bold bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent">
                            Administrador
                          </span>
                          <Sparkles className="w-2.5 h-2.5 text-yellow-300" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Cuerpo del menú */}
                <div className="p-3.5 space-y-2">
                  {/* Switch de tema */}
                  <div
                    className="flex items-center justify-between px-4 py-3 rounded-2xl border"
                    style={{
                      backgroundColor: `${colors.surface}99`,
                      borderColor: `${colors.border}80`,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${colors.primary}1c` }}
                      >
                        {mode === 'dark' ? (
                          <Moon
                            className="w-4 h-4"
                            style={{ color: colors.primary }}
                          />
                        ) : (
                          <Sun
                            className="w-4 h-4"
                            style={{ color: colors.primary }}
                          />
                        )}
                      </div>
                      <span
                        className="text-sm font-medium"
                        style={{ color: colors.text }}
                      >
                        Modo {mode === 'dark' ? 'Oscuro' : 'Claro'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={toggleMode}
                      aria-label="Cambiar tema"
                      className="w-12 h-6 rounded-full transition-all duration-300 relative"
                      style={{
                        backgroundColor:
                          mode === 'dark'
                            ? colors.primary
                            : 'rgba(148, 163, 184, 0.35)',
                        boxShadow:
                          mode === 'dark'
                            ? `0 0 12px ${colors.primary}55`
                            : 'none',
                      }}
                    >
                      <motion.div
                        animate={{ x: mode === 'dark' ? 24 : 2 }}
                        transition={{
                          type: 'spring',
                          stiffness: 500,
                          damping: 30,
                        }}
                        className="w-5 h-5 rounded-full bg-white shadow-md"
                      />
                    </button>
                  </div>

                  {/* Opciones */}
                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    onClick={() => handleNavigate('/profile')}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl border transition-colors"
                    style={{
                      backgroundColor: 'transparent',
                      borderColor: 'transparent',
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${colors.primary}1e` }}
                    >
                      <UserIcon
                        className="w-4 h-4"
                        style={{ color: colors.primary }}
                      />
                    </div>
                    <span
                      className="font-medium text-sm flex-1 text-left"
                      style={{ color: colors.text }}
                    >
                      Mi Perfil
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    onClick={() => handleNavigate('/settings')}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl border transition-colors"
                    style={{
                      backgroundColor: 'transparent',
                      borderColor: 'transparent',
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${SETTINGS_ACCENT}1e` }}
                    >
                      <Settings
                        className="w-4 h-4"
                        style={{ color: SETTINGS_ACCENT }}
                      />
                    </div>
                    <span
                      className="font-medium text-sm flex-1 text-left"
                      style={{ color: colors.text }}
                    >
                      Configuración
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    onClick={() => handleNavigate('/security')}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl border transition-colors"
                    style={{
                      backgroundColor: 'transparent',
                      borderColor: 'transparent',
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${SECURITY_ACCENT}1e` }}
                    >
                      <Lock
                        className="w-4 h-4"
                        style={{ color: SECURITY_ACCENT }}
                      />
                    </div>
                    <span
                      className="font-medium text-sm flex-1 text-left"
                      style={{ color: colors.text }}
                    >
                      Seguridad
                    </span>
                  </motion.button>

                  <div
                    className="h-px mx-2"
                    style={{ backgroundColor: `${colors.border}80` }}
                  />

                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    onClick={() => {
                      setIsOpen(false);
                      setShowLogoutModal(true);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-colors"
                    style={{ backgroundColor: `${colors.error}0d` }}
                  >
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${colors.error}22` }}
                    >
                      <LogOut
                        className="w-4 h-4"
                        style={{ color: colors.error }}
                      />
                    </div>
                    <span
                      className="font-medium text-sm flex-1 text-left"
                      style={{ color: colors.error }}
                    >
                      Cerrar Sesión
                    </span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
        isLoading={isLoggingOut}
        userName={userName}
        userEmail={userEmail}
        avatarUrl={avatarUrl}
        initials={getInitials()}
        isVerified={isVerified}
        isAdmin={isAdmin}
      />
    </>
  );
}