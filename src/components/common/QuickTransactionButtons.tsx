// src/components/common/QuickTransactionButtons.tsx
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import { quickTransactionService, type QuickCategory } from '../../services/quickTransactionService';
import { Loader2, CheckCircle, AlertCircle, Plus } from 'lucide-react';

// ============================================
// TIPOS Y CONSTANTES
// ============================================

interface QuickTransactionButtonsProps {
  /** Mostrar solo botones específicos (opcional) */
  categories?: string[];
  /** Tamaño de los botones */
  size?: 'sm' | 'md' | 'lg';
  /** Mostrar en modo compacto (solo iconos) */
  compact?: boolean;
  /** Callback cuando se registra una transacción */
  onTransactionComplete?: (result: { success: boolean; message: string }) => void;
}

// Estados de cada botón durante el registro
type ButtonState = 'idle' | 'loading' | 'success' | 'error';

// Configuración de colores por categoría
const CATEGORY_COLORS: Record<string, { bg: string; hover: string; text: string; border: string }> = {
  almuerzo: { bg: 'bg-orange-500/20', hover: 'hover:bg-orange-500/30', text: 'text-orange-500', border: 'border-orange-500/30' },
  recarga: { bg: 'bg-blue-500/20', hover: 'hover:bg-blue-500/30', text: 'text-blue-500', border: 'border-blue-500/30' },
  transporte: { bg: 'bg-green-500/20', hover: 'hover:bg-green-500/30', text: 'text-green-500', border: 'border-green-500/30' },
  cafe: { bg: 'bg-amber-500/20', hover: 'hover:bg-amber-500/30', text: 'text-amber-500', border: 'border-amber-500/30' },
  otros: { bg: 'bg-purple-500/20', hover: 'hover:bg-purple-500/30', text: 'text-purple-500', border: 'border-purple-500/30' },
};

// Configuración de emojis por categoría
const CATEGORY_EMOJIS: Record<string, string> = {
  almuerzo: '🍽️',
  recarga: '📱',
  transporte: '🚌',
  cafe: '☕',
  otros: '📦',
};

