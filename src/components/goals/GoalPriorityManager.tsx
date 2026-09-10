// src/components/goals/GoalPriorityManager.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import { useGoals } from '../../hooks/useGoals';
import { NeonButton } from '../../components/UI/NeonButton';
import {
  X,
  Crown,
  Star,
  Sparkles,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Loader2,
  Save,
  Target
} from 'lucide-react';
import type { SavingGoal, PriorityLevel } from '../../services/goalService';

// ============================================
// TIPOS
// ============================================

export interface GoalPriorityManagerProps {
  /** Si el modal está abierto */
  isOpen: boolean;
  /** Callback al cerrar */
  onClose: () => void;
  /** Callback al actualizar */
  onUpdate: () => void;
}

interface GoalWithPriority extends SavingGoal {
  tempPriority?: PriorityLevel;
}

// Configuración de prioridades
const PRIORITY_CONFIG: Record<PriorityLevel, { label: string; icon: React.ReactNode; color: string; order: number }> = {
  alta: { label: 'Alta', icon: <Crown className="w-4 h-4" />, color: '#EF4444', order: 0 },
  media: { label: 'Media', icon: <Star className="w-4 h-4" />, color: '#F59E0B', order: 1 },
  baja: { label: 'Baja', icon: <Sparkles className="w-4 h-4" />, color: '#3B82F6', order: 2 },
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export const GoalPriorityManager: React.FC<GoalPriorityManagerProps> = ({
  isOpen,
  onClose,
  onUpdate,
}) => {
  const { colors } = useTheme();
  const { showSuccess, showError } = useNotification();
  const { goals, loading, updateGoal, refreshGoals } = useGoals();

  // Estados
  const [goalList, setGoalList] = useState<GoalWithPriority[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<string | null>(null);
  const [dragOverGoal, setDragOverGoal] = useState<string | null>(null);

  // ============================================
  // INICIALIZACIÓN
  // ============================================
  
  useEffect(() => {
    if (isOpen && goals.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGoalList(goals.map(g => ({ ...g, tempPriority: g.priority })));
      setHasChanges(false);
    }
  }, [isOpen, goals]);

  // ============================================
  // FUNCIONES DE ORDENAMIENTO
  // ============================================
  
  const getGoalsByPriority = useCallback((list: GoalWithPriority[]) => {
    const priorityOrder = { alta: 0, media: 1, baja: 2 };
    return [...list].sort((a, b) => {
      const aPriority = a.tempPriority || a.priority;
      const bPriority = b.tempPriority || b.priority;
      return (priorityOrder[aPriority as keyof typeof priorityOrder] || 1) - 
             (priorityOrder[bPriority as keyof typeof priorityOrder] || 1);
    });
  }, []);

  // ============================================
  // MANEJO DE CAMBIOS DE PRIORIDAD
  // ============================================
  
  const handlePriorityChange = useCallback((goalId: string, newPriority: PriorityLevel) => {
    setGoalList(prev => {
      const updated = prev.map(g => {
        if (g.id === goalId) {
          return { ...g, tempPriority: newPriority };
        }
        return g;
      });
      setHasChanges(true);
      return updated;
    });
  }, []);

  const handleMoveUp = useCallback((goalId: string) => {
    setGoalList(prev => {
      const sorted = getGoalsByPriority(prev);
      const index = sorted.findIndex(g => g.id === goalId);
      if (index <= 0) return prev;
      
      const currentGoal = sorted[index];
      const previousGoal = sorted[index - 1];
      
      const currentPriority = currentGoal.tempPriority || currentGoal.priority;
      const previousPriority = previousGoal.tempPriority || previousGoal.priority;
      
      const updated = prev.map(g => {
        if (g.id === currentGoal.id) {
          return { ...g, tempPriority: previousPriority };
        }
        if (g.id === previousGoal.id) {
          return { ...g, tempPriority: currentPriority };
        }
        return g;
      });
      
      setHasChanges(true);
      return updated;
    });
  }, [getGoalsByPriority]);

  const handleMoveDown = useCallback((goalId: string) => {
    setGoalList(prev => {
      const sorted = getGoalsByPriority(prev);
      const index = sorted.findIndex(g => g.id === goalId);
      if (index >= sorted.length - 1) return prev;
      
      const currentGoal = sorted[index];
      const nextGoal = sorted[index + 1];
      
      const currentPriority = currentGoal.tempPriority || currentGoal.priority;
      const nextPriority = nextGoal.tempPriority || nextGoal.priority;
      
      const updated = prev.map(g => {
        if (g.id === currentGoal.id) {
          return { ...g, tempPriority: nextPriority };
        }
        if (g.id === nextGoal.id) {
          return { ...g, tempPriority: currentPriority };
        }
        return g;
      });
      
      setHasChanges(true);
      return updated;
    });
  }, [getGoalsByPriority]);

  // ============================================
  // MANEJO DE DRAG & DROP - CON DOBLE CAST
  // ============================================
  
  const handleDragStart = useCallback((e: React.DragEvent<HTMLDivElement>, goalId: string) => {
    e.dataTransfer.setData('goalId', goalId);
    setSelectedGoal(goalId);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>, goalId: string) => {
    e.preventDefault();
    setDragOverGoal(goalId);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverGoal(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>, targetGoalId: string) => {
    e.preventDefault();
    setDragOverGoal(null);
    
    const sourceGoalId = e.dataTransfer.getData('goalId');
    if (sourceGoalId === targetGoalId) return;
    
    setGoalList(prev => {
      const sourceGoal = prev.find(g => g.id === sourceGoalId);
      const targetGoal = prev.find(g => g.id === targetGoalId);
      
      if (!sourceGoal || !targetGoal) return prev;
      
      const sourcePriority = sourceGoal.tempPriority || sourceGoal.priority;
      const targetPriority = targetGoal.tempPriority || targetGoal.priority;
      
      const updated = prev.map(g => {
        if (g.id === sourceGoalId) {
          return { ...g, tempPriority: targetPriority };
        }
        if (g.id === targetGoalId) {
          return { ...g, tempPriority: sourcePriority };
        }
        return g;
      });
      
      setHasChanges(true);
      return updated;
    });
    
    setSelectedGoal(null);
  }, []);

  // ============================================
  // FUNCIONES DE MANEJO DE EVENTOS CON DOBLE CAST
  // ============================================
  
  // Estas funciones envuelven los handlers y aplican el doble cast
  const onDragStart = useCallback((e: React.DragEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>, goalId: string) => {
    // Convertir a DragEvent usando unknown para evitar warnings de TypeScript
    const dragEvent = e as unknown as React.DragEvent<HTMLDivElement>;
    handleDragStart(dragEvent, goalId);
  }, [handleDragStart]);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>, goalId: string) => {
    const dragEvent = e as unknown as React.DragEvent<HTMLDivElement>;
    handleDragOver(dragEvent, goalId);
  }, [handleDragOver]);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>, goalId: string) => {
    const dragEvent = e as unknown as React.DragEvent<HTMLDivElement>;
    handleDrop(dragEvent, goalId);
  }, [handleDrop]);

  // ============================================
  // GUARDAR CAMBIOS
  // ============================================
  
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    
    try {
      const changedGoals = goalList.filter(g => g.tempPriority && g.tempPriority !== g.priority);
      
      if (changedGoals.length === 0) {
        showError('Sin cambios', 'No hay cambios para guardar');
        setIsSaving(false);
        return;
      }
      
      let successCount = 0;
      for (const goal of changedGoals) {
        const success = await updateGoal(goal.id, { priority: goal.tempPriority as PriorityLevel });
        if (success) successCount++;
      }
      
      if (successCount === changedGoals.length) {
        showSuccess('Prioridades actualizadas', `Se actualizaron ${successCount} metas`);
        await refreshGoals();
        setHasChanges(false);
        onUpdate();
        onClose();
      } else {
        showError('Error parcial', `Se actualizaron ${successCount} de ${changedGoals.length} metas`);
      }
    } catch (err) {
      showError('Error', err instanceof Error ? err.message : 'Error al actualizar prioridades');
    } finally {
      setIsSaving(false);
    }
  }, [goalList, updateGoal, refreshGoals, showSuccess, showError, onUpdate, onClose]);

  // ============================================
  // RENDERIZADO DE SUB-COMPONENTES
  // ============================================
  
  const renderPrioritySelector = (goal: GoalWithPriority) => {
    const currentPriority = goal.tempPriority || goal.priority;
    
    return (
      <div className="flex items-center gap-1">
        {Object.entries(PRIORITY_CONFIG).map(([key, config]) => {
          const isSelected = currentPriority === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handlePriorityChange(goal.id, key as PriorityLevel)}
              className={`p-1.5 rounded-lg transition-all duration-200 ${
                isSelected ? 'border-2 shadow-lg scale-110' : 'border hover:bg-white/5'
              }`}
              style={{
                borderColor: isSelected ? config.color : colors.border,
                backgroundColor: isSelected ? `${config.color}20` : 'transparent',
              }}
              title={config.label}
            >
              <span style={{ color: isSelected ? config.color : colors.textSecondary }}>
                {config.icon}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  // ============================================
  // RENDERIZADO PRINCIPAL
  // ============================================
  
  if (!isOpen) return null;

  const sortedGoals = getGoalsByPriority(goalList);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="relative w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${colors.surface}cc, ${colors.surface}99)`,
          border: `1px solid ${colors.border}`,
          backdropFilter: 'blur(20px)'
        }}
      >
        {/* Header */}
        <div className="relative px-6 py-4 border-b" style={{ borderColor: colors.border }}>
          <div className="absolute top-0 left-0 right-0 h-1" style={{ background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})` }} />
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl" style={{ backgroundColor: `${colors.primary}20` }}>
                <Crown className="w-5 h-5" style={{ color: colors.primary }} />
              </div>
              <div>
                <h2 className="text-xl font-bold" style={{ color: colors.text }}>
                  Gestionar Prioridades
                </h2>
                <p className="text-xs" style={{ color: colors.textSecondary }}>
                  Arrastra o usa los botones para reordenar tus metas
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg transition-colors hover:bg-white/10"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" style={{ color: colors.textSecondary }} />
            </button>
          </div>
        </div>

        {/* Contenido */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="w-12 h-12 animate-spin mx-auto" style={{ color: colors.primary }} />
              <p className="text-sm mt-4" style={{ color: colors.textSecondary }}>Cargando metas...</p>
            </div>
          ) : sortedGoals.length === 0 ? (
            <div className="text-center py-12">
              <Target className="w-12 h-12 mx-auto mb-3" style={{ color: colors.textSecondary }} />
              <p className="text-sm" style={{ color: colors.textSecondary }}>No tienes metas activas para priorizar</p>
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                Crea metas de ahorro para gestionar sus prioridades
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Leyenda de prioridades */}
              <div className="flex items-center justify-center gap-4 mb-4 text-xs" style={{ color: colors.textSecondary }}>
                <span className="flex items-center gap-1">
                  <Crown className="w-3 h-3" style={{ color: PRIORITY_CONFIG.alta.color }} />
                  Alta
                </span>
                <span className="flex items-center gap-1">
                  <Star className="w-3 h-3" style={{ color: PRIORITY_CONFIG.media.color }} />
                  Media
                </span>
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3" style={{ color: PRIORITY_CONFIG.baja.color }} />
                  Baja
                </span>
              </div>

              {/* Lista de metas */}
              {sortedGoals.map((goal, index) => {
                const currentPriority = goal.tempPriority || goal.priority;
                const config = PRIORITY_CONFIG[currentPriority as keyof typeof PRIORITY_CONFIG];
                const isDragging = selectedGoal === goal.id;
                const isDragOver = dragOverGoal === goal.id;

                return (
                  <motion.div
                    key={goal.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`rounded-xl p-3 transition-all duration-200 ${
                      isDragging ? 'opacity-50' : ''
                    } ${isDragOver ? 'ring-2' : ''}`}
                    style={{
                      backgroundColor: isDragOver ? `${config.color}15` : `${colors.background}cc`,
                      border: `1px solid ${isDragOver ? config.color : colors.border}`,
                      boxShadow: isDragOver ? `0 0 20px ${config.color}20` : 'none',
                    }}
                    draggable
                    // ✅ DOBLE CAST para evitar warnings de TypeScript
                    onDragStart={(e) => onDragStart(e as unknown as React.DragEvent<HTMLDivElement>, goal.id)}
                    onDragOver={(e) => onDragOver(e as React.DragEvent<HTMLDivElement>, goal.id)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => onDrop(e as React.DragEvent<HTMLDivElement>, goal.id)}
                  >
                    <div className="flex items-center gap-3">
                      {/* Handle de arrastre */}
                      <div 
                        className="cursor-grab active:cursor-grabbing p-1 rounded-lg hover:bg-white/5 transition-colors"
                        style={{ color: colors.textSecondary }}
                      >
                        <GripVertical className="w-5 h-5" />
                      </div>

                      {/* Número de orden */}
                      <div className="w-6 text-center text-xs font-medium" style={{ color: colors.textSecondary }}>
                        #{index + 1}
                      </div>

                      {/* Nombre de la meta */}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate" style={{ color: colors.text }}>
                          {goal.name}
                        </p>
                        <p className="text-xs" style={{ color: colors.textSecondary }}>
                          ${goal.current_amount.toFixed(2)} / ${goal.target_amount.toFixed(2)}
                        </p>
                      </div>

                      {/* Selector de prioridad */}
                      {renderPrioritySelector(goal)}

                      {/* Botones de movimiento */}
                      <div className="flex flex-col gap-0.5">
                        <button
                          onClick={() => handleMoveUp(goal.id)}
                          disabled={index === 0}
                          className="p-1 rounded transition-colors hover:bg-white/10 disabled:opacity-30"
                          style={{ color: colors.textSecondary }}
                          title="Mover arriba"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleMoveDown(goal.id)}
                          disabled={index === sortedGoals.length - 1}
                          className="p-1 rounded transition-colors hover:bg-white/10 disabled:opacity-30"
                          style={{ color: colors.textSecondary }}
                          title="Mover abajo"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer con acciones */}
        <div className="px-6 py-4 border-t flex gap-3" style={{ borderColor: colors.border }}>
          <NeonButton
            type="button"
            variant="secondary"
            onClick={onClose}
            fullWidth
          >
            Cancelar
          </NeonButton>
          <NeonButton
            type="button"
            variant="primary"
            onClick={handleSave}
            loading={isSaving}
            disabled={!hasChanges || isSaving || loading}
            fullWidth
          >
            <Save className="w-4 h-4 mr-2" />
            Guardar cambios
          </NeonButton>
        </div>
      </motion.div>
    </div>
  );
};

export default GoalPriorityManager;