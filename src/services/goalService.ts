// src/services/goalService.ts
import api from './api';

// ============================================
// CONFIGURACIÓN DE API
// ============================================

// La URL base se obtiene de la instancia de axios
// Nota: api.defaults.baseURL ya contiene '/api/v1'

// ============================================
// TIPOS
// ============================================

export type PriorityLevel = 'alta' | 'media' | 'baja';
export type GoalStatus = 'active' | 'completed' | 'archived';
export type AutoSaveFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly';
export type TransactionType = 'auto' | 'manual' | 'surplus' | 'bonus';

export interface SavingGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  priority: PriorityLevel;
  category?: string;
  status: GoalStatus;
  auto_save_amount?: number | null;
  auto_save_frequency?: AutoSaveFrequency | null;
  target_date?: string | null;
  completed_date?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  progress_percentage: number;
  remaining_amount: number;
  is_completed: boolean;
  estimated_completion_date?: string | null;
  days_remaining?: number | null;
}

export interface GoalTransaction {
  id: string;
  goal_id: string;
  amount: number;
  transaction_type: TransactionType;
  description?: string;
  created_at: string;
}

export interface GoalSummary {
  total_goals: number;
  active_goals: number;
  completed_goals: number;
  archived_goals: number;
  total_target_amount: number;
  total_current_amount: number;
  overall_progress: number;
  highest_priority_goal?: SavingGoal | null;
  goals?: SavingGoal[];
}

export interface GoalStats {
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
}

export interface GoalFilter {
  status?: GoalStatus;
  priority?: PriorityLevel;
  category?: string;
  search?: string;
  min_progress?: number;
  max_progress?: number;
  sort_by?: 'priority' | 'progress' | 'target_amount' | 'created_at';
  sort_order?: 'asc' | 'desc';
}

export interface ProjectionData {
  goal_id: string;
  goal_name: string;
  target_amount: number;
  current_amount: number;
  remaining_amount: number;
  auto_save_amount: number | null;
  auto_save_frequency: string | null;
  projected_months: number | null;
  projected_days: number | null;
  estimated_completion_date: string | null;
  daily_savings_needed: number | null;
  monthly_savings_needed: number | null;
  current_savings_rate: number | null;
  is_on_track: boolean;
}

export interface Recommendation {
  goal_id: string;
  goal_name: string;
  priority: PriorityLevel;
  remaining: number;
  progress: number;
  recommendation: string;
}

export interface PriorityAssignment {
  goal_id: string;
  goal_name: string;
  priority: PriorityLevel;
  current_amount: number;
  target_amount: number;
  remaining_amount: number;
  assigned_amount: number;
  new_current_amount: number;
  is_completed: boolean;
}

export interface SimulationResult {
  original_projection: ProjectionData;
  new_projection: ProjectionData;
  days_saved: number;
  days_lost: number;
  savings_change: number;
  recommendation: string;
}

export interface AutoSaveResult {
  goal_id: string;
  goal_name: string;
  amount: number;
  new_balance: number;
  is_completed: boolean;
  remaining: number;
}

// ============================================
// FUNCIONES AUXILIARES
// ============================================

const getToken = (): string | null => {
  return localStorage.getItem('token') || localStorage.getItem('access_token') || localStorage.getItem('auth_token');
};


const createErrorWithCause = (message: string, cause: unknown): Error => {
  const error = new Error(message);
  if (cause instanceof Error) {
    error.cause = cause;
  } else {
    error.cause = new Error(String(cause));
  }
  return error;
};

// ✅ FUNCIÓN DE LIMPIEZA DE DATOS PARA ENVIAR AL BACKEND
const cleanGoalData = (data: Record<string, unknown>): Record<string, unknown> => {
  const cleaned: Record<string, unknown> = {};
  
  for (const [key, value] of Object.entries(data)) {
    // ✅ Omitir undefined completamente
    if (value === undefined) {
      continue;
    }
    // ✅ Si es null, mantenerlo como null (el backend lo maneja)
    if (value === null) {
      cleaned[key] = null;
      continue;
    }
    // ✅ Si es string vacío, convertirlo a null
    if (typeof value === 'string' && value.trim() === '') {
      cleaned[key] = null;
      continue;
    }
    // ✅ Mantener el resto de valores
    cleaned[key] = value;
  }
  
  return cleaned;
};

