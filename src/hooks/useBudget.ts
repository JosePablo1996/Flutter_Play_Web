// src/hooks/useBudget.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNotification } from '../context/NotificationContext';
import { budgetService, type BudgetWithSpent, type CategoryBudgetStatus, type BudgetSummary } from '../services/budgetService';

// ============================================
// TIPOS
// ============================================

export type BudgetState = 'idle' | 'loading' | 'success' | 'error';

export interface UseBudgetReturn {
  // Estado
  budgets: BudgetWithSpent[];
  summary: BudgetSummary | null;
  loading: boolean;
  error: string | null;
  refreshing: boolean;
  
  // Estado de categoría individual
  getCategoryStatus: (category: string) => CategoryBudgetStatus | null;
  getCategoryBudget: (category: string) => BudgetWithSpent | null;
  
  // Acciones
  refreshBudgets: () => Promise<void>;
  createBudget: (data: { category: string; amount: number; period?: string }) => Promise<BudgetWithSpent | null>;
  updateBudget: (category: string, data: { amount?: number; period?: string }) => Promise<BudgetWithSpent | null>;
  deleteBudget: (category: string) => Promise<boolean>;
  initializeDefaults: () => Promise<boolean>;
  
  // Alertas
  alerts: Array<{ category: string; message: string; level: 'warning' | 'danger' }>;
  hasAlerts: boolean;
  hasExceeded: boolean;
  
  // Estadísticas rápidas
  totalBudget: number;
  totalSpent: number;
  totalRemaining: number;
  averagePercentage: number;
  
  // Utilidades
  isBudgetExceeded: (category: string) => boolean;
  isNearLimit: (category: string) => boolean;
  getBudgetProgress: (category: string) => number;
  reset: () => void;
}

// ============================================
// HOOK PRINCIPAL
// ============================================

