// src/services/budgetService.ts

// ============================================
// CONFIGURACIÓN DE API
// ============================================

// ✅ URL de la API en Render (producción)
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://flutter-play-api.onrender.com';

// ============================================
// TIPOS
// ============================================

export type BudgetStatus = 'green' | 'yellow' | 'red';

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  period: string;
  daily_budget?: number;
  monthly_budget?: number;
  icon?: string;
  created_at?: string;
  updated_at?: string;
}

export interface BudgetWithSpent extends Budget {
  spent: number;
  percentage: number;
  remaining: number;
  isOverBudget: boolean;
  isNearLimit: boolean;
  daily_spent?: number;
  daily_remaining?: number;
  daily_percentage?: number;
}

export interface BudgetSummary {
  total_budget: number;
  total_spent: number;
  total_remaining: number;
  average_percentage: number;
  categories_count: number;
  exceeded_count: number;
  alert_count: number;
  status: 'success' | 'warning' | 'danger';
  categories: BudgetWithSpent[];
  currency: string;
}

export interface CategoryBudgetStatus {
  category: string;
  icon: string;
  exists: boolean;
  status: BudgetStatus;
  message: string;
  daily: {
    budget: number;
    spent: number;
    remaining: number;
    percentage: number;
    status: BudgetStatus;
  };
  monthly: {
    budget: number;
    spent: number;
    remaining: number;
    percentage: number;
    status: BudgetStatus;
  };
  is_exceeded: boolean;
  is_near_limit: boolean;
}

export interface BudgetCreate {
  category: string;
  amount: number;
  period?: string;
}

export interface BudgetUpdate {
  amount?: number;
  period?: string;
  daily_budget?: number;
  monthly_budget?: number;
}

// ============================================
// PRESUPUESTOS POR DEFECTO
// ============================================

export const DEFAULT_BUDGETS = {
  almuerzo: {
    monthly: 100.0,
    daily: 5.0,
    icon: '🍽️',
    label: 'Almuerzos',
  },
  recarga: {
    monthly: 20.0,
    daily: 5.0,
    icon: '📱',
    label: 'Recargas',
  },
  transporte: {
    monthly: 40.0,
    daily: 2.0,
    icon: '🚌',
    label: 'Transporte',
  },
  cafe: {
    monthly: 30.0,
    daily: 3.0,
    icon: '☕',
    label: 'Café',
  },
};

// ============================================
// FUNCIONES AUXILIARES
// ============================================

const getToken = (): string | null => {
  return localStorage.getItem('token') || localStorage.getItem('access_token') || localStorage.getItem('auth_token');
};

const getHeaders = (): HeadersInit => {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
};

// ============================================
// SERVICIO DE PRESUPUESTOS
// ============================================