// Tamaños de los botones
const BUTTON_SIZES = {
  sm: { padding: 'px-2 py-1.5', text: 'text-[10px]', icon: 'w-3 h-3', emoji: 'text-sm' },
  md: { padding: 'px-3 py-2', text: 'text-xs', icon: 'w-4 h-4', emoji: 'text-base' },
  lg: { padding: 'px-4 py-2.5', text: 'text-sm', icon: 'w-5 h-5', emoji: 'text-xl' },
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export const QuickTransactionButtons: React.FC<QuickTransactionButtonsProps> = ({
  categories,
  size = 'md',
  compact = false,
  onTransactionComplete,
}) => {
  const { colors } = useTheme();
  const { showSuccess, showError } = useNotification();
  
  // Estados para cada categoría
  const [buttonStates, setButtonStates] = useState<Record<string, ButtonState>>({});
  const [quickCategories, setQuickCategories] = useState<QuickCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastTransaction, setLastTransaction] = useState<{ category: string; amount: number } | null>(null);

  // Cargar categorías rápidas al montar
  useEffect(() => {
    const loadCategories = async () => {
      try {
        setLoadingCategories(true);
        const data = await quickTransactionService.getQuickCategories();
        setQuickCategories(data.categories);
        setError(null);
        
        // Inicializar estados para cada categoría
        const initialStates: Record<string, ButtonState> = {};
        data.categories.forEach((cat: QuickCategory) => {
          initialStates[cat.key] = 'idle';
        });
        setButtonStates(initialStates);
        
      } catch (err) {
        console.error('Error loading quick categories:', err);
        setError('No se pudieron cargar las categorías rápidas');
      } finally {
        setLoadingCategories(false);
      }
    };
    
    loadCategories();
  }, []);

  // Filtrar categorías si se especifican
  const filteredCategories = categories 
    ? quickCategories.filter(cat => categories.includes(cat.key))
    : quickCategories;

  // Manejar clic en un botón de categoría
  const handleQuickTransaction = async (categoryKey: string) => {
    // Verificar que el usuario esté autenticado
    const token = localStorage.getItem('token') || localStorage.getItem('access_token') || localStorage.getItem('auth_token');
    if (!token) {
      showError('No autenticado', 'Inicia sesión para registrar gastos');
      return;
    }

    // Obtener la categoría
    const category = quickCategories.find(c => c.key === categoryKey);
    if (!category) {
      showError('Error', 'Categoría no encontrada');
      return;
    }

    // Verificar que no esté ya en proceso
    if (buttonStates[categoryKey] === 'loading') {
      return;
    }

    // Cambiar estado a 'loading'
    setButtonStates(prev => ({ ...prev, [categoryKey]: 'loading' }));

    try {
      // Registrar la transacción rápida
      const result = await quickTransactionService.registerQuickTransaction({
        amount: category.default_amount,
        category: categoryKey,
        notes: `Rápido: ${category.label}`,
      });

      if (result.success) {
        // Éxito
        setButtonStates(prev => ({ ...prev, [categoryKey]: 'success' }));
        setLastTransaction({ category: categoryKey, amount: category.default_amount });
        
        // Mostrar notificación de éxito
        showSuccess(
          '✅ Gasto registrado',
          `${category.icon} ${category.label}: $${category.default_amount.toFixed(2)}`
        );

        // Notificar al padre
        if (onTransactionComplete) {
          onTransactionComplete({
            success: true,
            message: `Gasto de $${category.default_amount.toFixed(2)} registrado en ${category.label}`,
          });
        }

        // Resetear estado después de 2 segundos
        setTimeout(() => {
          setButtonStates(prev => ({ ...prev, [categoryKey]: 'idle' }));
        }, 2000);
      } else {
        // Error
        setButtonStates(prev => ({ ...prev, [categoryKey]: 'error' }));
        showError('Error', result.message || 'No se pudo registrar el gasto');

        // Resetear estado después de 3 segundos
        setTimeout(() => {
          setButtonStates(prev => ({ ...prev, [categoryKey]: 'idle' }));
        }, 3000);
      }
    } catch (err) {
      // Error inesperado
      console.error('Quick transaction error:', err);
      setButtonStates(prev => ({ ...prev, [categoryKey]: 'error' }));
      showError('Error', 'Ocurrió un error al registrar el gasto');

      setTimeout(() => {
        setButtonStates(prev => ({ ...prev, [categoryKey]: 'idle' }));
      }, 3000);
    }
  };

  // Renderizar el estado de un botón
  const renderButtonContent = (category: QuickCategory, state: ButtonState) => {
    const sizeConfig = BUTTON_SIZES[size];

    if (state === 'loading') {
      return (
        <div className="flex items-center justify-center gap-2">
          <Loader2 className={`${sizeConfig.icon} animate-spin`} style={{ color: colors.text }} />
          <span className={sizeConfig.text} style={{ color: colors.text }}>Registrando...</span>
        </div>
      );
    }

    if (state === 'success') {
      return (
        <div className="flex items-center justify-center gap-1.5">
          <CheckCircle className={`${sizeConfig.icon}`} style={{ color: colors.success }} />
          <span className={sizeConfig.text} style={{ color: colors.success }}>¡Listo!</span>
        </div>
      );
    }

    if (state === 'error') {
      return (
        <div className="flex items-center justify-center gap-1.5">
          <AlertCircle className={`${sizeConfig.icon}`} style={{ color: colors.error }} />
          <span className={sizeConfig.text} style={{ color: colors.error }}>Error</span>
        </div>
      );
    }

    // Estado idle - mostrar contenido normal
    if (compact) {
      return (
        <div className="flex flex-col items-center justify-center">
          <span className={sizeConfig.emoji}>{category.icon}</span>
          <span className={`${sizeConfig.text} font-medium mt-0.5`} style={{ color: colors.text }}>
            ${category.default_amount.toFixed(2)}
          </span>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-center gap-2 w-full">
        <span className={sizeConfig.emoji}>{category.icon}</span>
        <div className="flex flex-col items-start">
          <span className={`${sizeConfig.text} font-medium`} style={{ color: colors.text }}>
            {category.label}
          </span>
          <span className={`${sizeConfig.text} opacity-60`} style={{ color: colors.textSecondary }}>
            ${category.default_amount.toFixed(2)}
          </span>
        </div>
      </div>
    );
  };

  // Variantes de animación para los botones
  const buttonVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: { 
      opacity: 1, 
      scale: 1,
      transition: {
        type: 'spring' as const,
        stiffness: 300,
        damping: 20,
      }
    },
    tap: { scale: 0.95 },
    hover: { scale: 1.03, transition: { duration: 0.2 } },
  };

  // Si está cargando, mostrar skeleton
  if (loadingCategories) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="rounded-xl animate-pulse"
            style={{ 
              backgroundColor: `${colors.surface}cc`,
              border: `1px solid ${colors.border}`,
              padding: size === 'sm' ? '12px' : size === 'lg' ? '20px' : '16px',
            }}
          >
            <div className="flex items-center justify-center">
              <div className="w-8 h-8 rounded-full" style={{ backgroundColor: `${colors.border}` }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Si hay error, mostrar mensaje
  if (error) {
    return (
      <div 
        className="rounded-xl p-4 text-center"
        style={{ 
          backgroundColor: `${colors.error}10`,
          border: `1px solid ${colors.error}30`,
        }}
      >
        <AlertCircle className="w-5 h-5 mx-auto mb-2" style={{ color: colors.error }} />
        <p className="text-sm" style={{ color: colors.error }}>{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-2 text-xs underline"
          style={{ color: colors.primary }}
        >
          Reintentar
        </button>
      </div>
    );
  }

  // Si no hay categorías, mostrar mensaje
  if (filteredCategories.length === 0) {
    return (
      <div 
        className="rounded-xl p-4 text-center"
        style={{ 
          backgroundColor: `${colors.surface}cc`,
          border: `1px solid ${colors.border}`,
        }}
      >
        <p className="text-sm" style={{ color: colors.textSecondary }}>
          No hay categorías rápidas disponibles
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Título del componente */}
      {!compact && (
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4" style={{ color: colors.primary }} />
            <h3 className="text-sm font-medium" style={{ color: colors.text }}>
              Registro Rápido 1-Tap
            </h3>
          </div>
          <span className="text-xs" style={{ color: colors.textSecondary }}>
            {filteredCategories.length} categorías
          </span>
        </div>
      )}

      {/* Grid de botones */}
      <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2`}>
        <AnimatePresence mode="wait">
          {filteredCategories.map((category, index) => {
            const state = buttonStates[category.key] || 'idle';
            const categoryColors = CATEGORY_COLORS[category.key] || CATEGORY_COLORS.otros;
            const isDisabled = state === 'loading' || state === 'success';

            return (
              <motion.button
                key={category.key}
                custom={index}
                variants={buttonVariants}
                initial="hidden"
                animate="visible"
                whileTap="tap"
                whileHover="hover"
                onClick={() => handleQuickTransaction(category.key)}
                disabled={isDisabled}
                className={`
                  relative rounded-xl transition-all duration-300
                  ${categoryColors.bg} ${categoryColors.hover}
                  border ${categoryColors.border}
                  ${isDisabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}
                  ${compact ? 'flex flex-col items-center justify-center aspect-square' : ''}
                  ${BUTTON_SIZES[size].padding}
                `}
                style={{
                  minHeight: compact ? '60px' : 'auto',
                }}
              >
                {/* Efecto de brillo en hover */}
                {!isDisabled && (
                  <div 
                    className="absolute inset-0 rounded-xl opacity-0 transition-opacity duration-300 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle at 30% 20%, ${categoryColors.text}15, transparent 70%)`,
                    }}
                  />
                )}

                {/* Contenido del botón */}
                <div className="relative z-10 w-full">
                  {renderButtonContent(category, state)}
                </div>

                {/* Indicador de transacción reciente (flash) */}
                {lastTransaction?.category === category.key && state === 'idle' && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    className="absolute -top-1 -right-1 w-3 h-3 rounded-full"
                    style={{ backgroundColor: colors.success }}
                  />
                )}
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Mensaje de última transacción */}
      {lastTransaction && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 text-center"
        >
          <p className="text-xs" style={{ color: colors.textSecondary }}>
            Último gasto: <span style={{ color: colors.primary }}>
              {CATEGORY_EMOJIS[lastTransaction.category] || '📦'} ${lastTransaction.amount.toFixed(2)}
            </span>
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default QuickTransactionButtons;