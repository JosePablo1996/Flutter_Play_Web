// src/components/Security/SecurityBadge.tsx
import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { motion } from 'framer-motion';
import {
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  Activity,
  LogOut,
  Zap,
  Circle,
} from 'lucide-react';

// ============================================
// TIPOS
// ============================================

export type BadgeStatus =
  | 'success'      // ✅ Éxito
  | 'warning'      // ⚠️ Advertencia
  | 'error'        // ❌ Error
  | 'pending'      // ⏳ Pendiente
  | 'info'         // ℹ️ Información
  | 'active'       // 🟢 Sesión activa
  | 'idle'         // ⚪ Sesión inactiva
  | 'expiring'     // 🟡 Sesión por expirar
  | 'expired'      // 🔴 Sesión expirada
  | 'neutral';     // ⚫ Neutro

interface SecurityBadgeProps {
  /** Estado del badge */
  status: BadgeStatus;
  /** Texto del badge */
  text: string;
  /** Tamaño del badge */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Icono personalizado (sobreescribe el icono por defecto) */
  icon?: React.ReactNode;
  /** Animación de pulso */
  pulse?: boolean;
  /** Clase CSS adicional */
  className?: string;
  /** Ocultar el icono */
  hideIcon?: boolean;
}

// ============================================
// CONFIGURACIÓN DE ICONOS Y COLORES
// ============================================

interface StatusConfig {
  icon: React.ComponentType<{ className?: string }>;
  colorKey: keyof ReturnType<typeof useTheme>['colors'];
  label?: string;
}

const STATUS_CONFIG: Record<BadgeStatus, StatusConfig> = {
  // Estados originales
  success: { icon: CheckCircle, colorKey: 'success' },
  warning: { icon: AlertTriangle, colorKey: 'warning' },
  error: { icon: XCircle, colorKey: 'error' },
  pending: { icon: Clock, colorKey: 'warning' },
  info: { icon: Activity, colorKey: 'info' },
  
  // ✅ NUEVOS: Estados de sesión
  active: { icon: Activity, colorKey: 'success' },
  idle: { icon: Circle, colorKey: 'textSecondary' },
  expiring: { icon: Zap, colorKey: 'warning' },
  expired: { icon: LogOut, colorKey: 'error' },
  neutral: { icon: Circle, colorKey: 'textSecondary' },
};

// ============================================
// COMPONENTE
// ============================================

const SecurityBadge: React.FC<SecurityBadgeProps> = ({
  status,
  text,
  size = 'sm',
  icon,
  pulse = false,
  className = '',
  hideIcon = false,
}) => {
  const { colors } = useTheme();

  // ✅ Obtener configuración del estado
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.neutral;
  const IconComponent = config.icon;

  // ✅ Obtener el color según el estado
  const color = colors[config.colorKey] || colors.textSecondary;

  // ✅ Determinar si debe tener pulso (por prop o por estado)
  const shouldPulse = pulse || status === 'active' || status === 'expiring';

  // ✅ Tamaños
  const sizes = {
    xs: 'px-1.5 py-0.5 text-[10px] gap-0.5',
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-3 py-1 text-sm gap-1.5',
    lg: 'px-4 py-1.5 text-base gap-2',
  };

  // ✅ Tamaños de icono
  const iconSizes = {
    xs: 'w-2.5 h-2.5',
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  // ✅ Renderizar icono (personalizado o por defecto)
  const renderIcon = () => {
    if (hideIcon) return null;

    if (icon) {
      return <span className={iconSizes[size]}>{icon}</span>;
    }

    return <IconComponent className={iconSizes[size]} />;
  };

  // ✅ Contenido del badge
  const badgeContent = (
    <>
      {renderIcon()}
      <span className="whitespace-nowrap font-medium">{text}</span>
    </>
  );

  return (
    <motion.div
      initial={shouldPulse ? { scale: 1 } : false}
      animate={
        shouldPulse
          ? {
              scale: [1, 1.05, 1],
              opacity: [1, 0.85, 1],
            }
          : {}
      }
      transition={
        shouldPulse
          ? {
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }
          : {}
      }
      className={`inline-flex items-center rounded-full ${sizes[size]} ${className}`}
      style={{
        backgroundColor: `${color}15`,
        color: color,
        border: `1px solid ${color}30`,
      }}
    >
      {badgeContent}
    </motion.div>
  );
};

// ============================================
// COMPONENTES PRE-CONFIGURADOS
// ============================================

/**
 * Badge de sesión activa (verde con pulso)
 */
export const ActiveSessionBadge: React.FC<{ text?: string; size?: 'xs' | 'sm' | 'md' | 'lg' }> = ({
  text = 'Activa',
  size = 'sm',
}) => (
  <SecurityBadge status="active" text={text} size={size} pulse />
);

/**
 * Badge de sesión inactiva (gris)
 */
export const IdleSessionBadge: React.FC<{ text?: string; size?: 'xs' | 'sm' | 'md' | 'lg' }> = ({
  text = 'Inactiva',
  size = 'sm',
}) => (
  <SecurityBadge status="idle" text={text} size={size} />
);

/**
 * Badge de sesión por expirar (amarillo con pulso)
 */
export const ExpiringSessionBadge: React.FC<{ text?: string; size?: 'xs' | 'sm' | 'md' | 'lg' }> = ({
  text = 'Expirando',
  size = 'sm',
}) => (
  <SecurityBadge status="expiring" text={text} size={size} pulse />
);

/**
 * Badge de sesión expirada (rojo)
 */
export const ExpiredSessionBadge: React.FC<{ text?: string; size?: 'xs' | 'sm' | 'md' | 'lg' }> = ({
  text = 'Expirada',
  size = 'sm',
}) => (
  <SecurityBadge status="expired" text={text} size={size} />
);

export default SecurityBadge;