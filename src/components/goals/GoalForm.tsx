// src/components/goals/GoalForm.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import { useGoals } from '../../hooks/useGoals';
import { NeonButton } from '../../components/UI/NeonButton';
import {
  X,
  Target,
  Calendar,
  Crown,
  Star,
  Sparkles,
  AlertCircle,
  TrendingUp,
  Save
} from 'lucide-react';
import type { SavingGoal, PriorityLevel, AutoSaveFrequency } from '../../services/goalService';

// ============================================
// TIPOS Y CONSTANTES
// ============================================

export interface GoalFormProps {
  /** Si el formulario está abierto */
  isOpen: boolean;
  /** Meta a editar (opcional) */
  goal?: SavingGoal;
  /** Callback al cerrar */
  onClose: () => void;
  /** Callback al guardar exitosamente */
  onSuccess: () => void;
}

interface FormData {
  name: string;
  target_amount: string;
  category: string;
  priority: PriorityLevel;
  auto_save_amount: string;
  auto_save_frequency: AutoSaveFrequency;
  target_date: string;
  notes: string;
}

interface FormErrors {
  name?: string;
  target_amount?: string;
  category?: string;
  auto_save_amount?: string;
  target_date?: string;
  general?: string;
}

// Opciones de prioridad
const PRIORITY_OPTIONS: { value: PriorityLevel; label: string; icon: React.ReactNode; color: string }[] = [
  { value: 'alta', label: 'Alta', icon: <Crown className="w-4 h-4" />, color: '#EF4444' },
  { value: 'media', label: 'Media', icon: <Star className="w-4 h-4" />, color: '#F59E0B' },
  { value: 'baja', label: 'Baja', icon: <Sparkles className="w-4 h-4" />, color: '#3B82F6' },
];

// Opciones de frecuencia de ahorro
const FREQUENCY_OPTIONS: { value: AutoSaveFrequency; label: string }[] = [
  { value: 'daily', label: 'Diario' },
  { value: 'weekly', label: 'Semanal' },
  { value: 'biweekly', label: 'Quincenal' },
  { value: 'monthly', label: 'Mensual' },
  { value: 'quarterly', label: 'Trimestral' },
];

// ============================================
// FUNCIÓN PARA OBTENER DATOS INICIALES DEL FORMULARIO
// ============================================

