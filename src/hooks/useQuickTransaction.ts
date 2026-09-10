// src/hooks/useQuickTransaction.ts
import { useState, useCallback, useEffect, useRef } from 'react';
import { useNotification } from '../context/NotificationContext';
import { quickTransactionService, type QuickCategory, type QuickTransactionResult } from '../services/quickTransactionService';

// ============================================
// TIPOS
// ============================================

export type TransactionState = 'idle' | 'loading' | 'success' | 'error';

export interface TransactionStatus {
  state: TransactionState;
  category: string | null;
  amount: number | null;
  message: string | null;
  transactionId: string | null;
}

export interface UseQuickTransactionReturn {
  // Estado
  status: TransactionStatus;
  categories: QuickCategory[];
  loadingCategories: boolean;
  error: string | null;
  lastTransaction: { category: string; amount: number } | null;
  
  // Acciones
  registerTransaction: (categoryKey: string, customAmount?: number, notes?: string) => Promise<QuickTransactionResult>;
  registerWithPreset: (categoryKey: string, notes?: string) => Promise<QuickTransactionResult>;
  resetStatus: () => void;
  clearLastTransaction: () => void;
  refreshCategories: () => Promise<void>;
  
  // Utilidades
  getCategoryInfo: (categoryKey: string) => QuickCategory | undefined;
  isCategoryLoading: (categoryKey: string) => boolean;
  getCategoryState: (categoryKey: string) => TransactionState;
  getCategories: () => QuickCategory[];
}

// ============================================
// HOOK PRINCIPAL
// ============================================