// ✅ TIPO PARA LOS DATOS DE CREACIÓN DE META
export type GoalCreateData = Omit<
  SavingGoal,
  'id' | 'user_id' | 'created_at' | 'updated_at' | 'progress_percentage' | 'remaining_amount' | 'is_completed'
>;

// ============================================
// SERVICIO DE METAS
// ============================================

export const goalService = {
  /**
   * Obtener todas las metas del usuario con filtros
   */
  getGoals: async (filters?: GoalFilter): Promise<SavingGoal[]> => {
    try {
      const token = getToken();
      if (!token) {
        console.warn('⚠️ [GoalService] No hay token para obtener metas');
        return [];
      }

      const params = new URLSearchParams();
      if (filters?.status) params.append('status', filters.status);
      if (filters?.priority) params.append('priority', filters.priority);
      if (filters?.category) params.append('category', filters.category);
      if (filters?.search) params.append('search', filters.search);
      if (filters?.sort_by) params.append('sort_by', filters.sort_by);
      if (filters?.sort_order) params.append('sort_order', filters.sort_order);

      const url = `/goals/${params.toString() ? `?${params.toString()}` : ''}`;
      
      console.log(`📊 [GoalService] Solicitando metas: ${url}`);
      
      const response = await api.get<SavingGoal[]>(url);
      
      console.log(`✅ [GoalService] Metas recibidas: ${response.data.length}`);
      if (response.data.length > 0) {
        console.log('📋 [GoalService] Primera meta:', response.data[0]);
      }
      
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error obteniendo metas:', error);
      throw createErrorWithCause('Error al obtener las metas', error);
    }
  },

  /**
   * Obtener una meta específica con sus transacciones
   */
  getGoal: async (goalId: string): Promise<SavingGoal | null> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const response = await api.get<SavingGoal>(`/goals/${goalId}`);
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error obteniendo meta:', error);
      return null;
    }
  },

  /**
   * Crear una nueva meta de ahorro
   * ✅ CORREGIDO: Limpia los datos antes de enviar
   */
  createGoal: async (data: GoalCreateData): Promise<SavingGoal | null> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      // ✅ LIMPIAR DATOS: eliminar undefined y convertir strings vacíos a null
      const cleanData = cleanGoalData(data as unknown as Record<string, unknown>);
      
      console.log('📝 [GoalService] Datos originales:', data);
      console.log('📝 [GoalService] Datos limpios:', cleanData);
      
      const response = await api.post<SavingGoal>('/goals/', cleanData);
      
      console.log('✅ [GoalService] Meta creada:', response.data);
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error creando meta:', error);
      throw createErrorWithCause('Error al crear la meta', error);
    }
  },

  /**
   * Actualizar una meta existente
   * ✅ CORREGIDO: Limpia los datos antes de enviar
   */
  updateGoal: async (goalId: string, data: Partial<SavingGoal>): Promise<SavingGoal | null> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      // ✅ LIMPIAR DATOS
      const cleanData = cleanGoalData(data as unknown as Record<string, unknown>);
      
      console.log(`📝 [GoalService] Actualizando meta ${goalId}:`, cleanData);
      
      const response = await api.put<SavingGoal>(`/goals/${goalId}`, cleanData);
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error actualizando meta:', error);
      throw createErrorWithCause('Error al actualizar la meta', error);
    }
  },

  /**
   * Eliminar (archivar) una meta
   */
  deleteGoal: async (goalId: string): Promise<boolean> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      await api.delete(`/goals/${goalId}`);
      return true;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error eliminando meta:', error);
      throw createErrorWithCause('Error al eliminar la meta', error);
    }
  },

  /**
   * Realizar un depósito a una meta
   */
  depositToGoal: async (
    goalId: string,
    amount: number,
    transactionType: TransactionType,
    description?: string
  ): Promise<SavingGoal | null> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const response = await api.post<SavingGoal>(`/goals/${goalId}/deposit`, {
        amount,
        transaction_type: transactionType,
        description,
      });
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error depositando a meta:', error);
      throw createErrorWithCause('Error al realizar el depósito', error);
    }
  },

  /**
   * Obtener transacciones de una meta
   */
  getGoalTransactions: async (goalId: string, limit: number = 50, offset: number = 0): Promise<GoalTransaction[]> => {
    try {
      const token = getToken();
      if (!token) {
        return [];
      }

      const response = await api.get<GoalTransaction[]>(`/goals/${goalId}/transactions`, {
        params: { limit, offset },
      });
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error obteniendo transacciones:', error);
      return [];
    }
  },

  /**
   * Obtener resumen de todas las metas
   */
  getGoalSummary: async (): Promise<GoalSummary | null> => {
    try {
      const token = getToken();
      if (!token) {
        return null;
      }

      console.log('📊 [GoalService] Solicitando resumen de metas...');
      
      const response = await api.get<GoalSummary>('/goals/summary/');
      
      console.log('✅ [GoalService] Resumen recibido:', response.data);
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error obteniendo resumen:', error);
      return null;
    }
  },

  /**
   * Obtener estadísticas de metas
   */
  getGoalStats: async (): Promise<GoalStats | null> => {
    try {
      const token = getToken();
      if (!token) {
        return null;
      }

      console.log('📊 [GoalService] Solicitando estadísticas de metas...');
      
      const response = await api.get<GoalStats>('/goals/stats/');
      
      console.log('✅ [GoalService] Estadísticas recibidas:', response.data);
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error obteniendo estadísticas:', error);
      return null;
    }
  },

  /**
   * Obtener proyección temporal de una meta
   */
  getGoalProjection: async (goalId: string): Promise<ProjectionData | null> => {
    try {
      const token = getToken();
      if (!token) {
        return null;
      }

      const response = await api.get<ProjectionData>(`/goals/${goalId}/projection`);
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error obteniendo proyección:', error);
      return null;
    }
  },

  /**
   * Simular un escenario de ahorro
   */
  simulateScenario: async (
    goalId: string,
    scenario: {
      add_auto_save?: number;
      increase_savings?: number;
      decrease_savings?: number;
      one_time_deposit?: number;
    }
  ): Promise<SimulationResult | null> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const response = await api.post<SimulationResult>(`/goals/${goalId}/simulate`, scenario);
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error simulando escenario:', error);
      throw createErrorWithCause('Error al simular el escenario', error);
    }
  },

  /**
   * Asignar fondos prioritariamente a todas las metas
   */
  assignFundsPrioritarily: async (amount: number, source: string = 'manual', description?: string): Promise<PriorityAssignment[]> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const response = await api.post<PriorityAssignment[]>('/goals/assign-funds', {
        amount,
        source,
        description,
      });
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error asignando fondos:', error);
      throw createErrorWithCause('Error al asignar fondos', error);
    }
  },

  /**
   * Procesar ahorros automáticos (ejecutar programados)
   */
  processAutoSavings: async (): Promise<AutoSaveResult[]> => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No hay sesión activa');
      }

      const response = await api.post<AutoSaveResult[]>('/goals/process-auto-savings');
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error procesando ahorros automáticos:', error);
      throw createErrorWithCause('Error al procesar ahorros automáticos', error);
    }
  },

  /**
   * Obtener recomendaciones de ahorro
   */
  getRecommendations: async (): Promise<Recommendation[]> => {
    try {
      const token = getToken();
      if (!token) {
        return [];
      }

      const response = await api.get<Recommendation[]>('/goals/recommendations');
      return response.data;
    } catch (error: unknown) {
      console.error('❌ [GoalService] Error obteniendo recomendaciones:', error);
      return [];
    }
  },
};

// ============================================
// EXPORTAR POR DEFECTO
// ============================================

export default goalService;