// src/contexts/GoalsContext.tsx
import React, { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { goalService, type SavingGoal, type GoalSummary, type GoalStats } from '../services/goalService';
import type { TransactionType } from '../services/goalService';

// ============================================
// TIPOS
// ============================================

export interface GoalsContextType {
  goals: SavingGoal[];
  loading: boolean;
  error: string | null;
  summary: GoalSummary | null;
  stats: GoalStats | null;
  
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
}

// ============================================
// CONTEXTO
// ============================================

const GoalsContext = createContext<GoalsContextType | undefined>(undefined);

// ============================================
// PROVIDER
// ============================================

interface GoalsProviderProps {
  children: ReactNode;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

export const GoalsProvider: React.FC<GoalsProviderProps> = ({
  children,
  autoRefresh = true,
  refreshInterval = 60,
}) => {
  const { user, isAuthenticated } = useAuth();
  const { showError } = useNotification();

  const [goals, setGoals] = useState<SavingGoal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<GoalSummary | null>(null);
  const [stats, setStats] = useState<GoalStats | null>(null);
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isFirstLoadRef = useRef<boolean>(true);
  const isLoadingGoalsRef = useRef<boolean>(false);

  // ============================================
  // FUNCIONES DE CARGA
  // ============================================
  
  const loadGoals = useCallback(async (): Promise<void> => {
    if (!isAuthenticated || !user) {
      setGoals([]);
      setSummary(null);
      setStats(null);
      setLoading(false);
      return;
    }

    if (isLoadingGoalsRef.current) {
      console.log('🔄 [GoalsContext] Ya hay una petición en curso, ignorando...');
      return;
    }

    isLoadingGoalsRef.current = true;

    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 [GoalsContext] Cargando metas...');
      
      const [goalsData, summaryData, statsData] = await Promise.all([
        goalService.getGoals(),
        goalService.getGoalSummary(),
        goalService.getGoalStats(),
      ]);
      
      console.log(`✅ [GoalsContext] Metas cargadas: ${goalsData.length}`);
      
      setGoals(goalsData);
      setSummary(summaryData);
      setStats(statsData);
      
      isFirstLoadRef.current = false;
      
    } catch (err: unknown) {
      console.error('❌ [GoalsContext] Error cargando metas:', err);
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar las metas';
      setError(errorMessage);
      showError('Error', errorMessage);
    } finally {
      setLoading(false);
      isLoadingGoalsRef.current = false;
    }
  }, [isAuthenticated, user, showError]);

  // ============================================
  // FUNCIONES CRUD
  // ============================================
  
  const createGoal = useCallback(async (
    data: Omit<SavingGoal, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'progress_percentage' | 'remaining_amount' | 'is_completed'>
  ): Promise<SavingGoal | null> => {
    if (!isAuthenticated || !user) {
      showError('Error', 'Debes iniciar sesión para crear metas');
      return null;
    }

    try {
      setLoading(true);
      console.log('📝 [GoalsContext] Creando meta:', data);
      
      const newGoal = await goalService.createGoal(data);
      
      if (newGoal) {
        console.log('✅ [GoalsContext] Meta creada:', newGoal);
        setGoals(prev => [...prev, newGoal]);
        
        const [newSummary, newStats] = await Promise.all([
          goalService.getGoalSummary(),
          goalService.getGoalStats(),
        ]);
        
        setSummary(newSummary);
        setStats(newStats);
        
        return newGoal;
      }
      
      console.log('⚠️ [GoalsContext] No se recibió la meta, recargando...');
      await loadGoals();
      return null;
      
    } catch (err: unknown) {
      console.error('❌ [GoalsContext] Error creando meta:', err);
      console.log('🔄 [GoalsContext] Intentando recargar metas después del error...');
      await loadGoals();
      
      const errorMessage = err instanceof Error ? err.message : 'Error al crear la meta';
      showError('Error', errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, showError, loadGoals]);

  const updateGoal = useCallback(async (
    goalId: string,
    data: Partial<SavingGoal>
  ): Promise<SavingGoal | null> => {
    if (!isAuthenticated || !user) {
      showError('Error', 'Debes iniciar sesión para actualizar metas');
      return null;
    }

    try {
      setLoading(true);
      console.log(`📝 [GoalsContext] Actualizando meta ${goalId}:`, data);
      
      const updatedGoal = await goalService.updateGoal(goalId, data);
      
      if (updatedGoal) {
        console.log(`✅ [GoalsContext] Meta ${goalId} actualizada:`, updatedGoal);
        setGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g));
        
        const [newSummary, newStats] = await Promise.all([
          goalService.getGoalSummary(),
          goalService.getGoalStats(),
        ]);
        
        setSummary(newSummary);
        setStats(newStats);
        
        return updatedGoal;
      }
      
      return null;
    } catch (err: unknown) {
      console.error(`❌ [GoalsContext] Error actualizando meta ${goalId}:`, err);
      const errorMessage = err instanceof Error ? err.message : 'Error al actualizar la meta';
      showError('Error', errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, showError]);

  const deleteGoal = useCallback(async (goalId: string): Promise<boolean> => {
    if (!isAuthenticated || !user) {
      showError('Error', 'Debes iniciar sesión para eliminar metas');
      return false;
    }

    try {
      setLoading(true);
      console.log(`🗑️ [GoalsContext] Eliminando meta ${goalId}`);
      
      const success = await goalService.deleteGoal(goalId);
      
      if (success) {
        console.log(`✅ [GoalsContext] Meta ${goalId} eliminada`);
        setGoals(prev => prev.filter(g => g.id !== goalId));
        
        const [newSummary, newStats] = await Promise.all([
          goalService.getGoalSummary(),
          goalService.getGoalStats(),
        ]);
        
        setSummary(newSummary);
        setStats(newStats);
        
        return true;
      }
      
      return false;
    } catch (err: unknown) {
      console.error(`❌ [GoalsContext] Error eliminando meta ${goalId}:`, err);
      const errorMessage = err instanceof Error ? err.message : 'Error al eliminar la meta';
      showError('Error', errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, showError]);

  const depositToGoal = useCallback(async (
    goalId: string,
    amount: number,
    type: TransactionType,
    description?: string
  ): Promise<SavingGoal | null> => {
    if (!isAuthenticated || !user) {
      showError('Error', 'Debes iniciar sesión para realizar depósitos');
      return null;
    }

    try {
      setLoading(true);
      console.log(`💰 [GoalsContext] Depositando $${amount} a meta ${goalId}`);
      
      const updatedGoal = await goalService.depositToGoal(goalId, amount, type, description);
      
      if (updatedGoal) {
        console.log(`✅ [GoalsContext] Depósito realizado a meta ${goalId}:`, updatedGoal);
        setGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g));
        
        const [newSummary, newStats] = await Promise.all([
          goalService.getGoalSummary(),
          goalService.getGoalStats(),
        ]);
        
        setSummary(newSummary);
        setStats(newStats);
        
        return updatedGoal;
      }
      
      return null;
    } catch (err: unknown) {
      console.error(`❌ [GoalsContext] Error depositando a meta ${goalId}:`, err);
      const errorMessage = err instanceof Error ? err.message : 'Error al realizar el depósito';
      showError('Error', errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user, showError]);

  // ============================================
  // FUNCIONES DE CONSULTA
  // ============================================
  
  const getGoal = useCallback((goalId: string): SavingGoal | undefined => {
    return goals.find(g => g.id === goalId);
  }, [goals]);

  const getGoalsByStatus = useCallback((status: string): SavingGoal[] => {
    return goals.filter(g => g.status === status);
  }, [goals]);

  const getGoalsByPriority = useCallback((priority: string): SavingGoal[] => {
    return goals.filter(g => g.priority === priority);
  }, [goals]);

  const getActiveGoals = useCallback((): SavingGoal[] => {
    return goals.filter(g => g.status === 'active');
  }, [goals]);

  const getCompletedGoals = useCallback((): SavingGoal[] => {
    return goals.filter(g => g.status === 'completed');
  }, [goals]);

  const getGoalProgress = useCallback((goalId: string): number => {
    const goal = goals.find(g => g.id === goalId);
    return goal ? goal.progress_percentage || 0 : 0;
  }, [goals]);

  // ============================================
  // FUNCIONES DE ESTADÍSTICAS
  // ============================================
  
  const calculateTotalSaved = useCallback((): number => {
    return goals.reduce((sum, g) => sum + g.current_amount, 0);
  }, [goals]);

  const calculateTotalTarget = useCallback((): number => {
    return goals.reduce((sum, g) => sum + g.target_amount, 0);
  }, [goals]);

  const calculateOverallProgress = useCallback((): number => {
    const total = calculateTotalTarget();
    if (total === 0) return 0;
    return (calculateTotalSaved() / total) * 100;
  }, [calculateTotalSaved, calculateTotalTarget]);

  // ============================================
  // REFRESH
  // ============================================
  
  const refreshGoals = useCallback(async (): Promise<void> => {
    await loadGoals();
  }, [loadGoals]);

  // ============================================
  // EFECTOS
  // ============================================
  
  useEffect(() => {
    let isMounted = true;
    
    if (isAuthenticated && user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadGoals();
    } else {
      const clearState = (): void => {
        if (isMounted) {
          setGoals([]);
          setSummary(null);
          setStats(null);
          setLoading(false);
          setError(null);
        }
      };
      clearState();
    }
    
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (refreshTimerRef.current) {
      clearInterval(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
    
    if (autoRefresh && isAuthenticated && refreshInterval > 0) {
      console.log(`🔄 [GoalsContext] Auto-refresh configurado cada ${refreshInterval}s`);
      
      const timer = setInterval(() => {
        console.log('🔄 [GoalsContext] Ejecutando auto-refresh...');
        loadGoals();
      }, refreshInterval * 1000);
      
      refreshTimerRef.current = timer;
      
      return () => {
        if (timer) {
          clearInterval(timer);
        }
        refreshTimerRef.current = null;
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh, isAuthenticated, refreshInterval]);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
  }, []);

  // ============================================
  // VALOR DEL CONTEXTO
  // ============================================
  
  const value: GoalsContextType = {
    goals,
    loading,
    error,
    summary,
    stats,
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
  };

  return (
    <GoalsContext.Provider value={value}>
      {children}
    </GoalsContext.Provider>
  );
};

// ============================================
// HOOK PERSONALIZADO
// ============================================

// eslint-disable-next-line react-refresh/only-export-components
export const useGoals = (): GoalsContextType => {
  const context = useContext(GoalsContext);
  if (context === undefined) {
    throw new Error('useGoals must be used within a GoalsProvider');
  }
  return context;
};

// ============================================
// EXPORTACIÓN ÚNICA PARA FAST REFRESH
// ============================================

// ✅ Exportación por defecto del Provider (para Fast Refresh)
const GoalsContextExport = {
  Provider: GoalsProvider,
  useGoals,
};

export default GoalsContextExport;