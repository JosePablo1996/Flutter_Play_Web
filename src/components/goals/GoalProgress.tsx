// src/components/goals/GoalProgress.tsx
import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import { useGoals } from '../../hooks/useGoals';
import { NeonButton } from '../../components/UI/NeonButton';
import {
  TrendingUp,
  Clock,
  Calendar,
  DollarSign,
  Target,
  CheckCircle,
  Plus,
  Crown,
  Star,
  Sparkles,
  Trash2,
  Edit2,
  Archive,
} from 'lucide-react';
import type { SavingGoal, PriorityLevel } from '../../services/goalService';

// ============================================
// TIPOS
// ============================================

export interface GoalProgressProps {
  goal: SavingGoal;
  compact?: boolean;
  showDetails?: boolean;
  showActions?: boolean;
  onDepositSuccess?: () => void;
  onUpdate?: () => void;
  onDelete?: () => void;
  className?: string;
}

const PRIORITY_COLORS: Record<PriorityLevel, { bg: string; text: string; border: string }> = {
  alta: { bg: 'bg-red-500/20', text: 'text-red-500', border: 'border-red-500/30' },
  media: { bg: 'bg-yellow-500/20', text: 'text-yellow-500', border: 'border-yellow-500/30' },
  baja: { bg: 'bg-blue-500/20', text: 'text-blue-500', border: 'border-blue-500/30' },
};

