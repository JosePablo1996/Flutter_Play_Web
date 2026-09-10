// src/services/quickTransactionService.ts
import api from './api';

// ============================================
// CONFIGURACIÓN DE API
// ============================================

// La instancia de api ya tiene la URL base configurada:
// baseURL: `${API_BASE_URL}/api/v1`
// y los interceptores para el token

// ============================================
// TIPOS
// ============================================

export interface QuickCategory {
  key: string;
  label: string;
  icon: string;
  default_amount: number;
}

export interface QuickCategoriesResponse {
  categories: QuickCategory[];
  default_category: string;
  default_amount: number;
}

export interface QuickTransactionRequest {
  amount: number;
  category: string;
  notes?: string;
  date?: string; // ISO date string (YYYY-MM-DD)
}

export interface QuickTransactionResult {
  success: boolean;
  transactionId?: string;
  message: string;
  new_balance?: number; // Para futura integración con metas
}

export interface QuickTransactionResponse {
  success: boolean;
  transaction_id: string;
  message: string;
  new_balance?: number;
}

export interface QuickTransactionHistoryItem {
  id: string;
  amount: number;
  category: string;
  notes?: string;
  date: string;
  created_at: string;
}

export interface QuickTransactionStats {
  total: number;
  count: number;
  average: number;
}

// ============================================
// CATEGORÍAS RÁPIDAS PREDEFINIDAS (fallback)
// ============================================

const DEFAULT_QUICK_CATEGORIES: QuickCategory[] = [
  { key: 'almuerzo', label: 'Almuerzo', icon: '🍽️', default_amount: 5.00 },
  { key: 'recarga', label: 'Recarga', icon: '📱', default_amount: 5.00 },
  { key: 'transporte', label: 'Transporte', icon: '🚌', default_amount: 2.00 },
  { key: 'cafe', label: 'Café', icon: '☕', default_amount: 3.00 },
  { key: 'otros', label: 'Otros', icon: '📦', default_amount: 10.00 },
];

// ============================================
// SERVICIO DE TRANSACCIONES RÁPIDAS
// ============================================

export const quickTransactionService = {
  /**
   * Obtener las categorías predefinidas para transacciones rápidas
   */
  getQuickCategories: async (): Promise<QuickCategoriesResponse> => {
    try {
      // Intentar obtener desde el backend
      const response = await api.get<QuickCategoriesResponse>('/transactions/quick-categories');
      return response.data;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      console.warn('⚠️ [QuickTransaction] Usando categorías por defecto (fallback)');
      return {
        categories: DEFAULT_QUICK_CATEGORIES,
        default_category: 'almuerzo',
        default_amount: 5.00,
      };
    }
  },

  /**
   * Registrar una transacción rápida (1-Tap)
   * 
   * @param data - Datos de la transacción
   * @returns Resultado de la transacción
   */
  registerQuickTransaction: async (data: QuickTransactionRequest): Promise<QuickTransactionResult> => {
    try {
      // Validar datos
      if (data.amount <= 0) {
        return {
          success: false,
          message: 'El monto debe ser mayor a 0',
        };
      }

      if (!data.category || data.category.length < 2) {
        return {
          success: false,
          message: 'La categoría es requerida (mínimo 2 caracteres)',
        };
      }

      // Preparar payload
      const payload = {
        amount: data.amount,
        category: data.category,
        notes: data.notes || `Transacción rápida - ${data.category}`,
        date: data.date || new Date().toISOString().split('T')[0],
      };

      console.log('⚡ [QuickTransaction] Registrando transacción rápida:', payload);

      const response = await api.post<QuickTransactionResponse>('/transactions/quick', payload);

      return {
        success: response.data.success || true,
        transactionId: response.data.transaction_id,
        message: response.data.message || `Gasto de $${data.amount.toFixed(2)} registrado en ${data.category}`,
        new_balance: response.data.new_balance,
      };

    } catch (error) {
      console.error('❌ [QuickTransaction] Error registrando transacción:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Error al registrar el gasto rápido',
      };
    }
  },

  /**
   * Registrar una transacción rápida usando una categoría predefinida
   * 
   * @param categoryKey - Clave de la categoría (ej: 'almuerzo')
   * @param notes - Notas opcionales
   * @param customAmount - Monto personalizado (opcional)
   */
  registerWithPreset: async (
    categoryKey: string,
    notes?: string,
    customAmount?: number
  ): Promise<QuickTransactionResult> => {
    try {
      // Primero obtener las categorías para conocer el monto por defecto
      const categoriesResponse = await quickTransactionService.getQuickCategories();
      const category = categoriesResponse.categories.find(c => c.key === categoryKey);
      
      if (!category) {
        return {
          success: false,
          message: `Categoría '${categoryKey}' no encontrada`,
        };
      }

      const amount = customAmount !== undefined ? customAmount : category.default_amount;

      return quickTransactionService.registerQuickTransaction({
        amount,
        category: categoryKey,
        notes: notes || `Rápido: ${category.label}`,
      });

    } catch (error) {
      console.error('❌ [QuickTransaction] Error registrando con preset:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Error al registrar el gasto rápido',
      };
    }
  },

  /**
   * Obtener el historial de transacciones rápidas del usuario
   * 
   * @param limit - Número máximo de transacciones a obtener
   */
  getQuickTransactionHistory: async (limit: number = 10): Promise<QuickTransactionHistoryItem[]> => {
    try {
      const response = await api.get<QuickTransactionHistoryItem[]>(`/transactions/quick/history`, {
        params: { limit },
      });
      return response.data || [];
    } catch (error) {
      console.error('❌ [QuickTransaction] Error obteniendo historial:', error);
      return [];
    }
  },

  /**
   * Obtener estadísticas de transacciones rápidas
   */
  getQuickStats: async (): Promise<QuickTransactionStats> => {
    try {
      const response = await api.get<QuickTransactionStats>('/transactions/quick/stats');
      return response.data || { total: 0, count: 0, average: 0 };
    } catch (error) {
      console.error('❌ [QuickTransaction] Error obteniendo estadísticas:', error);
      return { total: 0, count: 0, average: 0 };
    }
  },

  /**
   * Verificar si una categoría es válida para transacciones rápidas
   */
  isValidCategory: async (categoryKey: string): Promise<boolean> => {
    try {
      const categoriesResponse = await quickTransactionService.getQuickCategories();
      return categoriesResponse.categories.some(c => c.key === categoryKey);
    } catch (error) {
      console.error('❌ [QuickTransaction] Error verificando categoría:', error);
      return false;
    }
  },

  /**
   * Obtener el monto por defecto de una categoría
   */
  getDefaultAmount: async (categoryKey: string): Promise<number | null> => {
    try {
      const categoriesResponse = await quickTransactionService.getQuickCategories();
      const category = categoriesResponse.categories.find(c => c.key === categoryKey);
      return category ? category.default_amount : null;
    } catch (error) {
      console.error('❌ [QuickTransaction] Error obteniendo monto por defecto:', error);
      return null;
    }
  },

  /**
   * Obtener información completa de una categoría
   */
  getCategoryInfo: async (categoryKey: string): Promise<QuickCategory | null> => {
    try {
      const categoriesResponse = await quickTransactionService.getQuickCategories();
      return categoriesResponse.categories.find(c => c.key === categoryKey) || null;
    } catch (error) {
      console.error('❌ [QuickTransaction] Error obteniendo información de categoría:', error);
      return null;
    }
  },
};

// ============================================
// EXPORTAR POR DEFECTO
// ============================================

export default quickTransactionService;