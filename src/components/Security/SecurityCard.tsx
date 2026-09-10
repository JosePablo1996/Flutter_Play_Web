// src/components/Security/SecurityCard.tsx
import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

// ============================================
// TIPOS
// ============================================

export type CardStatus = 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface SecurityCardProps {
  /** Título de la card */
  title: string;
  /** Valor principal */
  value: string | number;
  /** Icono de la card */
  icon: React.ReactNode;
  /** Subtítulo opcional */
  subtitle?: string;
  /** Tendencia (up/down/neutral) */
  trend?: 'up' | 'down' | 'neutral';
  /** Valor de la tendencia */
  trendValue?: string;
  /** Callback al hacer clic */
  onClick?: () => void;
  
  // ✅ NUEVOS PROPS
  
  /** Estado visual de la card (afecta colores) */
  status?: CardStatus;
  /** Color personalizado del icono (sobreescribe el color por defecto) */
  iconColor?: string;
  /** Badge opcional en la esquina superior */
  badge?: string;
  /** Color del badge */
  badgeColor?: string;
  /** Estado de carga */
  isLoading?: boolean;
  /** Deshabilitar la card */
  disabled?: boolean;
  /** Clase CSS adicional */
  className?: string;
}

// ============================================
// COLORES POR ESTADO
// ============================================

const getStatusColor = (
  status: CardStatus,
  colors: ReturnType<typeof useTheme>['colors']
): string => {
  switch (status) {
    case 'success':
      return colors.success;
    case 'warning':
      return colors.warning;
    case 'error':
      return colors.error;
    case 'info':
      return colors.info;
    case 'neutral':
    default:
      return colors.primary;
  }
};

// ============================================
// COMPONENTE
// ============================================

const SecurityCard: React.FC<SecurityCardProps> = ({
  title,
  value,
  icon,
  subtitle,
  trend,
  trendValue,
  onClick,
  status = 'neutral',
  iconColor,
  badge,
  badgeColor,
  isLoading = false,
  disabled = false,
  className = '',
}) => {
  const { colors } = useTheme();

  // ✅ Color principal según el estado
  const statusColor = getStatusColor(status, colors);

  // ✅ Color final del icono (personalizado o según estado)
  const finalIconColor = iconColor || statusColor;

  // ✅ Colores de tendencia
  const trendColors = {
    up: colors.success,
    down: colors.error,
    neutral: colors.warning,
  };

  const trendIcons = {
    up: '↑',
    down: '↓',
    neutral: '→',
  };

  // ✅ Determinar si es clickeable
  const isClickable = !!onClick && !disabled && !isLoading;

  // ✅ Manejar click
  const handleClick = () => {
    if (isClickable && onClick) {
      onClick();
    }
  };

  return (
    <motion.div
      whileHover={isClickable ? { scale: 1.02 } : {}}
      whileTap={isClickable ? { scale: 0.98 } : {}}
      className={`rounded-xl p-4 transition-all ${className}`}
      style={{
        backgroundColor: `${colors.surface}cc`,
        border: `1px solid ${colors.border}`,
        cursor: isClickable ? 'pointer' : 'default',
        opacity: disabled ? 0.5 : 1,
      }}
      onClick={handleClick}
    >
      {/* Header: Icono + Trend + Badge */}
      <div className="flex items-start justify-between mb-2">
        {/* Icono */}
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center relative"
          style={{ backgroundColor: `${finalIconColor}15` }}
        >
          {isLoading ? (
            <Loader2
              className="w-5 h-5 animate-spin"
              style={{ color: finalIconColor }}
            />
          ) : (
            <div style={{ color: finalIconColor }}>{icon}</div>
          )}
        </div>

        {/* Trend / Badge */}
        <div className="flex flex-col items-end gap-1">
          {/* Trend */}
          {trend && trendValue && !isLoading && (
            <span
              className="text-xs font-medium"
              style={{ color: trendColors[trend] }}
            >
              {trendIcons[trend]} {trendValue}
            </span>
          )}

          {/* Badge */}
          {badge && !isLoading && (
            <span
              className="text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
              style={{
                backgroundColor: `${badgeColor || statusColor}20`,
                color: badgeColor || statusColor,
              }}
            >
              {badge}
            </span>
          )}
        </div>
      </div>

      {/* Valor principal */}
      <p
        className="text-2xl font-bold truncate"
        style={{ color: colors.text }}
        title={String(value)}
      >
        {isLoading ? '—' : value}
      </p>

      {/* Título */}
      <p
        className="text-xs mt-1 font-medium"
        style={{ color: colors.textSecondary }}
      >
        {title}
      </p>

      {/* Subtítulo */}
      {subtitle && !isLoading && (
        <p
          className="text-xs mt-2 line-clamp-2"
          style={{ color: colors.textSecondary }}
        >
          {subtitle}
        </p>
      )}

      {/* Indicador de click */}
      {isClickable && (
        <motion.div
          className="mt-2 text-[10px] opacity-60 flex items-center gap-1"
          style={{ color: statusColor }}
          initial={{ opacity: 0 }}
          whileHover={{ opacity: 1 }}
        >
          <span>Click para ver más</span>
          <span>→</span>
        </motion.div>
      )}
    </motion.div>
  );
};

export default SecurityCard;