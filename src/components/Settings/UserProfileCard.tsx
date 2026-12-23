import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { profileApi } from '../../services/api';
import { motion } from 'framer-motion';
import type { User } from '../../types';
import {
  ShieldCheck,
  Sparkles,
  Mail,
  Crown,
  BadgeCheck,
  UserCircle,
} from 'lucide-react';

interface UserProfileCardProps {
  onNavigateToProfile?: () => void;
}

type ExtendedUser = User & {
  email_verified?: boolean;
  is_verified?: boolean;
  two_factor_enabled?: boolean;
};

const VERIFIED_BLUE = '#3B82F6';
const ADMIN_GOLD = '#F59E0B';
const PROTECTED_EMERALD = '#10B981';

export default function UserProfileCard({
  onNavigateToProfile,
}: UserProfileCardProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { colors } = useTheme();
  const [profile, setProfile] = useState<ExtendedUser | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await profileApi.get();
        if (active) {
          setProfile(response.data as ExtendedUser);
          setAvatarError(false);
        }
      } catch (error) {
        console.error('Error loading profile:', error);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const userRole = profile?.role || user?.role || 'user';
  const isAdmin = userRole === 'admin';
  const authUser = user as ExtendedUser | null;

  const isVerified = Boolean(
    profile?.email_verified ??
      profile?.is_verified ??
      authUser?.email_verified ??
      authUser?.is_verified ??
      Boolean(user?.email || profile?.email)
  );

  const isProtected = Boolean(
    profile?.two_factor_enabled ?? authUser?.two_factor_enabled ?? true
  );

  const getFullName = (): string => {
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

  const handleNavigateToProfile = () => {
    if (onNavigateToProfile) {
      onNavigateToProfile();
    } else {
      navigate('/profile');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleNavigateToProfile();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      role="button"
      tabIndex={0}
      aria-label={`Abrir perfil de ${getFullName()}`}
      onKeyDown={handleKeyDown}
      className="relative overflow-hidden rounded-3xl shadow-2xl mb-4 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
      style={{
        border: `1px solid ${
          isAdmin ? 'rgba(245, 158, 11, 0.38)' : colors.border
        }`,
      }}
      onClick={handleNavigateToProfile}
    >
      {/* Fondo panorámico con gradiente */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, #090d16 0%, ${colors.surface} 52%, #111827 100%)`,
        }}
      />

      {/* Destellos decorativos */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div
          className="absolute -top-12 -left-10 w-64 h-64 rounded-full blur-3xl"
          style={{ backgroundColor: accentRing }}
        />
        <div
          className="absolute -bottom-14 -right-10 w-64 h-64 rounded-full blur-3xl"
          style={{ backgroundColor: colors.secondary }}
        />
      </div>

      {/* Brillo sutil al hover */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(255,255,255,0.09) 0%, transparent 68%)',
        }}
      />

      <div className="relative px-6 py-7">
        <div className="flex flex-col items-center text-center">
          {/* Avatar */}
          <div className="relative flex-shrink-0 mb-4">
            <div
              className="absolute -inset-1.5 rounded-full opacity-55 blur-md group-hover:opacity-85 transition-opacity duration-300"
              style={{
                background: isAdmin
                  ? `linear-gradient(135deg, #FBBF24, ${ADMIN_GOLD})`
                  : `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
              }}
            />

            <div
              className="relative w-24 h-24 rounded-full flex items-center justify-center shadow-xl overflow-hidden transition-transform duration-300 group-hover:scale-105 border-[3px]"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(226,232,240,0.88))',
                borderColor: accentRing,
              }}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`Avatar de ${getFullName()}`}
                  decoding="async"
                  className="w-full h-full object-cover object-[50%_20%]"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <UserCircle
                  className="w-16 h-16 text-slate-700"
                  strokeWidth={1.5}
                />
              )}
            </div>

            {isVerified && (
              <div
                className="absolute -bottom-1 -left-1.5 flex items-center justify-center w-7 h-7 rounded-full shadow-lg border-2"
                style={{
                  background: `linear-gradient(135deg, #60A5FA, ${VERIFIED_BLUE})`,
                  borderColor: colors.surface,
                  boxShadow: '0 6px 14px rgba(59, 130, 246, 0.45)',
                }}
                aria-label="Cuenta verificada"
                title="Cuenta verificada"
              >
                <BadgeCheck className="w-4 h-4 text-white" />
              </div>
            )}

            {isAdmin && (
              <div
                className="absolute -bottom-1 -right-1.5 flex items-center justify-center w-7 h-7 rounded-full shadow-lg border-2"
                style={{
                  background: `linear-gradient(135deg, #FBBF24, ${ADMIN_GOLD})`,
                  borderColor: colors.surface,
                  boxShadow: '0 6px 14px rgba(245, 158, 11, 0.45)',
                }}
                aria-label="Administrador"
                title="Administrador"
              >
                <Crown className="w-4 h-4 text-slate-950" />
              </div>
            )}
          </div>

          {/* Nombre */}
          <h2 className="font-bold text-xl tracking-tight text-white truncate max-w-full">
            {getFullName()}
          </h2>

          {/* Correo */}
          <div className="flex items-center justify-center gap-1.5 mt-1 mb-4 max-w-full text-slate-300">
            <Mail className="w-3.5 h-3.5 shrink-0 opacity-80" />
            <p className="text-sm truncate">{getUserEmail()}</p>
          </div>

          {/* Separador */}
          <div className="w-full h-px mb-4 bg-gradient-to-r from-transparent via-white/20 to-transparent" />

          {/* Badges: Protegida, Cuenta verificada y Administrador */}
          <div className="flex flex-wrap justify-center gap-2">
            {isProtected && (
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-md border"
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.16)',
                  borderColor: 'rgba(16, 185, 129, 0.45)',
                }}
              >
                <ShieldCheck
                  className="w-3.5 h-3.5"
                  style={{ color: PROTECTED_EMERALD }}
                />
                <span className="text-xs font-semibold text-emerald-200">
                  Protegida
                </span>
              </div>
            )}

            {isVerified && (
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-md border"
                style={{
                  backgroundColor: 'rgba(59, 130, 246, 0.16)',
                  borderColor: 'rgba(59, 130, 246, 0.45)',
                }}
              >
                <BadgeCheck className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-xs font-semibold text-blue-200">
                  Cuenta verificada
                </span>
              </div>
            )}

            {isAdmin && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 to-yellow-500/20 backdrop-blur-md border border-amber-400/50 shadow-sm">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-bold bg-gradient-to-r from-amber-300 to-yellow-200 bg-clip-text text-transparent">
                  Administrador
                </span>
                <Sparkles className="w-3 h-3 text-yellow-300" />
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}