export const useBudget = (autoRefresh: boolean = true, refreshInterval: number = 60): UseBudgetReturn => {
  const { showSuccess, showError } = useNotification();
  
  // Estados principales
  const [budgets, setBudgets] = useState<BudgetWithSpent[]>([]);
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [categoryStatusMap, setCategoryStatusMap] = useState<Record<string, CategoryBudgetStatus>>({});
  
  // Refs
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isMounted = useRef(true);

  // ============================================
  // FUNCIONES DE CARGA DE DATOS
  // ============================================
  
  const loadBudgets = useCallback(async (showRefreshing: boolean = false) => {
    if (!isMounted.current) return;
    
    try {
      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      
      // Obtener resumen de presupuestos
      const summaryData = await budgetService.getBudgetSummary();
      
      if (!isMounted.current) return;
      
      setBudgets(summaryData);
      setSummary({
        total_budget: summaryData.reduce((sum, b) => sum + b.amount, 0),
        total_spent: summaryData.reduce((sum, b) => sum + b.spent, 0),
        total_remaining: summaryData.reduce((sum, b) => sum + b.remaining, 0),
        average_percentage: summaryData.length > 0 
          ? summaryData.reduce((sum, b) => sum + b.percentage, 0) / summaryData.length 
          : 0,
        categories_count: summaryData.length,
        exceeded_count: summaryData.filter(b => b.isOverBudget).length,
        alert_count: summaryData.filter(b => b.isNearLimit && !b.isOverBudget).length,
        status: summaryData.some(b => b.isOverBudget) ? 'danger' 
          : summaryData.some(b => b.isNearLimit) ? 'warning' 
          : 'success',
        categories: summaryData,
        currency: 'USD',
      });
      
      // Cargar estados individuales de cada categoría
      const statusMap: Record<string, CategoryBudgetStatus> = {};
      for (const budget of summaryData) {
        try {
          const status = await budgetService.getCategoryStatus(budget.category);
          statusMap[budget.category] = status;
        } catch (err) {
          console.warn(`Error loading status for ${budget.category}:`, err);
        }
      }
      setCategoryStatusMap(statusMap);
      
    } catch (err) {
      console.error('Error loading budgets:', err);
      if (isMounted.current) {
        setError('No se pudieron cargar los presupuestos');
        showError('Error', 'No se pudieron cargar los presupuestos');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [showError]);

  // ============================================
  // OPERACIONES CRUD
  // ============================================
  
  const createBudget = useCallback(async (data: { category: string; amount: number; period?: string }): Promise<BudgetWithSpent | null> => {
    try {
      setLoading(true);
      const result = await budgetService.createBudget(data);
      
      if (result) {
        showSuccess('Presupuesto creado', `Presupuesto para "${data.category}" creado exitosamente`);
        await loadBudgets();
        // Buscar el presupuesto creado en la lista actualizada
        const updatedBudget = budgets.find(b => b.category === data.category) || null;
        return updatedBudget;
      } else {
        showError('Error', 'No se pudo crear el presupuesto');
        return null;
      }
    } catch (err) {
      console.error('Error creating budget:', err);
      showError('Error', err instanceof Error ? err.message : 'No se pudo crear el presupuesto');
      return null;
    } finally {
      setLoading(false);
    }
  }, [loadBudgets, budgets, showSuccess, showError]);

  const updateBudget = useCallback(async (category: string, data: { amount?: number; period?: string }): Promise<BudgetWithSpent | null> => {
    try {
      setLoading(true);
      const result = await budgetService.updateBudget(category, data);
      
      if (result) {
        showSuccess('Presupuesto actualizado', `Presupuesto para "${category}" actualizado exitosamente`);
        await loadBudgets();
        const updatedBudget = budgets.find(b => b.category === category) || null;
        return updatedBudget;
      } else {
        showError('Error', 'No se pudo actualizar el presupuesto');
        return null;
      }
    } catch (err) {
      console.error('Error updating budget:', err);
      showError('Error', err instanceof Error ? err.message : 'No se pudo actualizar el presupuesto');
      return null;
    } finally {
      setLoading(false);
    }
  }, [loadBudgets, budgets, showSuccess, showError]);

  const deleteBudget = useCallback(async (category: string): Promise<boolean> => {
    try {
      setLoading(true);
      const success = await budgetService.deleteBudget(category);
      
      if (success) {
        showSuccess('Presupuesto eliminado', `Presupuesto para "${category}" eliminado exitosamente`);
        await loadBudgets();
        return true;
      } else {
        showError('Error', 'No se pudo eliminar el presupuesto');
        return false;
      }
    } catch (err) {
      console.error('Error deleting budget:', err);
      showError('Error', err instanceof Error ? err.message : 'No se pudo eliminar el presupuesto');
      return false;
    } finally {
      setLoading(false);
    }
  }, [loadBudgets, showSuccess, showError]);

  const initializeDefaults = useCallback(async (): Promise<boolean> => {
    try {
      setLoading(true);
      const success = await budgetService.initializeDefaults();
      
      if (success) {
        showSuccess('Presupuestos inicializados', 'Presupuestos por defecto creados exitosamente');
        await loadBudgets();
        return true;
      } else {
        showError('Error', 'No se pudieron inicializar los presupuestos');
        return false;
      }
    } catch (err) {
      console.error('Error initializing budgets:', err);
      showError('Error', err instanceof Error ? err.message : 'No se pudieron inicializar los presupuestos');
      return false;
    } finally {
      setLoading(false);
    }
  }, [loadBudgets, showSuccess, showError]);

  // ============================================
  // FUNCIONES DE CONSULTA
  // ============================================
  
  const refreshBudgets = useCallback(async () => {
    await loadBudgets(true);
  }, [loadBudgets]);

  const getCategoryStatus = useCallback((category: string): CategoryBudgetStatus | null => {
    return categoryStatusMap[category] || null;
  }, [categoryStatusMap]);

  const getCategoryBudget = useCallback((category: string): BudgetWithSpent | null => {
    return budgets.find(b => b.category === category) || null;
  }, [budgets]);

  const isBudgetExceeded = useCallback((category: string): boolean => {
    const budget = getCategoryBudget(category);
    return budget ? budget.isOverBudget : false;
  }, [getCategoryBudget]);

  const isNearLimit = useCallback((category: string): boolean => {
    const budget = getCategoryBudget(category);
    return budget ? budget.isNearLimit : false;
  }, [getCategoryBudget]);

  const getBudgetProgress = useCallback((category: string): number => {
    const budget = getCategoryBudget(category);
    return budget ? budget.percentage : 0;
  }, [getCategoryBudget]);

  // ============================================
  // ALERTAS
  // ============================================
  
  const alerts = budgets
    .filter(b => b.isOverBudget || b.isNearLimit)
    .map(b => ({
      category: b.category,
      message: b.isOverBudget 
        ? `⚠️ Has excedido el presupuesto de ${b.category} en $${Math.abs(b.remaining).toFixed(2)}`
        : `⚠️ Estás cerca del límite en ${b.category} (${b.percentage.toFixed(0)}%)`,
      level: b.isOverBudget ? 'danger' as const : 'warning' as const,
    }));

  const hasAlerts = alerts.length > 0;
  const hasExceeded = budgets.some(b => b.isOverBudget);

  // ============================================
  // ESTADÍSTICAS RÁPIDAS
  // ============================================
  
  const totalBudget = budgets.reduce((sum, b) => sum + b.amount, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalRemaining = budgets.reduce((sum, b) => sum + b.remaining, 0);
  const averagePercentage = budgets.length > 0 
    ? budgets.reduce((sum, b) => sum + b.percentage, 0) / budgets.length 
    : 0;

  // ============================================
  // RESET
  // ============================================
  
  const reset = useCallback(() => {
    setBudgets([]);
    setSummary(null);
    setCategoryStatusMap({});
    setError(null);
    setLoading(false);
    setRefreshing(false);
  }, []);

  // ============================================
  // EFECTOS
  // ============================================
  
  // Carga inicial
  useEffect(() => {
    isMounted.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadBudgets();
    
    return () => {
      isMounted.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh || refreshInterval <= 0) return;
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    intervalRef.current = setInterval(() => {
      loadBudgets(true);
    }, refreshInterval * 1000);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [autoRefresh, refreshInterval, loadBudgets]);

  // ============================================
  // RETORNAR
  // ============================================
  
  return {
    // Estado
    budgets,
    summary,
    loading,
    error,
    refreshing,
    
    // Estado de categoría individual
    getCategoryStatus,
    getCategoryBudget,
    
    // Acciones
    refreshBudgets,
    createBudget,
    updateBudget,
    deleteBudget,
    initializeDefaults,
    
    // Alertas
    alerts,
    hasAlerts,
    hasExceeded,
    
    // Estadísticas rápidas
    totalBudget,
    totalSpent,
    totalRemaining,
    averagePercentage,
    
    // Utilidades
    isBudgetExceeded,
    isNearLimit,
    getBudgetProgress,
    reset,
  };
};

export default useBudget;