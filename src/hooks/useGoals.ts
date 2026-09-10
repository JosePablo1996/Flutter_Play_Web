// src/hooks/useGoals.ts
import { useState, useCallback, useRef } from 'react';
import { useGoals as useGoalsContext } from '../context/GoalsContext';
import { useNotification } from '../context/NotificationContext';
import type { SavingGoal, TransactionType } from '../services/goalService';

// ============================================
// TIPOS
// ============================================

export interface UseGoalsReturn {
  goals: SavingGoal[];
  loading: boolean;
  error: string | null;
  summary: {
    total_goals: number;
    active_goals: number;
    completed_goals: number;
    archived_goals: number;
    total_target_amount: number;
    total_current_amount: number;
    overall_progress: number;
  } | null;
  stats: {
    total_saved: number;
    total_target: number;
    total_goals: number;
    completed_goals: number;
    active_goals: number;
    average_progress: number;
    total_auto_save: number;
    monthly_auto_save: number;
    goals_by_priority: Record<string, number>;
    goals_by_status: Record<string, number>;
    goals_by_category: Record<string, number>;
  } | null;
  
  refreshGoals: () => Promise<void>;
  createGoal: (data: Omit<SavingGoal, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'progress_percentage' | 'remaining_amount' | 'is_completed'>) => Promise<SavingGoal | null>;
  updateGoal: (goalId: string, data: Partial<SavingGoal>) => Promise<SavingGoal | null>;
  deleteGoal: (goalId: string) => Promise<boolean>;
  depositToGoal: (goalId: string, amount: number, type: TransactionType, description?: string) => Promise<SavingGoal | null>;
  
  getGoal: (goalId: string) => SavingGoal | undefined;
  getGoalsByStatus: (status: string) => SavingGoal[];
  getGoalsByPriority: (priority: string) => SavingGoal[];
  getActiveGoals: () => SavingGoal[];
  getCompletedGoals: () => SavingGoal[];
  getGoalProgress: (goalId: string) => number;
  
  calculateTotalSaved: () => number;
  calculateTotalTarget: () => number;
  calculateOverallProgress: () => number;
  
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isDepositing: boolean;
}

const isValidTransactionType = (value: string): value is TransactionType => {
  const validTypes: TransactionType[] = ['auto', 'manual', 'surplus', 'bonus'];
  return validTypes.includes(value as TransactionType);
};

