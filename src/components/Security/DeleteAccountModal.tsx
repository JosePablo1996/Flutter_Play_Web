import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Trash2,
  X,
} from 'lucide-react';

interface ThemeColors {
  background: string;
  surface: string;
  border: string;
  text: string;
  textSecondary: string;
  error: string;
  warning: string;
  primary: string;
}

interface DeleteAccountModalProps {
  isOpen: boolean;
  isDeleting: boolean;
  confirmText: string;
  password: string;
  error: string | null;
  colors: ThemeColors;
  onConfirmTextChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (e?: React.FormEvent) => void;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  isOpen,
  isDeleting,
  confirmText,
  password,
  error,
  colors,
  onConfirmTextChange,
  onPasswordChange,
  onClose,
  onSubmit,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isConfirmed = confirmText.trim().toUpperCase() === 'ELIMINAR';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isDeleting && onClose()}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-md"
          />

          <motion.form
            onSubmit={onSubmit}
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative w-full max-w-md rounded-3xl overflow-hidden shadow-2xl"
            style={{
              background: `linear-gradient(165deg, ${colors.surface}f7 0%, #120b0e 100%)`,
              border: '1px solid rgba(239, 68, 68, 0.36)',
              boxShadow:
                '0 28px 70px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(239, 68, 68, 0.12)',
            }}
          >
            {/* Halo superior sutil */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-44 w-72 rounded-full blur-3xl opacity-35"
              style={{ backgroundColor: colors.error }}
            />

            {/* Botón cerrar */}
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              aria-label="Cerrar modal"
              className="absolute top-4 right-4 z-10 p-2 rounded-xl transition-colors hover:bg-white/10 disabled:opacity-40"
              style={{ color: colors.textSecondary }}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative p-6 sm:p-7 space-y-5">
              {/* Encabezado */}
              <div className="flex flex-col items-center text-center pt-1">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 relative"
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.14)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    boxShadow: '0 12px 28px rgba(239, 68, 68, 0.22)',
                  }}
                >
                  <Trash2 className="w-7 h-7" style={{ color: colors.error }} />
                </div>

                <h2
                  className="text-2xl font-bold tracking-tight"
                  style={{ color: colors.text }}
                >
                  Eliminar cuenta
                </h2>
                <p
                  className="text-sm mt-1.5 max-w-xs leading-relaxed"
                  style={{ color: colors.textSecondary }}
                >
                  Esta acción es irreversible. Se borrarán tus sesiones, historial y
                  datos asociados.
                </p>
              </div>

              {/* Campos */}
              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="delete-confirm-input"
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: colors.textSecondary }}
                    >
                      Escribe <span className="text-red-400">ELIMINAR</span>
                    </label>
                    {isConfirmed && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirmado
                      </span>
                    )}
                  </div>
                  <input
                    id="delete-confirm-input"
                    type="text"
                    autoComplete="off"
                    value={confirmText}
                    onChange={(e) => onConfirmTextChange(e.target.value)}
                    placeholder="ELIMINAR"
                    className="w-full rounded-xl px-4 py-3 text-sm font-medium tracking-wide outline-none transition-all"
                    style={{
                      backgroundColor: 'rgba(2, 6, 23, 0.65)',
                      color: colors.text,
                      border: `1px solid ${
                        isConfirmed
                          ? 'rgba(16, 185, 129, 0.55)'
                          : 'rgba(255, 255, 255, 0.14)'
                      }`,
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="delete-password-input"
                    className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                    style={{ color: colors.textSecondary }}
                  >
                    Contraseña actual (opcional si usas passkey)
                  </label>
                  <div className="relative">
                    <KeyRound
                      className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: colors.textSecondary }}
                    />
                    <input
                      id="delete-password-input"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => onPasswordChange(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full rounded-xl pl-10 pr-11 py-3 text-sm outline-none transition-all"
                      style={{
                        backgroundColor: 'rgba(2, 6, 23, 0.65)',
                        color: colors.text,
                        border: '1px solid rgba(255, 255, 255, 0.14)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                      style={{ color: colors.textSecondary }}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-xs leading-relaxed"
                  style={{
                    color: '#FCA5A5',
                    backgroundColor: 'rgba(220, 38, 38, 0.16)',
                    border: '1px solid rgba(239, 68, 68, 0.45)',
                  }}
                >
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Acciones */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isDeleting}
                  className="px-4 py-3 rounded-xl text-sm font-semibold transition-all hover:bg-white/5 disabled:opacity-50"
                  style={{
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    color: colors.text,
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isDeleting || !isConfirmed}
                  className="px-4 py-3 rounded-xl text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    background: isConfirmed
                      ? 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)'
                      : 'rgba(239, 68, 68, 0.18)',
                    color: isConfirmed ? '#FFFFFF' : '#FCA5A5',
                    border: '1px solid rgba(239, 68, 68, 0.45)',
                    boxShadow: isConfirmed
                      ? '0 10px 24px rgba(239, 68, 68, 0.32)'
                      : 'none',
                  }}
                >
                  {isDeleting ? 'Eliminando...' : 'Eliminar cuenta'}
                </button>
              </div>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
};

export default DeleteAccountModal;