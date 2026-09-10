// src/components/goals/GoalList.tsx
import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import { useGoals } from '../../hooks/useGoals';
import { GoalProgress } from './GoalProgress';
import { GoalForm } from './GoalForm';
import { GoalPriorityManager } from './GoalPriorityManager';
import {
  Plus,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  Target,
  Award,
  Clock,
  Crown,
  Star,
  Sparkles,
  Loader2,
} from 'lucide-react';
import type { SavingGoal, GoalStatus, PriorityLevel } from '../../services/goalService';

// ============================================
// TIPOS
// ============================================

export interface GoalListProps {
  /** Filtrar por estado */
  statusFilter?: GoalStatus | 'all';
  /** Filtrar por prioridad */
  priorityFilter?: PriorityLevel | 'all';
  /** Callback cuando se selecciona una meta */
  onGoalSelect?: (goal: SavingGoal) => void;
  /** Callback cuando se actualiza una meta */
  onGoalUpdate?: () => void;
  /** Clase CSS adicional */
  className?: string;
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export const GoalList: React.FC<GoalListProps> = ({
  statusFilter: initialStatusFilter = 'all',
  priorityFilter: initialPriorityFilter = 'all',
  onGoalSelect,
  onGoalUpdate,
  className = '',
}) => {
  const { colors } = useTheme();
  const { showSuccess, showError } = useNotification();
  
  const {
    goals,
    loading,
    summary,
    refreshGoals,
    deleteGoal,
  } = useGoals();

  // Estados locales
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<GoalStatus | 'all'>(initialStatusFilter);
  const [priorityFilter, setPriorityFilter] = useState<PriorityLevel | 'all'>(initialPriorityFilter);
  const [sortBy, setSortBy] = useState<'priority' | 'progress' | 'target_amount' | 'created_at'>('priority');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingGoal | null>(null);
  const [showPriorityManager, setShowPriorityManager] = useState(false);
  const [expandedGoal, setExpandedGoal] = useState<string | null>(null);
  const [deletingGoalId, setDeletingGoalId] = useState<string | null>(null);

  // ============================================
  // FUNCIONES DE FILTRADO Y ORDENAMIENTO
  // ============================================
  
  const filteredGoals = useMemo(() => {
    let filtered = [...goals];
    
    // Filtrar por estado
    if (statusFilter !== 'all') {
      filtered = filtered.filter(g => g.status === statusFilter);
    }
    
    // Filtrar por prioridad
    if (priorityFilter !== 'all') {
      filtered = filtered.filter(g => g.priority === priorityFilter);
    }
    
    // Filtrar por término de búsqueda
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(g => 
        g.name.toLowerCase().includes(term) ||
        (g.category && g.category.toLowerCase().includes(term))
      );
    }
    
    // Ordenar
    filtered.sort((a, b) => {
      const priorityOrder = { alta: 0, media: 1, baja: 2 };
      
      switch (sortBy) {
        case 'priority': {
          const aWeight = priorityOrder[a.priority as keyof typeof priorityOrder] || 1;
          const bWeight = priorityOrder[b.priority as keyof typeof priorityOrder] || 1;
          return sortOrder === 'asc' ? aWeight - bWeight : bWeight - aWeight;
        }
        case 'progress': {
          const aProgress = a.progress_percentage || 0;
          const bProgress = b.progress_percentage || 0;
          return sortOrder === 'asc' ? aProgress - bProgress : bProgress - aProgress;
        }
        case 'target_amount': {
          return sortOrder === 'asc' ? a.target_amount - b.target_amount : b.target_amount - a.target_amount;
        }
        case 'created_at': {
          const aDate = new Date(a.created_at).getTime();
          const bDate = new Date(b.created_at).getTime();
          return sortOrder === 'asc' ? aDate - bDate : bDate - aDate;
        }
        default: {
          return 0;
        }
      }
    });
    
    return filtered;
  }, [goals, statusFilter, priorityFilter, searchTerm, sortBy, sortOrder]);

  // ============================================
  // HANDLERS
  // ============================================
  
