import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { profileApi } from '../../services/api';
import LogoutModal from '../UI/LogoutModal';
import { motion, AnimatePresence } from 'framer-motion';
import type { User as UserType } from '../../types';
import {
  Home,
  Wallet,
  Tags,
  Calendar,
  Target,
  UserIcon,
  Settings,
  HelpCircle,
  LogOut,
  ChevronRight,
  Sparkles,
  BookOpen,
  Lock,
  Crown,
  Mail,
  BadgeCheck,
  ShieldCheck,
  PiggyBank,
  BarChart3,
} from 'lucide-react';

interface LeftMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MenuItem {
  icon: React.ReactNode;
  label: string;
  path: string;
  accent: string;
  badge?: number;
}

type ExtendedUser = UserType & {
  email_verified?: boolean;
  is_verified?: boolean;
};

const VERIFIED_BLUE = '#3B82F6';
const ADMIN_GOLD = '#F59E0B';

const SECTION_META = {
  main: { label: 'PRINCIPAL', color: '#10B981' },
  org: { label: 'ORGANIZACIÓN', color: '#3B82F6' },
  config: { label: 'CONFIGURACIÓN', color: '#F59E0B' },
  support: { label: 'INFORMACIÓN', color: '#8B5CF6' },
} as const;

export default function LeftMenu({ isOpen, onClose }: LeftMenuProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { colors } = useTheme();
  const [profile, setProfile] = useState<ExtendedUser | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  // Cargar perfil al abrir el menú
  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await profileApi.get();
        if (active) {
          setProfile(response.data as ExtendedUser);
          setAvatarError(false);
        }
      } catch (error) {
        console.error('Error loading profile for left menu:', error);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Bloquear scroll del body mientras el menú esté abierto
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Cerrar al hacer clic fuera o con Escape (si el modal no está abierto)
  useEffect(() => {
    if (!isOpen || showLogoutModal) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, showLogoutModal, onClose]);

  const handleNavigate = useCallback(
    (path: string) => {
      navigate(path);
      onClose();
    },
    [navigate, onClose]
  );

  const handleConfirmLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setShowLogoutModal(false);
      onClose();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Error during logout:', error);
    } finally {
      setIsLoggingOut(false);
    }
  }, [logout, navigate, onClose]);

  const getInitials = (): string => {
    const name =
      profile?.full_name ||
      user?.full_name ||
      user?.email?.split('@')[0] ||
      'U';
    return name.charAt(0).toUpperCase();
  };

  const getUserName = (): string => {
    return (
      profile?.full_name ||
      user?.full_name ||
      user?.email?.split('@')[0] ||
      'Usuario'
    );
  };

  const getUserEmail = (): string => {
    return user?.email || profile?.email || 'usuario@email.com';
  };

  const avatarUrl =
    profile?.avatar_url && !avatarError ? profile.avatar_url : null;
  const accentRing = isAdmin ? ADMIN_GOLD : colors.primary;

  // Colores distintos por ítem / toggle
  const mainMenuItems: MenuItem[] = [
    {
      icon: <Home className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Dashboard',
      path: '/dashboard',
      accent: '#10B981',
    },
    {
      icon: <Wallet className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Gastos',
      path: '/expenses',
      accent: '#06B6D4',
    },
    {
      icon: <Tags className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Categorías',
      path: '/categories',
      accent: '#14B8A6',
    },
  ];

  const orgMenuItems: MenuItem[] = [
    {
      icon: <BarChart3 className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Estadísticas',
      path: '/stats',
      accent: '#3B82F6',
    },
    {
      icon: <Calendar className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Calendario',
      path: '/calendar',
      accent: '#6366F1',
    },
    {
      icon: <Target className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Presupuestos',
      path: '/budgets',
      accent: '#0EA5E9',
    },
    {
      icon: <PiggyBank className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Metas de Ahorro',
      path: '/goals',
      accent: '#EC4899',
    },
  ];

  const configMenuItems: MenuItem[] = [
    {
      icon: <UserIcon className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Mi Perfil',
      path: '/profile',
      accent: '#F59E0B',
    },
    {
      icon: <Settings className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Configuración',
      path: '/settings',
      accent: '#F97316',
    },
    {
      icon: <Lock className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Seguridad',
      path: '/security',
      accent: '#EF4444',
    },
  ];

  const infoMenuItems: MenuItem[] = [
    {
      icon: <HelpCircle className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Centro de Ayuda',
      path: '/help',
      accent: '#8B5CF6',
    },
    {
      icon: <BookOpen className="w-5 h-5" strokeWidth={1.9} />,
      label: 'Acerca de',
      path: '/developer',
      accent: '#A855F7',
    },
  ];

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[100]"
              style={{
                backgroundColor: 'rgba(2, 6, 23, 0.65)',
                backdropFilter: 'blur(8px)',
              }}
              onClick={onClose}
            />

            {/* Menú lateral */}
            <motion.aside
              ref={menuRef}
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed top-0 left-0 h-full z-[200] w-[340px] max-w-[88vw] shadow-2xl overflow-hidden"
              style={{
                background: `linear-gradient(180deg, ${colors.surface}fa 0%, ${colors.background}fc 100%)`,
                borderRight: `1px solid ${accentRing}38`,
                boxShadow: '22px 0 48px rgba(0, 0, 0, 0.45)',
              }}
            >
              <div className="h-full flex flex-col">
                {/* Header optimizado con fondo Liquid Glass para el usuario */}
                <div
                  className="relative overflow-hidden border-b"
                  style={{
                    borderColor: `${colors.border}99`,
                    background: `linear-gradient(155deg, rgba(15, 23, 42, 0.96) 0%, ${colors.surface}ee 52%, rgba(9, 13, 22, 0.98) 100%)`,
                  }}
                >
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle at 18% 15%, ${accentRing}36 0%, transparent 56%), radial-gradient(circle at 90% 85%, ${colors.secondary}26 0%, transparent 60%)`,
                    }}
                  />

                  <div className="relative px-5 pt-6 pb-5">
                    <div className="flex items-center gap-4 mb-4">
                      {/* Avatar con badges de verificado y admin */}
                      <div className="relative shrink-0">
                        <div
                          className="absolute -inset-1.5 rounded-full blur-md opacity-55"
                          style={{
                            background: isAdmin
                              ? `linear-gradient(135deg, #FBBF24, ${ADMIN_GOLD})`
                              : `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                          }}
                        />

                        <div
                          className="relative w-20 h-20 rounded-full flex items-center justify-center border-[3px] shadow-xl overflow-hidden"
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
                            aria-label="Cuenta verificada"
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
                            aria-label="Administrador"
                          >
                            <Crown className="w-3.5 h-3.5 text-slate-950" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3
                          className="font-bold text-lg tracking-tight truncate"
                          style={{ color: colors.text }}
                        >
                          {getUserName()}
                        </h3>
                        <div
                          className="flex items-center gap-1.5 mt-1"
                          style={{ color: colors.textSecondary }}
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0 opacity-75" />
                          <p className="text-xs truncate">{getUserEmail()}</p>
                        </div>
                      </div>
                    </div>

                    {/* Badges */}
                    <div className="flex flex-wrap gap-2">
                      {isVerified && (
                        <div
                          className="flex items-center gap-1.5 px-3 py-1 rounded-full border"
                          style={{
                            backgroundColor: 'rgba(59, 130, 246, 0.16)',
                            borderColor: 'rgba(59, 130, 246, 0.42)',
                          }}
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                          <span className="text-[11px] font-semibold text-blue-200">
                            Cuenta verificada
                          </span>
                        </div>
                      )}

                      {isAdmin && (
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-500/45 shadow-sm">
                          <Crown className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-[11px] font-bold bg-gradient-to-r from-amber-300 to-yellow-200 bg-clip-text text-transparent">
                            Administrador
                          </span>
                          <Sparkles className="w-2.5 h-2.5 text-yellow-300" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Items del menú */}
                <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
                  <MenuSection
                    meta={SECTION_META.main}
                    items={mainMenuItems}
                    currentPath={location.pathname}
                    onNavigate={handleNavigate}
                    colors={colors}
                  />
                  <MenuSection
                    meta={SECTION_META.org}
                    items={orgMenuItems}
                    currentPath={location.pathname}
                    onNavigate={handleNavigate}
                    colors={colors}
                  />
                  <MenuSection
                    meta={SECTION_META.config}
                    items={configMenuItems}
                    currentPath={location.pathname}
                    onNavigate={handleNavigate}
                    colors={colors}
                  />
                  <MenuSection
                    meta={SECTION_META.support}
                    items={infoMenuItems}
                    currentPath={location.pathname}
                    onNavigate={handleNavigate}
                    colors={colors}
                  />

                  <div className="px-3 pt-1 pb-2">
                    <p
                      className="text-center text-xs"
                      style={{ color: colors.textSecondary }}
                    >
                      Flutter Play v2.7.0
                    </p>
                  </div>
                </div>

                {/* Footer */}
                <div
                  className="p-4 border-t mt-auto"
                  style={{ borderColor: `${colors.border}99` }}
                >
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setShowLogoutModal(true)}
                    disabled={isLoggingOut}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors disabled:opacity-50"
                    style={{
                      backgroundColor: `${colors.error}14`,
                      border: `1px solid ${colors.error}35`,
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: `${colors.error}26` }}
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
                      {isLoggingOut ? 'Cerrando sesión...' : 'Cerrar Sesión'}
                    </span>
                    <ChevronRight
                      className="w-4 h-4"
                      style={{ color: colors.error }}
                    />
                  </motion.button>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleConfirmLogout}
        isLoading={isLoggingOut}
        userName={getUserName()}
        userEmail={getUserEmail()}
        avatarUrl={avatarUrl}
        initials={getInitials()}
        isVerified={isVerified}
        isAdmin={isAdmin}
      />
    </>
  );
}

interface MenuSectionProps {
  meta: { label: string; color: string };
  items: MenuItem[];
  currentPath: string;
  onNavigate: (path: string) => void;
  colors: {
    text: string;
    textSecondary: string;
  };
}

function MenuSection({
  meta,
  items,
  currentPath,
  onNavigate,
  colors,
}: MenuSectionProps) {
  return (
    <div className="space-y-1">
      <div className="px-3 mb-2.5 flex items-center gap-2">
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: meta.color }}
        />
        <span
          className="text-[11px] font-bold tracking-wider uppercase"
          style={{ color: colors.textSecondary }}
        >
          {meta.label}
        </span>
        <div
          className="flex-1 h-px ml-1"
          style={{
            background: `linear-gradient(90deg, ${meta.color}55, transparent)`,
          }}
        />
      </div>

      {items.map((item) => (
        <MenuItemRow
          key={item.path}
          item={item}
          isActive={currentPath === item.path}
          onClick={() => onNavigate(item.path)}
          colors={colors}
        />
      ))}
    </div>
  );
}

interface MenuItemRowProps {
  item: MenuItem;
  isActive: boolean;
  onClick: () => void;
  colors: {
    text: string;
    textSecondary: string;
  };
}

function MenuItemRow({ item, isActive, onClick, colors }: MenuItemRowProps) {
  return (
    <motion.button
      type="button"
      whileHover={{ x: 4 }}
      whileTap={{ scale: 0.985 }}
      onClick={onClick}
      className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 relative group"
      style={{
        backgroundColor: isActive ? `${item.accent}1c` : 'transparent',
        border: `1px solid ${isActive ? `${item.accent}55` : 'transparent'}`,
      }}
    >
      {isActive && (
        <motion.div
          layoutId="leftMenuActiveBar"
          className="absolute left-0 w-1 h-6 rounded-full"
          style={{ backgroundColor: item.accent }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        />
      )}

      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 border"
        style={{
          color: item.accent,
          backgroundColor: `${item.accent}${isActive ? '28' : '16'}`,
          borderColor: `${item.accent}${isActive ? '66' : '30'}`,
        }}
      >
        {item.icon}
      </div>

      <span
        className="flex-1 text-left text-sm font-medium transition-colors"
        style={{
          color: isActive ? colors.text : colors.textSecondary,
          fontWeight: isActive ? 600 : 500,
        }}
      >
        {item.label}
      </span>

      {item.badge !== undefined && item.badge > 0 ? (
        <span
          className="px-2 py-0.5 text-xs font-semibold rounded-full"
          style={{
            backgroundColor: `${item.accent}26`,
            color: item.accent,
          }}
        >
          {item.badge > 99 ? '99+' : item.badge}
        </span>
      ) : (
        <ChevronRight
          className={`w-4 h-4 transition-all duration-200 ${
            isActive
              ? 'opacity-100 translate-x-0.5'
              : 'opacity-0 group-hover:opacity-80'
          }`}
          style={{ color: isActive ? item.accent : colors.textSecondary }}
        />
      )}
    </motion.button>
  );
}