export const budgetService = {
  /**
   * Obtener todos los presupuestos del usuario
   */
  getBudgets: async (): Promise<Budget[]> => {
    try {
      const token = getToken();
      if (!token) {
        console.warn('⚠️ [BudgetService] No hay token para obtener presupuestos');
        return [];
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/budgets`, {
        method: 'GET',
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error al obtener presupuestos: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [BudgetService] Error obteniendo presupuestos:', error);
      return [];
    }
  },

  /**
   * Obtener resumen de presupuestos con gastos actuales
   */
  getBudgetSummary: async (): Promise<BudgetWithSpent[]> => {
    try {
      const token = getToken();
      if (!token) {
        console.warn('⚠️ [BudgetService] No hay token para obtener resumen');
        return [];
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/budgets/summary`, {
        method: 'GET',
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error al obtener resumen de presupuestos: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [BudgetService] Error obteniendo resumen:', error);
      return [];
    }
  },

  /**
   * Obtener estado de una categoría específica (semáforo)
   */
  getCategoryStatus: async (category: string): Promise<CategoryBudgetStatus> => {
    try {
      const token = getToken();
      
      // Si no hay token, devolver estado por defecto
      if (!token) {
        console.warn('⚠️ [BudgetService] No hay token, usando estado por defecto');
        const defaultBudget = DEFAULT_BUDGETS[category as keyof typeof DEFAULT_BUDGETS];
        return {
          category,
          icon: defaultBudget?.icon || '📦',
          exists: false,
          status: 'idle' as BudgetStatus,
          message: 'Inicia sesión para ver tu presupuesto',
          daily: {
            budget: defaultBudget?.daily || 0,
            spent: 0,
            remaining: defaultBudget?.daily || 0,
            percentage: 0,
            status: 'idle' as BudgetStatus,
          },
          monthly: {
            budget: defaultBudget?.monthly || 0,
            spent: 0,
            remaining: defaultBudget?.monthly || 0,
            percentage: 0,
            status: 'idle' as BudgetStatus,
          },
          is_exceeded: false,
          is_near_limit: false,
        };
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/budgets/status/${encodeURIComponent(category)}`, {
        method: 'GET',
        headers: getHeaders(),
      });

      if (!response.ok) {
        if (response.status === 404) {
          // Si no existe presupuesto, devolver estado por defecto
          const defaultBudget = DEFAULT_BUDGETS[category as keyof typeof DEFAULT_BUDGETS];
          return {
            category,
            icon: defaultBudget?.icon || '📦',
            exists: false,
            status: 'idle' as BudgetStatus,
            message: 'No hay presupuesto configurado',
            daily: {
              budget: defaultBudget?.daily || 0,
              spent: 0,
              remaining: defaultBudget?.daily || 0,
              percentage: 0,
              status: 'idle' as BudgetStatus,
            },
            monthly: {
              budget: defaultBudget?.monthly || 0,
              spent: 0,
              remaining: defaultBudget?.monthly || 0,
              percentage: 0,
              status: 'idle' as BudgetStatus,
            },
            is_exceeded: false,
            is_near_limit: false,
          };
        }
        throw new Error(`Error al obtener estado del presupuesto: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [BudgetService] Error obteniendo estado de categoría:', error);
      // Devolver estado por defecto en caso de error
      const defaultBudget = DEFAULT_BUDGETS[category as keyof typeof DEFAULT_BUDGETS];
      return {
        category,
        icon: defaultBudget?.icon || '📦',
        exists: false,
        status: 'idle' as BudgetStatus,
        message: 'Error al cargar el presupuesto',
        daily: {
          budget: defaultBudget?.daily || 0,
          spent: 0,
          remaining: defaultBudget?.daily || 0,
          percentage: 0,
          status: 'idle' as BudgetStatus,
        },
        monthly: {
          budget: defaultBudget?.monthly || 0,
          spent: 0,
          remaining: defaultBudget?.monthly || 0,
          percentage: 0,
          status: 'idle' as BudgetStatus,
        },
        is_exceeded: false,
        is_near_limit: false,
      };
    }
  },

  /**
   * Crear un nuevo presupuesto
   */
  createBudget: async (data: BudgetCreate): Promise<Budget | null> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/budgets`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || `Error al crear presupuesto: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [BudgetService] Error creando presupuesto:', error);
      throw error;
    }
  },

  /**
   * Actualizar un presupuesto existente
   */
  updateBudget: async (category: string, data: BudgetUpdate): Promise<Budget | null> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/budgets/${encodeURIComponent(category)}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || `Error al actualizar presupuesto: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [BudgetService] Error actualizando presupuesto:', error);
      throw error;
    }
  },

  /**
   * Eliminar un presupuesto
   */
  deleteBudget: async (category: string): Promise<boolean> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/budgets/${encodeURIComponent(category)}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || `Error al eliminar presupuesto: ${response.status}`);
      }

      return true;
    } catch (error) {
      console.error('❌ [BudgetService] Error eliminando presupuesto:', error);
      throw error;
    }
  },

  /**
   * Inicializar presupuestos por defecto
   */
  initializeDefaults: async (): Promise<boolean> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/budgets/initialize-defaults`, {
        method: 'POST',
        headers: getHeaders(),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || `Error al inicializar presupuestos: ${response.status}`);
      }

      return true;
    } catch (error) {
      console.error('❌ [BudgetService] Error inicializando presupuestos:', error);
      throw error;
    }
  },

  /**
   * Obtener resumen completo de presupuestos
   */
  getFullSummary: async (): Promise<BudgetSummary | null> => {
    try {
      const token = getToken();
      if (!token) {
        return null;
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/budgets/summary/full`, {
        method: 'GET',
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error al obtener resumen completo: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [BudgetService] Error obteniendo resumen completo:', error);
      return null;
    }
  },

  /**
   * Obtener alertas de presupuestos
   */
  getBudgetAlerts: async (): Promise<{ category: string; message: string; level: 'warning' | 'danger' }[]> => {
    try {
      const token = getToken();
      if (!token) {
        return [];
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/budgets/alerts`, {
        method: 'GET',
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Error al obtener alertas: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [BudgetService] Error obteniendo alertas:', error);
      return [];
    }
  },

  /**
   * Obtener el icono de una categoría
   */
  getCategoryIcon: (category: string): string => {
    const defaultBudget = DEFAULT_BUDGETS[category as keyof typeof DEFAULT_BUDGETS];
    return defaultBudget?.icon || '📦';
  },

  /**
   * Obtener el label de una categoría
   */
  getCategoryLabel: (category: string): string => {
    const defaultBudget = DEFAULT_BUDGETS[category as keyof typeof DEFAULT_BUDGETS];
    return defaultBudget?.label || category.charAt(0).toUpperCase() + category.slice(1);
  },

  /**
   * Verificar si una categoría tiene presupuesto configurado
   */
  hasBudget: async (category: string): Promise<boolean> => {
    try {
      const status = await budgetService.getCategoryStatus(category);
      return status.exists;
    } catch (error) {
      console.error('❌ [BudgetService] Error verificando presupuesto:', error);
      return false;
    }
  },
};

// ============================================
// EXPORTAR POR DEFECTO
// ============================================

export default budgetService;