  const handleDeleteGoal = useCallback(async (goal: SavingGoal) => {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar la meta "${goal.name}"?`)) {
      return;
    }
    
    setDeletingGoalId(goal.id);
    try {
      const success = await deleteGoal(goal.id);
      if (success) {
        showSuccess('Meta eliminada', `"${goal.name}" ha sido archivada`);
        if (onGoalUpdate) onGoalUpdate();
      } else {
        showError('Error', 'No se pudo eliminar la meta');
      }
    } catch (err) {
      showError('Error', err instanceof Error ? err.message : 'Error al eliminar la meta');
    } finally {
      setDeletingGoalId(null);
    }
  }, [deleteGoal, showSuccess, showError, onGoalUpdate]);

  const handleEditGoal = useCallback((goal: SavingGoal) => {
    setEditingGoal(goal);
    setShowCreateForm(true);
  }, []);

  const handleGoalCreated = useCallback(() => {
    setShowCreateForm(false);
    setEditingGoal(null);
    refreshGoals();
    if (onGoalUpdate) onGoalUpdate();
  }, [refreshGoals, onGoalUpdate]);

  const handleGoalUpdated = useCallback(() => {
    setShowCreateForm(false);
    setEditingGoal(null);
    refreshGoals();
    if (onGoalUpdate) onGoalUpdate();
  }, [refreshGoals, onGoalUpdate]);

  const toggleGoalExpand = useCallback((goalId: string) => {
    setExpandedGoal(prev => prev === goalId ? null : goalId);
  }, []);

  // ============================================
  // RENDERIZADO DE SUB-COMPONENTES
  // ============================================
  
  const renderStatusBadge = (status: GoalStatus) => {
    const config = {
      active: { label: 'Activa', color: colors.success, icon: Target },
      completed: { label: 'Completada', color: colors.primary, icon: Award },
      archived: { label: 'Archivada', color: colors.textSecondary, icon: Clock },
    };
    
    const { label, color, icon: Icon } = config[status] || config.active;
    
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs">
        <Icon className="w-3 h-3" style={{ color }} />
        <span style={{ color }}>{label}</span>
      </span>
    );
  };

  const renderPriorityBadge = (priority: PriorityLevel) => {
    const config = {
      alta: { label: 'Alta', color: colors.error, icon: Crown },
      media: { label: 'Media', color: colors.warning, icon: Star },
      baja: { label: 'Baja', color: colors.info, icon: Sparkles },
    };
    
    const { label, color, icon: Icon } = config[priority] || config.media;
    
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs">
        <Icon className="w-3 h-3" style={{ color }} />
        <span style={{ color }}>{label}</span>
      </span>
    );
  };

  const renderEmptyState = () => {
    const hasFilters = statusFilter !== 'all' || priorityFilter !== 'all' || searchTerm.trim();
    
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-12"
      >
        <div className="w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ backgroundColor: `${colors.primary}20` }}>
          <Target className="w-10 h-10" style={{ color: colors.primary }} />
        </div>
        <h3 className="font-medium mb-2" style={{ color: colors.text }}>
          {hasFilters ? 'No se encontraron metas' : 'No tienes metas de ahorro'}
        </h3>
        <p className="text-sm mb-4" style={{ color: colors.textSecondary }}>
          {hasFilters 
            ? 'Prueba con otros filtros o términos de búsqueda'
            : 'Crea tu primera meta de ahorro para comenzar a ahorrar'}
        </p>
        {!hasFilters && (
          <button
            onClick={() => setShowCreateForm(true)}
            className="px-4 py-2 rounded-xl text-sm font-medium transition-colors"
            style={{ background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`, color: '#ffffff' }}
          >
            <Plus className="w-4 h-4 inline mr-2" />
            Crear Meta
          </button>
        )}
      </motion.div>
    );
  };

  // ============================================
  // RENDERIZADO PRINCIPAL
  // ============================================
  
  if (loading && !goals.length) {
    return (
      <div className={`space-y-3 ${className}`}>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-xl p-4 animate-pulse"
            style={{ backgroundColor: `${colors.surface}cc`, border: `1px solid ${colors.border}` }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full" style={{ backgroundColor: `${colors.border}` }} />
              <div className="flex-1">
                <div className="h-4 rounded w-1/3" style={{ backgroundColor: `${colors.border}` }} />
                <div className="h-3 mt-1 rounded w-1/4" style={{ backgroundColor: `${colors.border}` }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header con resumen */}
      {summary && (
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5" style={{ color: colors.primary }} />
            <span className="font-medium" style={{ color: colors.text }}>
              {summary.total_goals} metas
            </span>
            <span className="text-xs" style={{ color: colors.textSecondary }}>
              · {summary.active_goals} activas
            </span>
            <span className="text-xs" style={{ color: colors.success }}>
              · {summary.completed_goals} completadas
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: colors.textSecondary }}>
              Progreso: {summary.overall_progress.toFixed(0)}%
            </span>
            <button
              onClick={() => setShowPriorityManager(true)}
              className="px-2 py-1 rounded-lg text-xs transition-colors hover:bg-white/10"
              style={{ color: colors.primary }}
            >
              <Crown className="w-3 h-3 inline mr-1" />
              Prioridades
            </button>
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              style={{ background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`, color: '#ffffff' }}
            >
              <Plus className="w-3 h-3 inline mr-1" />
              Nueva Meta
            </button>
          </div>
        </div>
      )}

      {/* Barra de búsqueda y filtros */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: colors.textSecondary }} />
            <input
              type="text"
              placeholder="Buscar metas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg px-4 py-2 pl-10 text-sm focus:outline-none transition-all duration-200"
              style={{
                backgroundColor: `${colors.surface}cc`,
                border: `1px solid ${colors.border}`,
                color: colors.text,
              }}
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="p-2 rounded-lg transition-colors hover:bg-white/10"
            style={{ color: colors.textSecondary }}
          >
            <Filter className="w-5 h-5" />
          </button>
          <button
            onClick={refreshGoals}
            className="p-2 rounded-lg transition-colors hover:bg-white/10"
            style={{ color: colors.textSecondary }}
          >
            <Loader2 className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Filtros expandibles */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap gap-2 pt-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as GoalStatus | 'all')}
                  className="rounded-lg px-3 py-1.5 text-sm focus:outline-none"
                  style={{
                    backgroundColor: `${colors.surface}cc`,
                    border: `1px solid ${colors.border}`,
                    color: colors.text,
                  }}
                >
                  <option value="all">Todos los estados</option>
                  <option value="active">Activas</option>
                  <option value="completed">Completadas</option>
                  <option value="archived">Archivadas</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value as PriorityLevel | 'all')}
                  className="rounded-lg px-3 py-1.5 text-sm focus:outline-none"
                  style={{
                    backgroundColor: `${colors.surface}cc`,
                    border: `1px solid ${colors.border}`,
                    color: colors.text,
                  }}
                >
                  <option value="all">Todas las prioridades</option>
                  <option value="alta">Alta</option>
                  <option value="media">Media</option>
                  <option value="baja">Baja</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="rounded-lg px-3 py-1.5 text-sm focus:outline-none"
                  style={{
                    backgroundColor: `${colors.surface}cc`,
                    border: `1px solid ${colors.border}`,
                    color: colors.text,
                  }}
                >
                  <option value="priority">Ordenar por prioridad</option>
                  <option value="progress">Ordenar por progreso</option>
                  <option value="target_amount">Ordenar por monto</option>
                  <option value="created_at">Ordenar por fecha</option>
                </select>

                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="px-3 py-1.5 rounded-lg text-sm transition-colors hover:bg-white/10"
                  style={{ color: colors.textSecondary }}
                >
                  {sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Lista de metas */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filteredGoals.length === 0 ? (
            renderEmptyState()
          ) : (
            filteredGoals.map((goal) => (
              <motion.div
                key={goal.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                layout
                className="rounded-xl overflow-hidden"
                style={{
                  backgroundColor: `${colors.surface}cc`,
                  border: `1px solid ${colors.border}`,
                }}
              >
                {/* Header de la meta */}
                <div 
                  className="p-4 cursor-pointer hover:bg-white/5 transition-colors"
                  onClick={() => toggleGoalExpand(goal.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      <span className="text-2xl">{goal.category ? '🎯' : '📌'}</span>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-medium truncate" style={{ color: colors.text }}>
                          {goal.name}
                        </h4>
                        {renderStatusBadge(goal.status)}
                        {renderPriorityBadge(goal.priority)}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 text-xs" style={{ color: colors.textSecondary }}>
                        <span>${goal.current_amount.toFixed(2)} / ${goal.target_amount.toFixed(2)}</span>
                        <span>·</span>
                        <span>{goal.progress_percentage.toFixed(0)}% completado</span>
                        {goal.days_remaining !== null && goal.days_remaining !== undefined && (
                          <>
                            <span>·</span>
                            <span className={goal.days_remaining < 30 ? 'text-amber-500' : ''}>
                              {goal.days_remaining} días restantes
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {onGoalSelect && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onGoalSelect(goal);
                          }}
                          className="p-1.5 rounded-lg transition-colors hover:bg-white/10"
                          style={{ color: colors.primary }}
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditGoal(goal);
                        }}
                        className="p-1.5 rounded-lg transition-colors hover:bg-white/10"
                        style={{ color: colors.info }}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                      {goal.status === 'active' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteGoal(goal);
                          }}
                          disabled={deletingGoalId === goal.id}
                          className="p-1.5 rounded-lg transition-colors hover:bg-white/10 disabled:opacity-50"
                          style={{ color: colors.error }}
                        >
                          {deletingGoalId === goal.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          )}
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleGoalExpand(goal.id);
                        }}
                        className="p-1.5 rounded-lg transition-colors hover:bg-white/10"
                        style={{ color: colors.textSecondary }}
                      >
                        {expandedGoal === goal.id ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Contenido expandido */}
                <AnimatePresence>
                  {expandedGoal === goal.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 pt-0 border-t" style={{ borderColor: colors.border }}>
                        <GoalProgress 
                          goal={goal}
                          compact={false}
                          showDetails={true}
                          onDepositSuccess={refreshGoals}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Modal de creación/edición */}
      <GoalForm
        isOpen={showCreateForm}
        goal={editingGoal || undefined}
        onClose={() => {
          setShowCreateForm(false);
          setEditingGoal(null);
        }}
        onSuccess={editingGoal ? handleGoalUpdated : handleGoalCreated}
      />

      {/* Modal de gestión de prioridades */}
      <GoalPriorityManager
        isOpen={showPriorityManager}
        onClose={() => setShowPriorityManager(false)}
        onUpdate={refreshGoals}
      />
    </div>
  );
};

export default GoalList;