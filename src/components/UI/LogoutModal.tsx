import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, BadgeCheck, Crown } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const VERIFIED_BLUE = '#3B82F6';
const ADMIN_GOLD = '#F59E0B';

export interface LogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  isLoading?: boolean;
  userName?: string;
  userEmail?: string;
  avatarUrl?: string | null;
  initials?: string;
  isVerified?: boolean;
  isAdmin?: boolean;
}

export default function LogoutModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  userName,
  userEmail,
  avatarUrl,
  initials = 'U',
  isVerified = false,
  isAdmin = false,
}: LogoutModalProps) {
  const { colors } = useTheme();
  const accentRing = isAdmin ? ADMIN_GOLD : colors.primary;

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isLoading, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ zIndex: 9999 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => {
              if (!isLoading) onClose();
            }}
          />

          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="relative w-full max-w-sm shadow-2xl overflow-hidden rounded-3xl backdrop-blur-xl"
            style={{
              background: `linear-gradient(180deg, ${colors.surface}f5 0%, ${colors.background}f8 100%)`,
              border: `1px solid ${colors.error}44`,
            }}
          >
            <div className="p-6 text-center">
              {(userName || userEmail || avatarUrl) && (
                <>
                  <div className="relative mb-3 flex justify-center">
                    <div className="relative">
                      <div
                        className="w-16 h-16 rounded-full flex items-center justify-center shadow-lg overflow-hidden border-2"
                        style={{
                          background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                          borderColor: accentRing,
                        }}
                      >
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={userName ? `Avatar de ${userName}` : 'Avatar'}
                            decoding="async"
                            className="w-full h-full object-cover object-[50%_20%]"
                          />
                        ) : (
                          <span className="text-white font-bold text-2xl">
                            {initials}
                          </span>
                        )}
                      </div>

                      {isVerified && (
                        <div
                          className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full flex items-center justify-center border-2 shadow-sm"
                          style={{
                            background: `linear-gradient(135deg, #60A5FA, ${VERIFIED_BLUE})`,
                            borderColor: colors.surface,
                          }}
                        >
                          <BadgeCheck className="w-3 h-3 text-white" />
                        </div>
                      )}

                      {isAdmin && (
                        <div
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 shadow-sm"
                          style={{
                            background: `linear-gradient(135deg, #FBBF24, ${ADMIN_GOLD})`,
                            borderColor: colors.surface,
                          }}
                        >
                          <Crown className="w-3 h-3 text-slate-950" />
                        </div>
                      )}
                    </div>
                  </div>

                  {userName && (
                    <h3
                      className="font-bold text-base mb-0.5 truncate"
                      style={{ color: colors.text }}
                    >
                      {userName}
                    </h3>
                  )}
                  {userEmail && (
                    <p
                      className="text-xs mb-3 truncate"
                      style={{ color: colors.textSecondary }}
                    >
                      {userEmail}
                    </p>
                  )}

                  <div
                    className="w-12 h-px mx-auto my-3"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${colors.border}, transparent)`,
                    }}
                  />
                </>
              )}

              <div
                className="w-12 h-12 mx-auto mb-3 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${colors.error}20` }}
              >
                <LogOut className="w-6 h-6" style={{ color: colors.error }} />
              </div>

              <h2
                id="logout-modal-title"
                className="text-lg font-bold mb-1"
                style={{ color: colors.text }}
              >
                Cerrar Sesión
              </h2>
              <p
                className="text-xs mb-5"
                style={{ color: colors.textSecondary }}
              >
                ¿Estás seguro de que deseas cerrar sesión?
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={onClose}
                  className="flex-1 px-4 py-2.5 rounded-xl transition-colors text-sm font-medium disabled:opacity-50"
                  style={{
                    border: `1px solid ${colors.border}`,
                    color: colors.textSecondary,
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={onConfirm}
                  className="flex-1 px-4 py-2.5 rounded-xl transition-colors text-sm font-medium disabled:opacity-50"
                  style={{
                    backgroundColor: `${colors.error}22`,
                    color: colors.error,
                  }}
                >
                  {isLoading ? 'Cerrando...' : 'Cerrar sesión'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}