const PRIORITY_ICONS: Record<PriorityLevel, React.ReactNode> = {
  alta: <Crown className="w-4 h-4" />,
  media: <Star className="w-4 h-4" />,
  baja: <Sparkles className="w-4 h-4" />,
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export const GoalProgress: React.FC<GoalProgressProps> = ({
  goal,
  compact = false,
  showDetails = true,
  showActions = true,
  onDepositSuccess,
  onUpdate,
  onDelete,
  className = '',
}) => {
  const { colors } = useTheme();
  const { showSuccess, showError } = useNotification();
  const { depositToGoal, deleteGoal } = useGoals();

  const [depositAmount, setDepositAmount] = useState<string>('');
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [isDepositing, setIsDepositing] = useState(false);
  const [showProjection, setShowProjection] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [, setShowDeleteConfirm] = useState(false);

  const progress = goal.progress_percentage || 0;
  const remaining = goal.remaining_amount || 0;
  const isCompleted = goal.status === 'completed';
  const isActive = goal.status === 'active';
  const isArchived = goal.status === 'archived';

  const priorityColors = PRIORITY_COLORS[goal.priority as PriorityLevel] || PRIORITY_COLORS.media;
  const priorityIcon = PRIORITY_ICONS[goal.priority as PriorityLevel] || PRIORITY_ICONS.media;

  const getProgressColor = () => {
    if (isCompleted) return colors.success;
    if (progress >= 90) return colors.success;
    if (progress >= 75) return colors.warning;
    if (progress >= 50) return colors.primary;
    return colors.info;
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'No definida';
    return new Date(dateStr).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getDaysRemainingText = () => {
    if (goal.days_remaining === null || goal.days_remaining === undefined) return null;
    if (goal.days_remaining === 0) return '¡Completada!';
    if (goal.days_remaining < 0) return 'Excedida';
    
    const days = goal.days_remaining;
    if (days < 1) return 'Hoy';
    if (days === 1) return '1 día';
    if (days < 7) return `${days} días`;
    if (days < 30) return `${Math.floor(days / 7)} semanas`;
    if (days < 365) return `${Math.floor(days / 30)} meses`;
    return `${Math.floor(days / 365)} años`;
  };

  // ============================================
  // MANEJO DE DEPÓSITOS
  // ============================================
  
  const handleDeposit = useCallback(async () => {
    if (!depositAmount) {
      showError('Error', 'Ingresa un monto para depositar');
      return;
    }

    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) {
      showError('Error', 'Ingresa un monto válido mayor a 0');
      return;
    }

    if (amount > goal.target_amount - goal.current_amount) {
      showError('Error', `El monto excede el saldo restante ($${(goal.target_amount - goal.current_amount).toFixed(2)})`);
      return;
    }

    setIsDepositing(true);
    try {
      const result = await depositToGoal(goal.id, amount, 'manual', `Depósito de $${amount.toFixed(2)}`);
      if (result) {
        showSuccess('Depósito realizado', `$${amount.toFixed(2)} agregado a "${goal.name}"`);
        setDepositAmount('');
        setShowDepositModal(false);
        if (onDepositSuccess) onDepositSuccess();
      } else {
        showError('Error', 'No se pudo realizar el depósito');
      }
    } catch (err) {
      showError('Error', err instanceof Error ? err.message : 'Error al realizar el depósito');
    } finally {
      setIsDepositing(false);
    }
  }, [depositAmount, goal, depositToGoal, showSuccess, showError, onDepositSuccess]);

  // ============================================
  // DEPÓSITOS RÁPIDOS (QUINCENALES)
  // ============================================
  
  const handleQuickDeposit = useCallback(async (amount: number) => {
    if (amount > goal.target_amount - goal.current_amount) {
      showError('Error', `El monto excede el saldo restante ($${(goal.target_amount - goal.current_amount).toFixed(2)})`);
      return;
    }

    setIsDepositing(true);
    try {
      const result = await depositToGoal(goal.id, amount, 'manual', `Depósito de $${amount.toFixed(2)}`);
      if (result) {
        showSuccess('Depósito registrado', `$${amount.toFixed(2)} agregado a "${goal.name}"`);
        if (onDepositSuccess) onDepositSuccess();
      } else {
        showError('Error', 'No se pudo realizar el depósito');
      }
    } catch (err) {
      showError('Error', err instanceof Error ? err.message : 'Error al realizar el depósito');
    } finally {
      setIsDepositing(false);
    }
  }, [goal, depositToGoal, showSuccess, showError, onDepositSuccess]);

  // ============================================
  // ✅ MANEJO DE ELIMINACIÓN (CORREGIDO)
  // ============================================
  
  const handleDelete = useCallback(async () => {
    // ✅ Usar window.confirm (simple y efectivo)
    const confirmed = window.confirm(`¿Estás seguro de que quieres eliminar la meta "${goal.name}"? Esta acción no se puede deshacer.`);
    
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      const success = await deleteGoal(goal.id);
      if (success) {
        showSuccess('Meta eliminada', `"${goal.name}" ha sido eliminada correctamente`);
        if (onDelete) onDelete();
        // Recargar la página para actualizar la lista
        setTimeout(() => {
          window.location.reload();
        }, 500);
      } else {
        showError('Error', 'No se pudo eliminar la meta');
      }
    } catch (err) {
      console.error('Error eliminando meta:', err);
      showError('Error', err instanceof Error ? err.message : 'No se pudo eliminar la meta');
    } finally {
      setIsDeleting(false);
    }
  }, [goal, deleteGoal, showSuccess, showError, onDelete]);

  // ============================================
  // RENDERIZADO
  // ============================================
  
  const renderPriorityBadge = () => {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${priorityColors.bg} ${priorityColors.border} border`}>
        {priorityIcon}
        <span className={priorityColors.text}>{goal.priority.charAt(0).toUpperCase() + goal.priority.slice(1)}</span>
      </span>
    );
  };

  const renderStatusBadge = () => {
    if (isCompleted) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ backgroundColor: `${colors.success}20`, border: `1px solid ${colors.success}30` }}>
          <CheckCircle className="w-3 h-3" style={{ color: colors.success }} />
          <span style={{ color: colors.success }}>Completada 🎉</span>
        </span>
      );
    }
    if (isArchived) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ backgroundColor: `${colors.textSecondary}20`, border: `1px solid ${colors.textSecondary}30` }}>
          <Archive className="w-3 h-3" style={{ color: colors.textSecondary }} />
          <span style={{ color: colors.textSecondary }}>Archivada</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ backgroundColor: `${colors.primary}20`, border: `1px solid ${colors.primary}30` }}>
        <Target className="w-3 h-3" style={{ color: colors.primary }} />
        <span style={{ color: colors.primary }}>En progreso</span>
      </span>
    );
  };

  // ============================================
  // RENDERIZADO COMPACTO
  // ============================================
  
  if (compact) {
    return (
      <div
        className={`rounded-xl p-3 ${className}`}
        style={{ backgroundColor: `${colors.surface}cc`, border: `1px solid ${colors.border}` }}
      >
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">
            <span className="text-2xl">🎯</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium truncate" style={{ color: colors.text }}>
                {goal.name}
              </p>
              {renderStatusBadge()}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs" style={{ color: colors.textSecondary }}>
              <span>${goal.current_amount.toFixed(2)} / ${goal.target_amount.toFixed(2)}</span>
              <span>·</span>
              <span>{progress.toFixed(0)}%</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // RENDERIZADO PRINCIPAL
  // ============================================
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`space-y-4 ${className}`}
    >
      {/* Header con nombre y badges */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-2xl">🎯</span>
          <h3 className="font-semibold" style={{ color: colors.text }}>
            {goal.name}
          </h3>
          {renderPriorityBadge()}
          {renderStatusBadge()}
        </div>
        
        {/* ✅ ACCIONES */}
        <div className="flex items-center gap-1">
          {/* Botón Depositar - solo para metas activas */}
          {showActions && isActive && !isCompleted && (
            <button
              onClick={() => setShowDepositModal(true)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
              style={{ background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`, color: '#ffffff' }}
            >
              <Plus className="w-4 h-4" />
              Depositar
            </button>
          )}
          
          {/* ✅ Botón Editar - solo para metas activas */}
          {showActions && isActive && onUpdate && (
            <button
              onClick={onUpdate}
              className="p-2 rounded-lg transition-colors hover:bg-white/10"
              style={{ color: colors.textSecondary }}
              title="Editar meta"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
          
          {/* ✅ Botón Eliminar - ¡AHORA DISPONIBLE PARA TODAS LAS METAS! */}
          {showActions && !isCompleted && (
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-2 rounded-lg transition-colors hover:bg-red-500/10 disabled:opacity-50"
              style={{ color: colors.error }}
              title="Eliminar meta"
            >
              {isDeleting ? (
                <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: colors.error }} />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* ✅ Depósitos rápidos (quincenales) - solo para metas activas */}
      {showActions && isActive && !isCompleted && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium" style={{ color: colors.textSecondary }}>
            Depósito rápido:
          </span>
          <button
            onClick={() => handleQuickDeposit(5)}
            className="px-2 py-0.5 rounded text-xs font-medium transition-colors hover:scale-105"
            style={{ backgroundColor: `${colors.primary}15`, color: colors.primary }}
          >
            $5
          </button>
          <button
            onClick={() => handleQuickDeposit(10)}
            className="px-2 py-0.5 rounded text-xs font-medium transition-colors hover:scale-105"
            style={{ backgroundColor: `${colors.primary}15`, color: colors.primary }}
          >
            $10
          </button>
          <button
            onClick={() => handleQuickDeposit(20)}
            className="px-2 py-0.5 rounded text-xs font-medium transition-colors hover:scale-105"
            style={{ backgroundColor: `${colors.primary}15`, color: colors.primary }}
          >
            $20
          </button>
          <button
            onClick={() => handleQuickDeposit(50)}
            className="px-2 py-0.5 rounded text-xs font-medium transition-colors hover:scale-105"
            style={{ backgroundColor: `${colors.primary}15`, color: colors.primary }}
          >
            $50
          </button>
          <button
            onClick={() => handleQuickDeposit(123.45)}
            className="px-2 py-0.5 rounded text-xs font-medium transition-colors hover:scale-105"
            style={{ backgroundColor: `${colors.success}20`, color: colors.success }}
          >
            💰 Quincena
          </button>
        </div>
      )}

      {/* Categoría y fecha */}
      <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: colors.textSecondary }}>
        {goal.category && (
          <span className="flex items-center gap-1">
            <span className="w-3 h-3">📂</span>
            {goal.category}
          </span>
        )}
        {goal.target_date && (
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            Objetivo: {formatDate(goal.target_date)}
          </span>
        )}
        {goal.created_at && (
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Creada: {formatDate(goal.created_at)}
          </span>
        )}
      </div>

      {/* Barra de progreso */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-sm">
          <span style={{ color: colors.textSecondary }}>Progreso</span>
          <span className="font-medium" style={{ color: getProgressColor() }}>
            {progress.toFixed(1)}%
          </span>
        </div>
        <div className="w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: `${colors.border}` }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(progress, 100)}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ 
              background: `linear-gradient(90deg, ${getProgressColor()}, ${getProgressColor()}cc)`,
              boxShadow: progress >= 90 ? `0 0 15px ${getProgressColor()}40` : 'none',
            }}
          />
        </div>
      </div>

      {/* Métricas principales */}
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center p-2 rounded-lg" style={{ backgroundColor: `${colors.background}cc` }}>
          <p className="text-xs" style={{ color: colors.textSecondary }}>Acumulado</p>
          <p className="font-bold" style={{ color: colors.text }}>
            ${goal.current_amount.toFixed(2)}
          </p>
        </div>
        <div className="text-center p-2 rounded-lg" style={{ backgroundColor: `${colors.background}cc` }}>
          <p className="text-xs" style={{ color: colors.textSecondary }}>Objetivo</p>
          <p className="font-bold" style={{ color: colors.text }}>
            ${goal.target_amount.toFixed(2)}
          </p>
        </div>
        <div className="text-center p-2 rounded-lg" style={{ backgroundColor: `${colors.background}cc` }}>
          <p className="text-xs" style={{ color: colors.textSecondary }}>Restante</p>
          <p className="font-bold" style={{ color: remaining > 0 ? colors.warning : colors.success }}>
            ${Math.abs(remaining).toFixed(2)}
            {remaining < 0 && <span className="text-xs ml-1" style={{ color: colors.success }}>✅</span>}
          </p>
        </div>
      </div>

      {/* Proyección */}
      {showDetails && goal.days_remaining !== null && goal.days_remaining !== undefined && isActive && (
        <div 
          className="p-3 rounded-lg cursor-pointer transition-colors hover:bg-white/5"
          style={{ backgroundColor: `${colors.background}cc` }}
          onClick={() => setShowProjection(!showProjection)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" style={{ color: colors.primary }} />
              <span className="text-sm" style={{ color: colors.textSecondary }}>
                Proyección: {getDaysRemainingText()}
              </span>
            </div>
            <span className="text-xs" style={{ color: colors.textSecondary }}>
              {showProjection ? '▲' : '▼'}
            </span>
          </div>

          <AnimatePresence>
            {showProjection && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-3 pt-3 border-t space-y-2" style={{ borderColor: colors.border }}>
                  <div className="flex justify-between text-xs">
                    <span style={{ color: colors.textSecondary }}>Días restantes</span>
                    <span className="font-medium" style={{ color: colors.text }}>
                      {goal.days_remaining > 0 ? `${goal.days_remaining} días` : '¡Completada!'}
                    </span>
                  </div>
                  {goal.auto_save_amount && goal.auto_save_amount > 0 && (
                    <div className="flex justify-between text-xs">
                      <span style={{ color: colors.textSecondary }}>Ahorro automático</span>
                      <span className="font-medium" style={{ color: colors.success }}>
                        ${goal.auto_save_amount.toFixed(2)} / {goal.auto_save_frequency || 'mes'}
                      </span>
                    </div>
                  )}
                  {goal.estimated_completion_date && (
                    <div className="flex justify-between text-xs">
                      <span style={{ color: colors.textSecondary }}>Fecha estimada</span>
                      <span className="font-medium" style={{ color: colors.text }}>
                        {formatDate(goal.estimated_completion_date)}
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Mensaje de completado */}
      {isCompleted && (
        <div 
          className="p-3 rounded-lg text-center"
          style={{ backgroundColor: `${colors.success}15`, border: `1px solid ${colors.success}30` }}
        >
          <CheckCircle className="w-5 h-5 mx-auto mb-1" style={{ color: colors.success }} />
          <p className="text-sm font-medium" style={{ color: colors.success }}>
            🎉 ¡Meta completada!
          </p>
          {goal.completed_date && (
            <p className="text-xs mt-0.5" style={{ color: colors.textSecondary }}>
              Completada el {formatDate(goal.completed_date)}
            </p>
          )}
        </div>
      )}

      {/* Modal de depósito */}
      <AnimatePresence>
        {showDepositModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowDepositModal(false)} />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${colors.surface}cc, ${colors.surface}99)`,
                border: `1px solid ${colors.border}`,
                backdropFilter: 'blur(20px)'
              }}
            >
              <div className="p-6">
                <div className="text-center mb-4">
                  <div className="w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center" style={{ backgroundColor: `${colors.primary}20` }}>
                    <DollarSign className="w-8 h-8" style={{ color: colors.primary }} />
                  </div>
                  <h3 className="text-lg font-bold" style={{ color: colors.text }}>Depositar a "{goal.name}"</h3>
                  <p className="text-sm" style={{ color: colors.textSecondary }}>
                    Saldo actual: ${goal.current_amount.toFixed(2)} / ${goal.target_amount.toFixed(2)}
                  </p>
                  <p className="text-xs mt-1" style={{ color: colors.warning }}>
                    Restante: ${(goal.target_amount - goal.current_amount).toFixed(2)}
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm mb-1.5" style={{ color: colors.textSecondary }}>
                      Monto a depositar
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: colors.textSecondary }}>
                        $
                      </span>
                      <input
                        type="number"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        className="w-full rounded-lg px-4 py-2.5 pl-8 focus:outline-none transition-all duration-200"
                        style={{
                          backgroundColor: `${colors.background}cc`,
                          border: `1px solid ${colors.border}`,
                          color: colors.text,
                        }}
                        placeholder="0.00"
                        autoFocus
                        step="5"
                        min="1"
                        max={goal.target_amount - goal.current_amount}
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <NeonButton
                      type="button"
                      variant="secondary"
                      onClick={() => setShowDepositModal(false)}
                      fullWidth
                    >
                      Cancelar
                    </NeonButton>
                    <NeonButton
                      type="button"
                      variant="primary"
                      onClick={handleDeposit}
                      loading={isDepositing}
                      disabled={isDepositing || !depositAmount || parseFloat(depositAmount) <= 0}
                      fullWidth
                    >
                      Depositar
                    </NeonButton>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default GoalProgress;