export const useGoals = (): UseGoalsReturn => {
  const context = useGoalsContext();
  const { showSuccess, showError } = useNotification();

  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isDepositing, setIsDepositing] = useState<boolean>(false);

  // ✅ REF para evitar peticiones duplicadas
  const isRefreshingRef = useRef<boolean>(false);

  const createGoal = useCallback(async (
    data: Omit<SavingGoal, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'progress_percentage' | 'remaining_amount' | 'is_completed'>
  ): Promise<SavingGoal | null> => {
    setIsCreating(true);
    try {
      console.log('📝 [useGoals] Creando meta:', data);
      const result = await context.createGoal(data);
      
      if (result) {
        console.log('✅ [useGoals] Meta creada:', result);
        showSuccess('Meta creada', `"${result.name}" creada exitosamente`);
      }
      return result;
    } catch (err: unknown) {
      console.error('❌ [useGoals] Error creando meta:', err);
      const errorMessage = err instanceof Error ? err.message : 'Error al crear la meta';
      showError('Error', errorMessage);
      return null;
    } finally {
      setIsCreating(false);
    }
  }, [context, showSuccess, showError]);

  const updateGoal = useCallback(async (
    goalId: string,
    data: Partial<SavingGoal>
  ): Promise<SavingGoal | null> => {
    setIsUpdating(true);
    try {
      console.log(`📝 [useGoals] Actualizando meta ${goalId}:`, data);
      const result = await context.updateGoal(goalId, data);
      
      if (result) {
        console.log(`✅ [useGoals] Meta ${goalId} actualizada:`, result);
        showSuccess('Meta actualizada', `"${result.name}" actualizada exitosamente`);
      }
      return result;
    } catch (err: unknown) {
      console.error(`❌ [useGoals] Error actualizando meta ${goalId}:`, err);
      const errorMessage = err instanceof Error ? err.message : 'Error al actualizar la meta';
      showError('Error', errorMessage);
      return null;
    } finally {
      setIsUpdating(false);
    }
  }, [context, showSuccess, showError]);

  const deleteGoal = useCallback(async (goalId: string): Promise<boolean> => {
    setIsDeleting(true);
    try {
      const goal = context.getGoal(goalId);
      console.log(`🗑️ [useGoals] Eliminando meta ${goalId}:`, goal?.name);
      
      const result = await context.deleteGoal(goalId);
      
      if (result && goal) {
        console.log(`✅ [useGoals] Meta ${goalId} eliminada`);
        showSuccess('Meta archivada', `"${goal.name}" ha sido archivada`);
      }
      return result;
    } catch (err: unknown) {
      console.error(`❌ [useGoals] Error eliminando meta ${goalId}:`, err);
      const errorMessage = err instanceof Error ? err.message : 'Error al eliminar la meta';
      showError('Error', errorMessage);
      return false;
    } finally {
      setIsDeleting(false);
    }
  }, [context, showSuccess, showError]);

  const depositToGoal = useCallback(async (
    goalId: string,
    amount: number,
    type: TransactionType,
    description?: string
  ): Promise<SavingGoal | null> => {
    setIsDepositing(true);
    try {
      const validType = isValidTransactionType(type) ? type : 'manual';
      
      console.log(`💰 [useGoals] Depositando $${amount} a meta ${goalId}`);
      
      const result = await context.depositToGoal(goalId, amount, validType, description);
      
      if (result) {
        console.log(`✅ [useGoals] Depósito realizado a meta ${goalId}:`, result);
        showSuccess('Depósito realizado', `$${amount.toFixed(2)} agregado a "${result.name}"`);
      }
      return result;
    } catch (err: unknown) {
      console.error(`❌ [useGoals] Error depositando a meta ${goalId}:`, err);
      const errorMessage = err instanceof Error ? err.message : 'Error al realizar el depósito';
      showError('Error', errorMessage);
      return null;
    } finally {
      setIsDepositing(false);
    }
  }, [context, showSuccess, showError]);

  // ✅ CORREGIDO: Evita peticiones duplicadas
  const refreshGoals = useCallback(async (): Promise<void> => {
    if (isRefreshingRef.current) {
      console.log('🔄 [useGoals] Ya hay una petición en curso, ignorando...');
      return;
    }

    isRefreshingRef.current = true;

    try {
      console.log('🔄 [useGoals] Refrescando metas...');
      await context.refreshGoals();
      console.log('✅ [useGoals] Metas refrescadas');
    } catch (err: unknown) {
      console.error('❌ [useGoals] Error refrescando metas:', err);
      const errorMessage = err instanceof Error ? err.message : 'Error al refrescar las metas';
      showError('Error', errorMessage);
    } finally {
      isRefreshingRef.current = false;
    }
  }, [context, showError]);

  const getGoal = useCallback((goalId: string): SavingGoal | undefined => {
    return context.getGoal(goalId);
  }, [context]);

  const getGoalsByStatus = useCallback((status: string): SavingGoal[] => {
    return context.getGoalsByStatus(status);
  }, [context]);

  const getGoalsByPriority = useCallback((priority: string): SavingGoal[] => {
    return context.getGoalsByPriority(priority);
  }, [context]);

  const getActiveGoals = useCallback((): SavingGoal[] => {
    return context.getActiveGoals();
  }, [context]);

  const getCompletedGoals = useCallback((): SavingGoal[] => {
    return context.getCompletedGoals();
  }, [context]);

  const getGoalProgress = useCallback((goalId: string): number => {
    return context.getGoalProgress(goalId);
  }, [context]);

  const calculateTotalSaved = useCallback((): number => {
    return context.calculateTotalSaved();
  }, [context]);

  const calculateTotalTarget = useCallback((): number => {
    return context.calculateTotalTarget();
  }, [context]);

  const calculateOverallProgress = useCallback((): number => {
    return context.calculateOverallProgress();
  }, [context]);

  return {
    goals: context.goals,
    loading: context.loading,
    error: context.error,
    summary: context.summary,
    stats: context.stats,
    
    refreshGoals,
    createGoal,
    updateGoal,
    deleteGoal,
    depositToGoal,
    
    getGoal,
    getGoalsByStatus,
    getGoalsByPriority,
    getActiveGoals,
    getCompletedGoals,
    getGoalProgress,
    
    calculateTotalSaved,
    calculateTotalTarget,
    calculateOverallProgress,
    
    isCreating,
    isUpdating,
    isDeleting,
    isDepositing,
  };
};

export default useGoals;