export const useQuickTransaction = (): UseQuickTransactionReturn => {
  const { showSuccess, showError } = useNotification();
  
  // Estados principales
  const [categories, setCategories] = useState<QuickCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastTransaction, setLastTransaction] = useState<{ category: string; amount: number } | null>(null);
  
  // Estado de la transacción actual
  const [status, setStatus] = useState<TransactionStatus>({
    state: 'idle',
    category: null,
    amount: null,
    message: null,
    transactionId: null,
  });
  
  // Estados por categoría (para múltiples botones simultáneos)
  const [categoryStates, setCategoryStates] = useState<Record<string, TransactionState>>({});
  
  // Refs para prevenir llamadas duplicadas
  const isProcessingRef = useRef<Record<string, boolean>>({});
  const timeoutRefs = useRef<Record<string, NodeJS.Timeout>>({});

  // ============================================
  // FUNCIONES DE CARGA DE CATEGORÍAS
  // ============================================
  
  const refreshCategories = useCallback(async () => {
    try {
      setLoadingCategories(true);
      setError(null);
      
      const response = await quickTransactionService.getQuickCategories();
      const categoriesData = response.categories || [];
      
      setCategories(categoriesData);
      
      // Inicializar estados para cada categoría
      const initialStates: Record<string, TransactionState> = {};
      categoriesData.forEach((cat: QuickCategory) => {
        initialStates[cat.key] = 'idle';
      });
      setCategoryStates(initialStates);
      
    } catch (err) {
      console.error('Error loading quick categories:', err);
      setError('No se pudieron cargar las categorías rápidas');
      showError('Error', 'No se pudieron cargar las categorías rápidas');
    } finally {
      setLoadingCategories(false);
    }
  }, [showError]);

  // Cargar categorías al montar
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshCategories();
  }, [refreshCategories]);

  // ============================================
  // LIMPIEZA DE TIMEOUTS
  // ============================================
  
  useEffect(() => {
    return () => {
      // Limpiar todos los timeouts al desmontar
      Object.values(timeoutRefs.current).forEach(timeout => {
        clearTimeout(timeout);
      });
      timeoutRefs.current = {};
    };
  }, []);

  // ============================================
  // FUNCIONES DE REGISTRO DE TRANSACCIÓN
  // ============================================
  
  const registerTransaction = useCallback(async (
    categoryKey: string,
    customAmount?: number,
    notes?: string
  ): Promise<QuickTransactionResult> => {
    // Prevenir múltiples llamadas simultáneas para la misma categoría
    if (isProcessingRef.current[categoryKey]) {
      return {
        success: false,
        message: 'Ya hay una transacción en proceso para esta categoría',
      };
    }

    // Validar categoría
    const category = categories.find(c => c.key === categoryKey);
    if (!category) {
      return {
        success: false,
        message: `Categoría '${categoryKey}' no encontrada`,
      };
    }

    // Validar monto
    const amount = customAmount !== undefined ? customAmount : category.default_amount;
    if (amount <= 0) {
      return {
        success: false,
        message: 'El monto debe ser mayor a 0',
      };
    }

    // Verificar autenticación
    const token = localStorage.getItem('token') || localStorage.getItem('access_token') || localStorage.getItem('auth_token');
    if (!token) {
      showError('No autenticado', 'Inicia sesión para registrar gastos');
      return {
        success: false,
        message: 'Usuario no autenticado',
      };
    }

    // Marcar como procesando
    isProcessingRef.current[categoryKey] = true;
    setCategoryStates(prev => ({ ...prev, [categoryKey]: 'loading' }));
    setStatus({
      state: 'loading',
      category: categoryKey,
      amount: amount,
      message: `Registrando ${category.label}...`,
      transactionId: null,
    });

    try {
      // Registrar la transacción
      const result = await quickTransactionService.registerQuickTransaction({
        amount,
        category: categoryKey,
        notes: notes || `Rápido: ${category.label}`,
      });

      if (result.success) {
        // Éxito
        setCategoryStates(prev => ({ ...prev, [categoryKey]: 'success' }));
        setLastTransaction({ category: categoryKey, amount });
        setStatus({
          state: 'success',
          category: categoryKey,
          amount,
          message: `✅ ${category.label}: $${amount.toFixed(2)} registrado`,
          transactionId: result.transactionId || null,
        });

        // Mostrar notificación
        showSuccess(
          '✅ Gasto registrado',
          `${category.icon} ${category.label}: $${amount.toFixed(2)}`
        );

        // Resetear estado de la categoría después de 2 segundos
        if (timeoutRefs.current[categoryKey]) {
          clearTimeout(timeoutRefs.current[categoryKey]);
        }
        timeoutRefs.current[categoryKey] = setTimeout(() => {
          setCategoryStates(prev => ({ ...prev, [categoryKey]: 'idle' }));
          if (status.category === categoryKey) {
            setStatus(prev => ({ ...prev, state: 'idle' }));
          }
          delete timeoutRefs.current[categoryKey];
        }, 2000);

        return result;
      } else {
        // Error del servicio
        setCategoryStates(prev => ({ ...prev, [categoryKey]: 'error' }));
        setStatus({
          state: 'error',
          category: categoryKey,
          amount,
          message: result.message || 'Error al registrar el gasto',
          transactionId: null,
        });

        showError('Error', result.message || 'No se pudo registrar el gasto');

        // Resetear estado después de 3 segundos
        if (timeoutRefs.current[categoryKey]) {
          clearTimeout(timeoutRefs.current[categoryKey]);
        }
        timeoutRefs.current[categoryKey] = setTimeout(() => {
          setCategoryStates(prev => ({ ...prev, [categoryKey]: 'idle' }));
          if (status.category === categoryKey) {
            setStatus(prev => ({ ...prev, state: 'idle' }));
          }
          delete timeoutRefs.current[categoryKey];
        }, 3000);

        return result;
      }

    } catch (err) {
      // Error inesperado
      console.error('Quick transaction error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Error inesperado al registrar el gasto';
      
      setCategoryStates(prev => ({ ...prev, [categoryKey]: 'error' }));
      setStatus({
        state: 'error',
        category: categoryKey,
        amount,
        message: errorMessage,
        transactionId: null,
      });

      showError('Error', errorMessage);

      // Resetear estado después de 3 segundos
      if (timeoutRefs.current[categoryKey]) {
        clearTimeout(timeoutRefs.current[categoryKey]);
      }
      timeoutRefs.current[categoryKey] = setTimeout(() => {
        setCategoryStates(prev => ({ ...prev, [categoryKey]: 'idle' }));
        if (status.category === categoryKey) {
          setStatus(prev => ({ ...prev, state: 'idle' }));
        }
        delete timeoutRefs.current[categoryKey];
      }, 3000);

      return {
        success: false,
        message: errorMessage,
      };

    } finally {
      // Liberar el bloqueo
      isProcessingRef.current[categoryKey] = false;
    }
  }, [categories, showSuccess, showError, status.category]);

  // ============================================
  // REGISTRO CON PRESET (monto por defecto)
  // ============================================
  
  const registerWithPreset = useCallback(async (
    categoryKey: string,
    notes?: string
  ): Promise<QuickTransactionResult> => {
    const category = categories.find(c => c.key === categoryKey);
    if (!category) {
      return {
        success: false,
        message: `Categoría '${categoryKey}' no encontrada`,
      };
    }

    return registerTransaction(categoryKey, category.default_amount, notes);
  }, [categories, registerTransaction]);

  // ============================================
  // FUNCIONES DE UTILIDAD
  // ============================================
  
  const resetStatus = useCallback(() => {
    setStatus({
      state: 'idle',
      category: null,
      amount: null,
      message: null,
      transactionId: null,
    });
    // Resetear todos los estados de categoría a 'idle'
    setCategoryStates(prev => {
      const reset: Record<string, TransactionState> = {};
      Object.keys(prev).forEach(key => {
        reset[key] = 'idle';
      });
      return reset;
    });
    
    // Limpiar timeouts pendientes
    Object.values(timeoutRefs.current).forEach(timeout => {
      clearTimeout(timeout);
    });
    timeoutRefs.current = {};
    
    // Limpiar procesamiento
    isProcessingRef.current = {};
  }, []);

  const clearLastTransaction = useCallback(() => {
    setLastTransaction(null);
  }, []);

  const getCategoryInfo = useCallback((categoryKey: string): QuickCategory | undefined => {
    return categories.find(c => c.key === categoryKey);
  }, [categories]);

  const isCategoryLoading = useCallback((categoryKey: string): boolean => {
    return categoryStates[categoryKey] === 'loading';
  }, [categoryStates]);

  const getCategoryState = useCallback((categoryKey: string): TransactionState => {
    return categoryStates[categoryKey] || 'idle';
  }, [categoryStates]);

  const getCategories = useCallback((): QuickCategory[] => {
    return categories;
  }, [categories]);

  // ============================================
  // RETORNAR
  // ============================================
  
  return {
    // Estado
    status,
    categories,
    loadingCategories,
    error,
    lastTransaction,
    
    // Acciones
    registerTransaction,
    registerWithPreset,
    resetStatus,
    clearLastTransaction,
    refreshCategories,
    
    // Utilidades
    getCategoryInfo,
    isCategoryLoading,
    getCategoryState,
    getCategories,
  };
};

export default useQuickTransaction;