// src/components/common/BudgetProgress.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import { budgetService, type BudgetStatus, type CategoryBudgetStatus } from '../../services/budgetService';
import { AlertCircle, CheckCircle, TrendingUp, TrendingDown, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

// ============================================
// TIPOS Y CONSTANTES
// ============================================

export interface BudgetProgressProps {
  /** Categoría del presupuesto a mostrar */
  category: string;
  /** Mostrar en modo compacto (solo barra y porcentaje) */
  compact?: boolean;
  /** Auto-actualizar cada N segundos */
  refreshInterval?: number;
  /** Callback cuando el estado cambia */
  onStatusChange?: (status: BudgetStatus) => void;
  /** Callback cuando se excede el presupuesto */
  onExceeded?: (category: string, percentage: number) => void;
  /** Clase CSS adicional */
  className?: string;
}

// Configuración de colores por estado
const STATUS_CONFIG = {
  green: {
    color: 'bg-green-500',
    text: 'text-green-500',
    border: 'border-green-500/30',
    bg: 'bg-green-500/10',
    icon: CheckCircle,
    label: 'Todo en orden',
    emoji: '🟢',
    barGradient: 'from-green-500 to-emerald-400',
  },
  yellow: {
    color: 'bg-yellow-500',
    text: 'text-yellow-500',
    border: 'border-yellow-500/30',
    bg: 'bg-yellow-500/10',
    icon: AlertCircle,
    label: 'Cerca del límite',
    emoji: '🟡',
    barGradient: 'from-yellow-500 to-orange-400',
  },
  red: {
    color: 'bg-red-500',
    text: 'text-red-500',
    border: 'border-red-500/30',
    bg: 'bg-red-500/10',
    icon: TrendingDown,
    label: '¡Excedido!',
    emoji: '🔴',
    barGradient: 'from-red-500 to-rose-600',
  },
  idle: {
    color: 'bg-gray-500',
    text: 'text-gray-500',
    border: 'border-gray-500/30',
    bg: 'bg-gray-500/10',
    icon: TrendingUp,
    label: 'Sin datos',
    emoji: '⚪',
    barGradient: 'from-gray-400 to-gray-500',
  },
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export const BudgetProgress: React.FC<BudgetProgressProps> = ({
  category,
  compact = false,
  refreshInterval = 30,
  onStatusChange,
  onExceeded,
  className = '',
}) => {
  const { colors } = useTheme();
  const { showError } = useNotification();
  
  // Estados
  const [budgetStatus, setBudgetStatus] = useState<CategoryBudgetStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [lastExceededNotified, setLastExceededNotified] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // ============================================
  // CARGA DE DATOS
  // ============================================
  
  const loadBudgetStatus = useCallback(async () => {
    // Prevenir llamadas múltiples simultáneas
    if (isRefreshing) return;
    
    setIsRefreshing(true);
    try {
      setLoading(true);
      setError(null);
      
      const status = await budgetService.getCategoryStatus(category);
      setBudgetStatus(status);
      
      // Notificar cambio de estado
      if (onStatusChange && status) {
        onStatusChange(status.status as BudgetStatus);
      }
      
      // Notificar si se excedió (solo una vez)
      if (status?.is_exceeded && !lastExceededNotified) {
        if (onExceeded) {
          onExceeded(category, status.monthly.percentage);
        }
        setLastExceededNotified(true);
      } else if (status && !status.is_exceeded) {
        setLastExceededNotified(false);
      }
      
    } catch (err) {
      console.error('Error loading budget status:', err);
      setError('No se pudo cargar el estado del presupuesto');
      showError('Error', 'No se pudo cargar el estado del presupuesto');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [category, onStatusChange, onExceeded, lastExceededNotified, showError, isRefreshing]);

  // Cargar al montar y cuando cambia la categoría
  useEffect(() => {
    // Usar un timeout para evitar cascading renders
    const timer = setTimeout(() => {
      loadBudgetStatus();
    }, 0);
    
    return () => clearTimeout(timer);
  }, [loadBudgetStatus]);

  // Auto-refresh
  useEffect(() => {
    if (refreshInterval <= 0) return;
    
    const interval = setInterval(() => {
      loadBudgetStatus();
    }, refreshInterval * 1000);
    
    return () => clearInterval(interval);
  }, [refreshInterval, loadBudgetStatus]);

  // ============================================
  // RENDERIZADO DE SUB-COMPONENTES
  // ============================================
  
  const renderStatusBadge = (status: string) => {
    const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.idle;
    const Icon = config.icon;
    
    return (
      <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${config.bg} ${config.border} border`}>
        <Icon className={`w-3.5 h-3.5 ${config.text}`} />
        <span className={`text-xs font-medium ${config.text}`}>
          {config.emoji} {config.label}
        </span>
      </div>
    );
  };

  const renderProgressBar = (
    spent: number,
    budget: number,
    percentage: number,
    status: string,
    label: string,
    isCompact: boolean = false
  ) => {
    const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.idle;
    const barHeight = isCompact ? 'h-1.5' : 'h-2.5';
    
    return (
      <div className="space-y-1.5">
        {!isCompact && (
          <div className="flex justify-between text-xs">
            <span style={{ color: colors.textSecondary }}>{label}</span>
            <span className="font-medium" style={{ color: config.color === 'bg-gray-500' ? colors.textSecondary : colors.text }}>
              ${spent.toFixed(2)} / ${budget.toFixed(2)}
            </span>
          </div>
        )}
        <div className={`w-full ${barHeight} rounded-full overflow-hidden`} style={{ backgroundColor: `${colors.border}` }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(percentage, 100)}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className={`h-full rounded-full bg-gradient-to-r ${config.barGradient}`}
            style={{
              boxShadow: percentage >= 85 ? `0 0 10px ${config.color}40` : 'none',
            }}
          />
        </div>
        {isCompact && (
          <div className="flex justify-between text-[10px]">
            <span style={{ color: colors.textSecondary }}>{label}</span>
            <span className="font-medium" style={{ color: config.color === 'bg-gray-500' ? colors.textSecondary : colors.text }}>
              {Math.min(percentage, 100).toFixed(0)}%
            </span>
          </div>
        )}
      </div>
    );
  };

  // ============================================
  // RENDERIZADO PRINCIPAL
  // ============================================
  
  if (loading && !budgetStatus) {
    return (
      <div
        className={`rounded-xl p-4 animate-pulse ${className}`}
        style={{ backgroundColor: `${colors.surface}cc`, border: `1px solid ${colors.border}` }}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full" style={{ backgroundColor: `${colors.border}` }} />
          <div className="flex-1">
            <div className="h-4 rounded" style={{ backgroundColor: `${colors.border}` }} />
            <div className="h-3 mt-1 rounded w-2/3" style={{ backgroundColor: `${colors.border}` }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !budgetStatus) {
    return (
      <div
        className={`rounded-xl p-4 ${className}`}
        style={{ backgroundColor: `${colors.error}10`, border: `1px solid ${colors.error}30` }}
      >
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5" style={{ color: colors.error }} />
          <p className="text-sm" style={{ color: colors.error }}>
            {error || 'No se pudo cargar el presupuesto'}
          </p>
          <button
            onClick={loadBudgetStatus}
            className="ml-auto p-1 rounded-lg transition-colors hover:bg-white/10"
            aria-label="Reintentar"
            disabled={isRefreshing}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} style={{ color: colors.error }} />
          </button>
        </div>
      </div>
    );
  }

  const { status, icon, daily, monthly, is_exceeded, is_near_limit } = budgetStatus;

  // ============================================
  // MODO COMPACTO
  // ============================================
  
  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-xl p-3 ${className}`}
        style={{ backgroundColor: `${colors.surface}cc`, border: `1px solid ${colors.border}` }}
      >
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">
            <span className="text-2xl">{icon || '📦'}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium truncate" style={{ color: colors.text }}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </p>
              {renderStatusBadge(status)}
            </div>
            {renderProgressBar(
              monthly.spent,
              monthly.budget,
              monthly.percentage,
              status,
              'Mensual',
              true
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  // ============================================
  // MODO COMPLETO
  // ============================================
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl overflow-hidden ${className}`}
      style={{ 
        backgroundColor: `${colors.surface}cc`,
        border: `1px solid ${is_exceeded ? colors.error : is_near_limit ? colors.warning : colors.border}`,
        boxShadow: is_exceeded ? `0 0 20px ${colors.error}20` : 'none',
      }}
    >
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
        style={{ borderBottom: expanded ? `1px solid ${colors.border}` : 'none' }}
      >
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">
            <span className="text-3xl">{icon || '📦'}</span>
          </div>
          <div>
            <h3 className="font-semibold" style={{ color: colors.text }}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </h3>
            <div className="flex items-center gap-2 mt-0.5">
              {renderStatusBadge(status)}
              {is_exceeded && (
                <span className="text-xs font-medium" style={{ color: colors.error }}>
                  ⚠️ Excedido
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              loadBudgetStatus();
            }}
            className="p-1 rounded-lg transition-colors hover:bg-white/10"
            aria-label="Actualizar"
            title="Actualizar"
            disabled={isRefreshing}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} style={{ color: colors.textSecondary }} />
          </button>
          {expanded ? (
            <ChevronUp className="w-5 h-5" style={{ color: colors.textSecondary }} />
          ) : (
            <ChevronDown className="w-5 h-5" style={{ color: colors.textSecondary }} />
          )}
        </div>
      </div>

      {/* Contenido */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="p-4 pt-0 space-y-4">
              {/* Barra mensual */}
              {renderProgressBar(
                monthly.spent,
                monthly.budget,
                monthly.percentage,
                status,
                `Mensual (${monthly.budget > 0 ? `$${monthly.budget.toFixed(2)}` : 'Sin límite'})`
              )}

              {/* Barra diaria (si existe) */}
              {daily && daily.budget > 0 && (
                renderProgressBar(
                  daily.spent,
                  daily.budget,
                  daily.percentage,
                  status,
                  `Diario ($${daily.budget.toFixed(2)})`
                )
              )}

              {/* Métricas adicionales */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t" style={{ borderColor: colors.border }}>
                <div className="text-center">
                  <p className="text-xs" style={{ color: colors.textSecondary }}>Gastado</p>
                  <p className="text-lg font-bold" style={{ color: is_exceeded ? colors.error : colors.text }}>
                    ${monthly.spent.toFixed(2)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs" style={{ color: colors.textSecondary }}>Restante</p>
                  <p className="text-lg font-bold" style={{ color: monthly.remaining >= 0 ? colors.success : colors.error }}>
                    ${Math.abs(monthly.remaining).toFixed(2)}
                    {monthly.remaining < 0 && <span className="text-xs ml-1" style={{ color: colors.error }}>(excedido)</span>}
                  </p>
                </div>
              </div>

              {/* Mensaje de advertencia */}
              {is_exceeded && (
                <div 
                  className="rounded-xl p-3 text-center"
                  style={{ backgroundColor: `${colors.error}15`, border: `1px solid ${colors.error}30` }}
                >
                  <p className="text-sm font-medium" style={{ color: colors.error }}>
                    ⚠️ ¡Has excedido tu presupuesto mensual en ${Math.abs(monthly.remaining).toFixed(2)}!
                  </p>
                  <p className="text-xs mt-1" style={{ color: colors.error }}>
                    Considera ajustar tus gastos para no afectar tus metas de ahorro
                  </p>
                </div>
              )}

              {is_near_limit && !is_exceeded && (
                <div 
                  className="rounded-xl p-3 text-center"
                  style={{ backgroundColor: `${colors.warning}15`, border: `1px solid ${colors.warning}30` }}
                >
                  <p className="text-sm font-medium" style={{ color: colors.warning }}>
                    ⚠️ Estás cerca del límite ({monthly.percentage.toFixed(0)}% usado)
                  </p>
                  <p className="text-xs mt-1" style={{ color: colors.warning }}>
                    Te quedan ${monthly.remaining.toFixed(2)} para el resto del mes
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default BudgetProgress;