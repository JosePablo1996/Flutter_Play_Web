// src/pages/GoalsPage.tsx
import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import { useGoals } from '../hooks/useGoals';
import { GoalList } from '../components/goals/GoalList';
import { GoalForm } from '../components/goals/GoalForm';
import { GoalProgress } from '../components/goals/GoalProgress';
import { GoalPriorityManager } from '../components/goals/GoalPriorityManager';
import { NeonButton } from '../components/UI/NeonButton';
import {
  Target,
  Plus,
  TrendingUp,
  Award,
  Crown,
  Star,
  Sparkles,
  BarChart3,
  X,
  Loader2,
  PiggyBank,
  Wallet,
  TrendingUp as TrendingUpIcon,
} from 'lucide-react';
import type { SavingGoal, PriorityLevel, GoalStatus } from '../services/goalService';

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

const GoalsPage: React.FC = () => {
  const { colors } = useTheme();
  const { showSuccess } = useNotification();
  
  const {
    goals,
    loading,
    summary,
    stats,
    refreshGoals,
    getActiveGoals,
    getCompletedGoals,
    calculateOverallProgress,
    calculateTotalSaved,
    calculateTotalTarget,
  } = useGoals();

  // Estados locales
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showPriorityManager, setShowPriorityManager] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<SavingGoal | null>(null);
  const [showGoalDetail, setShowGoalDetail] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'completed' | 'archived'>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityLevel | 'all'>('all');
  const [showStats, setShowStats] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [isRefreshing, setIsRefreshing] = useState(false);

  // ============================================
  // FUNCIONES DE MANEJO
  // ============================================
  

  const handleGoalSelect = useCallback((goal: SavingGoal) => {
    setSelectedGoal(goal);
    setShowGoalDetail(true);
  }, []);

  const handleGoalCreated = useCallback(() => {
    setShowCreateForm(false);
    refreshGoals();
    showSuccess('Meta creada', 'Tu meta de ahorro ha sido creada exitosamente');
  }, [refreshGoals, showSuccess]);

  const handleGoalUpdated = useCallback(() => {
    setShowCreateForm(false);
    setSelectedGoal(null);
    refreshGoals();
    showSuccess('Meta actualizada', 'Los cambios han sido guardados');
  }, [refreshGoals, showSuccess]);

  const handlePriorityUpdated = useCallback(() => {
    setShowPriorityManager(false);
    refreshGoals();
    showSuccess('Prioridades actualizadas', 'El orden de prioridades ha sido guardado');
  }, [refreshGoals, showSuccess]);

  // ============================================
  // RENDERIZADO DE SUB-COMPONENTES
  // ============================================
  
  const renderStatsSummary = () => {
    if (!summary) return null;
    
    const statsCards = [
      {
        label: 'Metas Totales',
        value: summary.total_goals,
        icon: <Target className="w-5 h-5" />,
        color: colors.primary,
      },
      {
        label: 'Activas',
        value: summary.active_goals,
        icon: <TrendingUp className="w-5 h-5" />,
        color: colors.success,
      },
      {
        label: 'Completadas',
        value: summary.completed_goals,
        icon: <Award className="w-5 h-5" />,
        color: colors.warning,
      },
      {
        label: 'Progreso Total',
        value: `${summary.overall_progress.toFixed(0)}%`,
        icon: <BarChart3 className="w-5 h-5" />,
        color: colors.info,
      },
    ];
    
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {statsCards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="rounded-xl p-4 backdrop-blur-sm"
            style={{
              backgroundColor: `${colors.surface}cc`,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${card.color}20` }}>
                <div style={{ color: card.color }}>{card.icon}</div>
              </div>
            </div>
            <p className="text-2xl font-bold" style={{ color: colors.text }}>
              {typeof card.value === 'number' ? card.value : card.value}
            </p>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>{card.label}</p>
          </motion.div>
        ))}
      </div>
    );
  };

  const renderFilterBar = () => {
    const filterOptions = [
      { value: 'all', label: 'Todas' },
      { value: 'active', label: 'Activas' },
      { value: 'completed', label: 'Completadas' },
      { value: 'archived', label: 'Archivadas' },
    ];
    
    const priorityOptions: { value: PriorityLevel | 'all'; label: string; icon: React.ReactNode }[] = [
      { value: 'all', label: 'Todas', icon: null },
      { value: 'alta', label: 'Alta', icon: <Crown className="w-3 h-3" /> },
      { value: 'media', label: 'Media', icon: <Star className="w-3 h-3" /> },
      { value: 'baja', label: 'Baja', icon: <Sparkles className="w-3 h-3" /> },
    ];
    
    return (
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <div className="flex items-center gap-1 p-1 rounded-lg" style={{ backgroundColor: `${colors.surface}cc` }}>
          {filterOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setActiveFilter(option.value as typeof activeFilter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                activeFilter === option.value
                  ? 'text-white'
                  : 'hover:bg-white/5'
              }`}
              style={{
                backgroundColor: activeFilter === option.value ? colors.primary : 'transparent',
                color: activeFilter === option.value ? '#ffffff' : colors.textSecondary,
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
        
        <div className="flex items-center gap-1 p-1 rounded-lg" style={{ backgroundColor: `${colors.surface}cc` }}>
          {priorityOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setPriorityFilter(option.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 flex items-center gap-1 ${
                priorityFilter === option.value
                  ? 'text-white'
                  : 'hover:bg-white/5'
              }`}
              style={{
                backgroundColor: priorityFilter === option.value ? colors.primary : 'transparent',
                color: priorityFilter === option.value ? '#ffffff' : colors.textSecondary,
              }}
            >
              {option.icon}
              {option.label}
            </button>
          ))}
        </div>
      </div>
    );
  };

  // ============================================
  // RENDERIZADO PRINCIPAL
  // ============================================
  
  if (loading && !goals.length) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: colors.background }}>
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" style={{ color: colors.primary }} />
          <p style={{ color: colors.textSecondary }}>Cargando metas de ahorro...</p>
        </div>
      </div>
    );
  }

  const activeGoals = getActiveGoals();
  const completedGoals = getCompletedGoals();
  const totalSaved = calculateTotalSaved();
  const totalTarget = calculateTotalTarget();
  const overallProgress = calculateOverallProgress();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen pb-8"
      style={{ backgroundColor: colors.background }}
    >
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl" style={{ backgroundColor: `${colors.primary}20` }}>
                <PiggyBank className="w-6 h-6" style={{ color: colors.primary }} />
              </div>
              <div>
                <h1 className="text-2xl font-bold" style={{ color: colors.text }}>
                  Mis Metas de Ahorro
                </h1>
                <p className="text-sm mt-1" style={{ color: colors.textSecondary }}>
                  {activeGoals.length} activas · {completedGoals.length} completadas
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <NeonButton
              onClick={() => setShowPriorityManager(true)}
              variant="secondary"
              disabled={goals.length === 0}
            >
              <Crown className="w-4 h-4 mr-2" />
              Prioridades
            </NeonButton>
            <NeonButton
              onClick={() => setShowCreateForm(true)}
              variant="primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Nueva Meta
            </NeonButton>
          </div>
        </div>

        {/* ✅ NUEVO - Resumen de progreso rediseñado */}
        <div className="mb-6 p-6 rounded-2xl backdrop-blur-sm relative overflow-hidden" 
          style={{ 
            backgroundColor: `${colors.surface}cc`, 
            border: `1px solid ${colors.border}`,
            boxShadow: `0 8px 32px rgba(0,0,0,0.08)`
          }}>
          {/* Efecto decorativo de fondo */}
          <div 
            className="absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl opacity-10"
            style={{ backgroundColor: colors.primary }}
          />
          <div 
            className="absolute bottom-0 left-0 w-48 h-48 rounded-full blur-3xl opacity-5"
            style={{ backgroundColor: colors.secondary }}
          />

          <div className="relative z-10">
            {/* Barra de progreso principal */}
            <div className="mb-5">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium" style={{ color: colors.textSecondary }}>
                  Progreso total
                </span>
                <span className="text-sm font-bold" style={{ color: colors.primary }}>
                  {overallProgress.toFixed(0)}%
                </span>
              </div>
              <div className="w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: `${colors.border}` }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(overallProgress, 100)}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ 
                    background: `linear-gradient(90deg, ${colors.primary}, ${colors.success})`,
                    boxShadow: `0 0 20px ${colors.primary}40`
                  }}
                />
              </div>
            </div>

            {/* Tarjetas de métricas con iconos - NUEVO DISEÑO */}
            <div className="grid grid-cols-3 gap-4">
              {/* Ahorrado */}
              <div className="rounded-xl p-4 text-center transition-all duration-300 hover:scale-[1.02] group" 
                style={{ 
                  backgroundColor: `${colors.success}10`,
                  border: `1px solid ${colors.success}20`,
                }}>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
                    style={{ backgroundColor: `${colors.success}20` }}>
                    <Wallet className="w-4 h-4" style={{ color: colors.success }} />
                  </div>
                  <span className="text-xs font-medium" style={{ color: colors.textSecondary }}>Ahorrado</span>
                </div>
                <p className="text-2xl font-bold" style={{ color: colors.success }}>
                  ${totalSaved.toFixed(2)}
                </p>
              </div>

              {/* Objetivo */}
              <div className="rounded-xl p-4 text-center transition-all duration-300 hover:scale-[1.02] group"
                style={{ 
                  backgroundColor: `${colors.primary}10`,
                  border: `1px solid ${colors.primary}20`,
                }}>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
                    style={{ backgroundColor: `${colors.primary}20` }}>
                    <Target className="w-4 h-4" style={{ color: colors.primary }} />
                  </div>
                  <span className="text-xs font-medium" style={{ color: colors.textSecondary }}>Objetivo</span>
                </div>
                <p className="text-2xl font-bold" style={{ color: colors.text }}>
                  ${totalTarget.toFixed(2)}
                </p>
              </div>

              {/* Progreso */}
              <div className="rounded-xl p-4 text-center transition-all duration-300 hover:scale-[1.02] group"
                style={{ 
                  backgroundColor: `${colors.warning}10`,
                  border: `1px solid ${colors.warning}20`,
                }}>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
                    style={{ backgroundColor: `${colors.warning}20` }}>
                    <TrendingUpIcon className="w-4 h-4" style={{ color: colors.warning }} />
                  </div>
                  <span className="text-xs font-medium" style={{ color: colors.textSecondary }}>Progreso</span>
                </div>
                <p className="text-2xl font-bold" style={{ color: colors.warning }}>
                  {overallProgress.toFixed(0)}%
                </p>
              </div>
            </div>

            {/* Línea decorativa */}
            <div className="mt-4 pt-3 border-t flex justify-center gap-6" style={{ borderColor: colors.border }}>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: colors.success }} />
                <span className="text-xs" style={{ color: colors.textSecondary }}>
                  ${totalSaved.toFixed(2)} ahorrados
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: colors.primary }} />
                <span className="text-xs" style={{ color: colors.textSecondary }}>
                  ${(totalTarget - totalSaved).toFixed(2)} restantes
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: colors.warning }} />
                <span className="text-xs" style={{ color: colors.textSecondary }}>
                  {activeGoals.length} metas activas
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Estadísticas (toggle) */}
        <button
          onClick={() => setShowStats(!showStats)}
          className="flex items-center gap-2 text-sm mb-4 transition-colors hover:opacity-80"
          style={{ color: colors.primary }}
        >
          <BarChart3 className="w-4 h-4" />
          {showStats ? 'Ocultar estadísticas' : 'Ver estadísticas detalladas'}
        </button>

        <AnimatePresence>
          {showStats && stats && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              {renderStatsSummary()}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filtros - ✅ SIN botón de refrescar */}
        {renderFilterBar()}

        {/* Lista de metas */}
        <GoalList
          statusFilter={activeFilter !== 'all' ? activeFilter as GoalStatus : 'all'}
          priorityFilter={priorityFilter !== 'all' ? priorityFilter : 'all'}
          onGoalSelect={handleGoalSelect}
          onGoalUpdate={refreshGoals}
        />
      </div>

      {/* Modal de creación/edición */}
      <GoalForm
        isOpen={showCreateForm}
        goal={selectedGoal || undefined}
        onClose={() => {
          setShowCreateForm(false);
          setSelectedGoal(null);
        }}
        onSuccess={selectedGoal ? handleGoalUpdated : handleGoalCreated}
      />

      {/* Modal de detalles de meta */}
      <AnimatePresence>
        {showGoalDetail && selectedGoal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowGoalDetail(false)} />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${colors.surface}cc, ${colors.surface}99)`,
                border: `1px solid ${colors.border}`,
                backdropFilter: 'blur(20px)'
              }}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold" style={{ color: colors.text }}>
                    Detalle de la Meta
                  </h3>
                  <button
                    onClick={() => setShowGoalDetail(false)}
                    className="p-1.5 rounded-lg transition-colors hover:bg-white/10"
                    style={{ color: colors.textSecondary }}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <GoalProgress
                  goal={selectedGoal}
                  showDetails={true}
                  showActions={true}
                  onDepositSuccess={() => {
                    refreshGoals();
                    showSuccess('Depósito realizado', 'El depósito se ha registrado exitosamente');
                  }}
                />
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => {
                      setShowGoalDetail(false);
                      setSelectedGoal(selectedGoal);
                      setShowCreateForm(true);
                    }}
                    className="flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    style={{ border: `1px solid ${colors.border}`, color: colors.textSecondary }}
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => setShowGoalDetail(false)}
                    className="flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    style={{ background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`, color: '#ffffff' }}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal de gestión de prioridades */}
      <GoalPriorityManager
        isOpen={showPriorityManager}
        onClose={() => setShowPriorityManager(false)}
        onUpdate={handlePriorityUpdated}
      />
    </motion.div>
  );
};

export default GoalsPage;