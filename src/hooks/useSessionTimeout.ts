// src/hooks/useSessionTimeout.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import sessionService from '../services/sessionService';

// ============================================
// CONFIGURACIÓN
// ============================================

const DEFAULT_CONFIG = {
  timeout_minutes: 30,
  warning_minutes: 2,
  check_interval_seconds: 60,
  update_activity_interval_seconds: 30,
};

const ACTIVITY_EVENTS = [
  'mousedown',
  'mousemove',
  'keydown',
  'scroll',
  'touchstart',
  'click',
  'wheel',
  'resize',
  'focus',
  'input',
] as const;

// ============================================
// TIPOS
// ============================================

export interface UseSessionTimeoutReturn {
  isWarningModalOpen: boolean;
  secondsRemaining: number;
  minutesRemaining: number;
  closeWarningModal: () => void;
  extendSession: () => Promise<void>;
  logoutNow: () => Promise<void>;
  checkNow: () => Promise<void>;
  isChecking: boolean;
  isExtending: boolean;
}

// ============================================
// HOOK PRINCIPAL
// ============================================

export const useSessionTimeout = (): UseSessionTimeoutReturn => {
  const { isAuthenticated, logout } = useAuth();
  const { showWarning, showError, showSuccess } = useNotification();

  // Estados
  const [isWarningModalOpen, setIsWarningModalOpen] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [isExtending, setIsExtending] = useState(false);
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  // Refs
  const checkIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const activityIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivitySentRef = useRef<number>(0);
  const isLoggingOutRef = useRef<boolean>(false);
  
  // ✅ Refs para controlar el estado anterior y evitar setState innecesario
  const wasAuthenticatedRef = useRef<boolean>(false);
  const initialSecondsSetRef = useRef<boolean>(false);

  // ============================================
  // FUNCIONES AUXILIARES
  // ============================================

  const sendActivityUpdate = useCallback(async () => {
    if (!isAuthenticated) return;

    const now = Date.now();
    const timeSinceLast = now - lastActivitySentRef.current;
    const throttleMs = config.update_activity_interval_seconds * 1000;

    if (timeSinceLast < throttleMs) {
      return;
    }

    lastActivitySentRef.current = now;
    await sessionService.updateActivity();
  }, [isAuthenticated, config.update_activity_interval_seconds]);

  const handleInactivityLogout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;

    console.log('🚪 [SessionTimeout] Cerrando sesión por inactividad');

    if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
    if (activityIntervalRef.current) clearInterval(activityIntervalRef.current);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);

    setIsWarningModalOpen(false);

    showWarning(
      'Sesión expirada',
      'Tu sesión ha expirado por inactividad. Por favor, inicia sesión nuevamente.'
    );

    await logout();
  }, [logout, showWarning]);

  const checkTimeout = useCallback(async () => {
    if (!isAuthenticated || isLoggingOutRef.current) return;

    try {
      setIsChecking(true);
      const result = await sessionService.checkTimeout();

      if (result.is_expired) {
        console.log(`⚠️ [SessionTimeout] Sesión expirada: ${result.reason}`);
        await handleInactivityLogout();
        return;
      }

      setSecondsRemaining(result.seconds_remaining);

      if (result.show_warning && !isWarningModalOpen) {
        console.log(`⏰ [SessionTimeout] Mostrando advertencia (${result.minutes_remaining} min restantes)`);
        setIsWarningModalOpen(true);
      }

      if (!result.show_warning && isWarningModalOpen) {
        setIsWarningModalOpen(false);
      }

    } catch (err) {
      // ✅ CORREGIDO: Sin variable 'error' porque no se usa
      console.error('❌ [SessionTimeout] Error verificando timeout:', err);
    } finally {
      setIsChecking(false);
    }
  }, [isAuthenticated, isWarningModalOpen, handleInactivityLogout]);

  const extendSession = useCallback(async () => {
    if (isExtending) return;

    try {
      setIsExtending(true);
      console.log('🔄 [SessionTimeout] Extendiendo sesión...');

      const result = await sessionService.extendSession();

      if (result.extended) {
        console.log('✅ [SessionTimeout] Sesión extendida');
        
        // ✅ CORREGIDO: Cerrar modal y reiniciar contador desde aquí
        // (en lugar de hacerlo en un useEffect)
        setIsWarningModalOpen(false);
        setSecondsRemaining(result.timeout_minutes * 60);

        showSuccess(
          'Sesión extendida',
          'Tu sesión se ha extendido correctamente'
        );

        lastActivitySentRef.current = Date.now();
      }
    } catch (err) {
      // ✅ CORREGIDO: Sin variable 'error' porque no se usa
      console.error('❌ [SessionTimeout] Error extendiendo sesión:', err);
      showError(
        'Error',
        'No se pudo extender la sesión. Por favor, inicia sesión nuevamente.'
      );
      await handleInactivityLogout();
    } finally {
      setIsExtending(false);
    }
  }, [isExtending, showSuccess, showError, handleInactivityLogout]);

  const logoutNow = useCallback(async () => {
    console.log('🚪 [SessionTimeout] Cerrando sesión manualmente');
    setIsWarningModalOpen(false);
    await logout();
  }, [logout]);

  const closeWarningModal = useCallback(() => {
    setIsWarningModalOpen(false);
  }, []);

  const checkNow = useCallback(async () => {
    await checkTimeout();
  }, [checkTimeout]);

  // ============================================
  // EFECTO 1: Cargar configuración del backend
  // ============================================

  useEffect(() => {
    if (!isAuthenticated) return;

    const loadConfig = async () => {
      try {
        const backendConfig = await sessionService.getSessionConfig();
        setConfig({
          ...DEFAULT_CONFIG,
          ...backendConfig,
        });
        console.log('✅ [SessionTimeout] Configuración cargada:', backendConfig);
      } catch {
        // ✅ CORREGIDO: Sin variable 'error'
        console.warn('⚠️ [SessionTimeout] Usando configuración por defecto');
      }
    };

    loadConfig();
  }, [isAuthenticated]);

  // ============================================
  // ✅ EFECTO 2: CORREGIDO - Inicializar contador
  // ============================================

  useEffect(() => {
    // ✅ Solo inicializar cuando el usuario se autentica por primera vez
    if (isAuthenticated && !wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = true;
      
      // ✅ Solo setear si no se ha inicializado antes
      if (!initialSecondsSetRef.current) {
        initialSecondsSetRef.current = true;
        setSecondsRemaining(config.timeout_minutes * 60);
      }
      
      lastActivitySentRef.current = Date.now();
      isLoggingOutRef.current = false;

      // Primera verificación después de 5 segundos
      const initialCheck = setTimeout(() => {
        checkTimeout();
      }, 5000);

      return () => {
        clearTimeout(initialCheck);
      };
    } 
    
    // ✅ Resetear cuando se desautentica
    if (!isAuthenticated && wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = false;
      initialSecondsSetRef.current = false;
      setSecondsRemaining(0);
      setIsWarningModalOpen(false);
    }
  }, [isAuthenticated, config.timeout_minutes, checkTimeout]);

  // ============================================
  // EFECTO 3: Detectar actividad del usuario
  // ============================================

  useEffect(() => {
    if (!isAuthenticated) return;

    const handleActivity = () => {
      sendActivityUpdate();
    };

    ACTIVITY_EVENTS.forEach((event) => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        sendActivityUpdate();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      ACTIVITY_EVENTS.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, sendActivityUpdate]);

  // ============================================
  // EFECTO 4: Intervalo de verificación del timeout
  // ============================================

  useEffect(() => {
    if (!isAuthenticated) {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
      return;
    }

    checkIntervalRef.current = setInterval(() => {
      checkTimeout();
    }, config.check_interval_seconds * 1000);

    console.log(`⏰ [SessionTimeout] Verificación cada ${config.check_interval_seconds}s`);

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
        checkIntervalRef.current = null;
      }
    };
  }, [isAuthenticated, config.check_interval_seconds, checkTimeout]);

  // ============================================
  // EFECTO 5: Intervalo para enviar actividad
  // ============================================

  useEffect(() => {
    if (!isAuthenticated) {
      if (activityIntervalRef.current) {
        clearInterval(activityIntervalRef.current);
        activityIntervalRef.current = null;
      }
      return;
    }

    activityIntervalRef.current = setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendActivityUpdate();
      }
    }, config.update_activity_interval_seconds * 1000);

    return () => {
      if (activityIntervalRef.current) {
        clearInterval(activityIntervalRef.current);
        activityIntervalRef.current = null;
      }
    };
  }, [isAuthenticated, config.update_activity_interval_seconds, sendActivityUpdate]);

  // ============================================
  // EFECTO 6: Countdown local
  // ============================================

  useEffect(() => {
    if (!isAuthenticated) {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      return;
    }

    countdownIntervalRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 0) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [isAuthenticated]);

  // ============================================
  // EFECTO 7: Cleanup al desmontar
  // ============================================

  useEffect(() => {
    return () => {
      if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
      if (activityIntervalRef.current) clearInterval(activityIntervalRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, []);

  // ============================================
  // ✅ EFECTO 8: ELIMINADO
  // ============================================
  // El cierre del modal al extender la sesión ahora se maneja
  // directamente en la función extendSession(), no en un useEffect.

  // ============================================
  // RETORNAR
  // ============================================

  return {
    isWarningModalOpen,
    secondsRemaining,
    minutesRemaining: Math.ceil(secondsRemaining / 60),
    closeWarningModal,
    extendSession,
    logoutNow,
    checkNow,
    isChecking,
    isExtending,
  };
};

export default useSessionTimeout;