const getInitialFormData = (goal?: SavingGoal): FormData => {
  if (goal) {
    return {
      name: goal.name,
      target_amount: goal.target_amount.toString(),
      category: goal.category || '',
      priority: goal.priority,
      auto_save_amount: goal.auto_save_amount?.toString() || '',
      auto_save_frequency: goal.auto_save_frequency || 'monthly',
      target_date: goal.target_date || '',
      notes: goal.notes || '',
    };
  }
  return {
    name: '',
    target_amount: '',
    category: '',
    priority: 'media',
    auto_save_amount: '',
    auto_save_frequency: 'monthly',
    target_date: '',
    notes: '',
  };
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export const GoalForm: React.FC<GoalFormProps> = ({
  isOpen,
  goal,
  onClose,
  onSuccess,
}) => {
  const { colors } = useTheme();
  const { showSuccess, showError } = useNotification();
  const { createGoal, updateGoal, loading } = useGoals();

  // Estado del formulario - inicializado directamente
  const [formData, setFormData] = useState<FormData>(() => getInitialFormData(goal));
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // ============================================
  // INICIALIZACIÓN CON COMPARACIÓN DE VALORES
  // ============================================
  
  useEffect(() => {
    // Solo ejecutar cuando el modal está abierto y hay una meta
    if (!isOpen || !goal) return;

    const newFormData = {
      name: goal.name,
      target_amount: goal.target_amount.toString(),
      category: goal.category || '',
      priority: goal.priority,
      auto_save_amount: goal.auto_save_amount?.toString() || '',
      auto_save_frequency: goal.auto_save_frequency || 'monthly',
      target_date: goal.target_date || '',
      notes: goal.notes || '',
    };

    // Usar updater funcional con comparación para evitar renders innecesarios
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormData(prev => {
      // Comparar todos los campos para decidir si hay cambios
      if (
        prev.name === newFormData.name &&
        prev.target_amount === newFormData.target_amount &&
        prev.category === newFormData.category &&
        prev.priority === newFormData.priority &&
        prev.auto_save_amount === newFormData.auto_save_amount &&
        prev.auto_save_frequency === newFormData.auto_save_frequency &&
        prev.target_date === newFormData.target_date &&
        prev.notes === newFormData.notes
      ) {
        return prev; // No hay cambios, evitar render
      }
      return newFormData; // Hay cambios, actualizar
    });
    
    // Resetear errores al abrir
    setErrors({});
    setShowPreview(false);
    
    // Dependencias específicas para evitar ejecuciones innecesarias
  }, [isOpen, goal?.id, goal?.name, goal?.target_amount, goal?.category, goal?.priority]);

  // ============================================
  // FUNCIONES DE VALIDACIÓN
  // ============================================
  
  const validate = useCallback((): boolean => {
    const newErrors: FormErrors = {};
    
    // Nombre
    if (!formData.name.trim()) {
      newErrors.name = 'El nombre de la meta es requerido';
    } else if (formData.name.length < 3) {
      newErrors.name = 'El nombre debe tener al menos 3 caracteres';
    } else if (formData.name.length > 100) {
      newErrors.name = 'El nombre no puede exceder los 100 caracteres';
    }
    
    // Monto objetivo
    if (!formData.target_amount) {
      newErrors.target_amount = 'El monto objetivo es requerido';
    } else {
      const amount = parseFloat(formData.target_amount);
      if (isNaN(amount) || amount <= 0) {
        newErrors.target_amount = 'Ingresa un monto válido mayor a 0';
      } else if (amount > 1000000) {
        newErrors.target_amount = 'El monto no puede exceder $1,000,000';
      }
    }
    
    // Categoría (opcional)
    if (formData.category && formData.category.length > 50) {
      newErrors.category = 'La categoría no puede exceder los 50 caracteres';
    }
    
    // Ahorro automático (opcional)
    if (formData.auto_save_amount) {
      const amount = parseFloat(formData.auto_save_amount);
      if (isNaN(amount) || amount <= 0) {
        newErrors.auto_save_amount = 'Ingresa un monto válido mayor a 0';
      } else if (amount > 10000) {
        newErrors.auto_save_amount = 'El monto no puede exceder $10,000';
      }
    }
    
    // Fecha objetivo (opcional)
    if (formData.target_date) {
      const targetDate = new Date(formData.target_date);
      const today = new Date();
      if (targetDate <= today) {
        newErrors.target_date = 'La fecha objetivo debe ser futura';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  // ============================================
  // FUNCIONES DE MANEJO DE FORMULARIO
  // ============================================
  
  const handleChange = useCallback((
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Limpiar error del campo
    if (errors[name as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const amount = parseFloat(formData.target_amount);
      const autoSave = formData.auto_save_amount ? parseFloat(formData.auto_save_amount) : undefined;
      
      const data = {
        name: formData.name.trim(),
        target_amount: amount,
        category: formData.category.trim() || undefined,
        priority: formData.priority,
        auto_save_amount: autoSave,
        auto_save_frequency: autoSave ? formData.auto_save_frequency : undefined,
        target_date: formData.target_date || undefined,
        notes: formData.notes.trim() || undefined,
        status: goal?.status || 'active' as const,
        current_amount: goal?.current_amount || 0,
      };
      
      let result;
      if (goal) {
        result = await updateGoal(goal.id, data);
      } else {
        result = await createGoal(data);
      }
      
      if (result) {
        showSuccess(
          goal ? 'Meta actualizada' : 'Meta creada',
          `"${result.name}" ${goal ? 'actualizada' : 'creada'} exitosamente`
        );
        onSuccess();
      } else {
        showError('Error', `No se pudo ${goal ? 'actualizar' : 'crear'} la meta`);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al guardar la meta';
      setErrors(prev => ({ ...prev, general: errorMessage }));
      showError('Error', errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, goal, validate, createGoal, updateGoal, showSuccess, showError, onSuccess]);

  // ============================================
  // FUNCIONES DE VISTA PREVIA
  // ============================================
  
  const getPreviewData = useCallback(() => {
    const target = parseFloat(formData.target_amount) || 0;
    const autoSave = parseFloat(formData.auto_save_amount) || 0;
    const progress = goal?.progress_percentage || 0;
    
    let estimatedDays = null;
    if (autoSave > 0) {
      const frequencyDays = {
        daily: 1,
        weekly: 7,
        biweekly: 14,
        monthly: 30,
        quarterly: 90,
      };
      const daysPerPeriod = frequencyDays[formData.auto_save_frequency] || 30;
      const dailyRate = autoSave / daysPerPeriod;
      if (dailyRate > 0) {
        estimatedDays = Math.ceil(target / dailyRate);
      }
    }
    
    return {
      target,
      autoSave,
      progress,
      estimatedDays,
      priorityLabel: PRIORITY_OPTIONS.find(p => p.value === formData.priority)?.label || 'Media',
      hasAutoSave: autoSave > 0,
      name: formData.name.trim() || 'Nombre de la meta',
      category: formData.category.trim() || 'Sin categoría',
      currentAmount: goal?.current_amount || 0,
    };
  }, [formData, goal]);

  // ============================================
  // RENDERIZADO
  // ============================================
  
  if (!isOpen) return null;
  
  const preview = getPreviewData();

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
                <Target className="w-5 h-5" style={{ color: colors.primary }} />
              </div>
              <div>
                <h2 className="text-xl font-bold" style={{ color: colors.text }}>
                  {goal ? 'Editar Meta' : 'Nueva Meta de Ahorro'}
                </h2>
                <p className="text-xs" style={{ color: colors.textSecondary }}>
                  {goal ? 'Actualiza los detalles de tu meta' : 'Define tu objetivo de ahorro'}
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

        {/* Cuerpo del formulario */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {errors.general && (
            <div
              className="mb-4 p-3 rounded-xl flex items-center gap-2"
              style={{ backgroundColor: `${colors.error}15`, border: `1px solid ${colors.error}30` }}
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" style={{ color: colors.error }} />
              <span className="text-sm" style={{ color: colors.error }}>{errors.general}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Nombre */}
            <div>
              <label className="block text-sm mb-1.5" style={{ color: colors.textSecondary }}>
                Nombre de la meta *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full rounded-lg px-4 py-2.5 focus:outline-none transition-all duration-200"
                style={{
                  backgroundColor: `${colors.background}cc`,
                  border: `1px solid ${errors.name ? colors.error : colors.border}`,
                  color: colors.text,
                }}
                placeholder="Ej: Fondo de Emergencia"
                autoFocus
              />
              {errors.name && (
                <p className="text-xs mt-1" style={{ color: colors.error }}>{errors.name}</p>
              )}
            </div>

            {/* ✅ Monto objetivo - CORREGIDO con step="0.01" */}
            <div>
              <label className="block text-sm mb-1.5" style={{ color: colors.textSecondary }}>
                Monto objetivo *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: colors.textSecondary }}>
                  $
                </span>
                <input
                  type="number"
                  name="target_amount"
                  value={formData.target_amount}
                  onChange={handleChange}
                  step="0.01"
                  min="1"
                  className="w-full rounded-lg px-4 py-2.5 pl-8 focus:outline-none transition-all duration-200"
                  style={{
                    backgroundColor: `${colors.background}cc`,
                    border: `1px solid ${errors.target_amount ? colors.error : colors.border}`,
                    color: colors.text,
                  }}
                  placeholder="0.00"
                />
              </div>
              {errors.target_amount && (
                <p className="text-xs mt-1" style={{ color: colors.error }}>{errors.target_amount}</p>
              )}
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                💡 Puedes ingresar cualquier monto (ej: 250.00, 246.90, 500.00)
              </p>
            </div>

            {/* Categoría */}
            <div>
              <label className="block text-sm mb-1.5" style={{ color: colors.textSecondary }}>
                Categoría (opcional)
              </label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full rounded-lg px-4 py-2.5 focus:outline-none transition-all duration-200"
                style={{
                  backgroundColor: `${colors.background}cc`,
                  border: `1px solid ${errors.category ? colors.error : colors.border}`,
                  color: colors.text,
                }}
                placeholder="Ej: Fondo Reserva, Hardware, Educación"
              />
              {errors.category && (
                <p className="text-xs mt-1" style={{ color: colors.error }}>{errors.category}</p>
              )}
            </div>

            {/* Prioridad */}
            <div>
              <label className="block text-sm mb-1.5" style={{ color: colors.textSecondary }}>
                Prioridad
              </label>
              <div className="grid grid-cols-3 gap-2">
                {PRIORITY_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, priority: option.value }))}
                    className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-all duration-200 ${
                      formData.priority === option.value
                        ? 'border-2 shadow-lg'
                        : 'border hover:bg-white/5'
                    }`}
                    style={{
                      borderColor: formData.priority === option.value ? option.color : colors.border,
                      backgroundColor: formData.priority === option.value ? `${option.color}20` : 'transparent',
                    }}
                  >
                    <span style={{ color: option.color }}>{option.icon}</span>
                    <span className="text-sm font-medium" style={{ color: formData.priority === option.value ? option.color : colors.textSecondary }}>
                      {option.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Ahorro automático - CORREGIDO con step="0.01" */}
            <div>
              <label className="block text-sm mb-1.5" style={{ color: colors.textSecondary }}>
                Ahorro automático (opcional)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: colors.textSecondary }}>
                    $
                  </span>
                  <input
                    type="number"
                    name="auto_save_amount"
                    value={formData.auto_save_amount}
                    onChange={handleChange}
                    step="0.01"
                    min="0"
                    className="w-full rounded-lg px-4 py-2.5 pl-8 focus:outline-none transition-all duration-200"
                    style={{
                      backgroundColor: `${colors.background}cc`,
                      border: `1px solid ${errors.auto_save_amount ? colors.error : colors.border}`,
                      color: colors.text,
                    }}
                    placeholder="0.00"
                  />
                </div>
                <select
                  name="auto_save_frequency"
                  value={formData.auto_save_frequency}
                  onChange={handleChange}
                  className="rounded-lg px-4 py-2.5 focus:outline-none transition-all duration-200"
                  style={{
                    backgroundColor: `${colors.background}cc`,
                    border: `1px solid ${colors.border}`,
                    color: colors.text,
                  }}
                  disabled={!formData.auto_save_amount || parseFloat(formData.auto_save_amount) <= 0}
                >
                  {FREQUENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              {errors.auto_save_amount && (
                <p className="text-xs mt-1" style={{ color: colors.error }}>{errors.auto_save_amount}</p>
              )}
              {formData.auto_save_amount && parseFloat(formData.auto_save_amount) > 0 && (
                <p className="text-xs mt-1" style={{ color: colors.success }}>
                  ✅ Ahorrarás ${parseFloat(formData.auto_save_amount).toFixed(2)} {formData.auto_save_frequency}
                </p>
              )}
            </div>

            {/* Fecha objetivo */}
            <div>
              <label className="block text-sm mb-1.5" style={{ color: colors.textSecondary }}>
                Fecha objetivo (opcional)
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: colors.textSecondary }} />
                <input
                  type="date"
                  name="target_date"
                  value={formData.target_date}
                  onChange={handleChange}
                  className="w-full rounded-lg px-4 py-2.5 pl-10 focus:outline-none transition-all duration-200"
                  style={{
                    backgroundColor: `${colors.background}cc`,
                    border: `1px solid ${errors.target_date ? colors.error : colors.border}`,
                    color: colors.text,
                  }}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              {errors.target_date && (
                <p className="text-xs mt-1" style={{ color: colors.error }}>{errors.target_date}</p>
              )}
            </div>

            {/* Notas */}
            <div>
              <label className="block text-sm mb-1.5" style={{ color: colors.textSecondary }}>
                Notas (opcional)
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={3}
                className="w-full rounded-lg px-4 py-2.5 focus:outline-none transition-all duration-200 resize-none"
                style={{
                  backgroundColor: `${colors.background}cc`,
                  border: `1px solid ${colors.border}`,
                  color: colors.text,
                }}
                placeholder="Notas adicionales sobre tu meta..."
              />
            </div>

            {/* Vista previa */}
            <div className="border-t pt-4" style={{ borderColor: colors.border }}>
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="flex items-center gap-2 text-sm transition-colors"
                style={{ color: colors.primary }}
              >
                <TrendingUp className="w-4 h-4" />
                {showPreview ? 'Ocultar vista previa' : 'Ver vista previa de la meta'}
              </button>

              <AnimatePresence>
                {showPreview && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div
                      className="mt-3 p-4 rounded-xl"
                      style={{ backgroundColor: `${colors.background}cc`, border: `1px solid ${colors.border}` }}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl">🎯</span>
                        <div>
                          <p className="font-medium" style={{ color: colors.text }}>{preview.name}</p>
                          <p className="text-xs" style={{ color: colors.textSecondary }}>
                            {preview.category} · Prioridad {preview.priorityLabel}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-xs" style={{ color: colors.textSecondary }}>Objetivo</p>
                          <p className="font-semibold" style={{ color: colors.text }}>
                            ${preview.target.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs" style={{ color: colors.textSecondary }}>Progreso</p>
                          <p className="font-semibold" style={{ color: colors.primary }}>
                            {preview.progress.toFixed(0)}%
                          </p>
                        </div>
                        <div>
                          <p className="text-xs" style={{ color: colors.textSecondary }}>Acumulado</p>
                          <p className="font-semibold" style={{ color: colors.text }}>
                            ${preview.currentAmount.toFixed(2)}
                          </p>
                        </div>
                        {preview.hasAutoSave && (
                          <div>
                            <p className="text-xs" style={{ color: colors.textSecondary }}>Ahorro automático</p>
                            <p className="font-semibold" style={{ color: colors.success }}>
                              ${preview.autoSave.toFixed(2)} / {formData.auto_save_frequency}
                            </p>
                            {preview.estimatedDays && (
                              <p className="text-xs mt-0.5" style={{ color: colors.textSecondary }}>
                                ⏱️ Estimado: {preview.estimatedDays} días
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Botones de acción */}
            <div className="flex gap-3 pt-2">
              <NeonButton
                type="button"
                variant="secondary"
                onClick={onClose}
                fullWidth
              >
                Cancelar
              </NeonButton>
              <NeonButton
                type="submit"
                variant="primary"
                loading={isSubmitting || loading}
                disabled={isSubmitting || loading}
                fullWidth
              >
                <Save className="w-4 h-4 mr-2" />
                {goal ? 'Actualizar Meta' : 'Crear Meta'}
              </NeonButton>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default GoalForm;