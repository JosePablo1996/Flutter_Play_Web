// src/pages/DeveloperPage.tsx
import { useState, useMemo, useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Code,
  Star,
  Shield,
  Sparkles,
  Globe,
  Database,
  Cloud,
  Layout,
  Zap,
  GitBranch,
  Code2,
  Braces,
  Server,
  Lock,
  RefreshCw,
  Download,
  Key,
  QrCode,
  Send,
  Bell,
  History,
  LogOut,
  Eye,
  Smartphone,
  Palette,
  Package,
  TrendingUp,
  Award,
  Users,
  AlertCircle,
  CheckSquare,
  Wallet,
  Target,
  Calendar,
  Fingerprint,
  Box,
  Layers,
  BadgeCheck,
} from 'lucide-react';

interface Technology {
  name: string;
  icon: ReactNode;
  color: string;
  category: string;
  description: string;
  version?: string;
}

const APP_VERSION = 'v2.6.0';

// Respaldo seguro para el avatar: evita TS2307 si el PNG aún no existe o se movió
const DEVELOPER_AVATAR_URL = (() => {
  try {
    return new URL('../assets/developer-avatar.png', import.meta.url).href;
  } catch {
    return '';
  }
})();

// Stack tecnológico completo de Flutter Play
const TECHNOLOGIES: Technology[] = [
  // FRONTEND CORE
  {
    name: 'React 18',
    icon: <Code2 className="w-5 h-5" />,
    color: 'blue',
    category: 'frontend',
    description:
      'Framework UI con Hooks, Concurrent Features y rendimiento optimizado',
    version: '18.2.0',
  },
  {
    name: 'TypeScript',
    icon: <Braces className="w-5 h-5" />,
    color: 'blue',
    category: 'frontend',
    description:
      'Tipado estático, interfaces y seguridad en tiempo de compilación',
    version: '5.0.0',
  },
  {
    name: 'Tailwind CSS',
    icon: <Palette className="w-5 h-5" />,
    color: 'cyan',
    category: 'frontend',
    description:
      'Utilidades CSS para diseño rápido, responsivo y personalizable',
    version: '3.4.0',
  },
  {
    name: 'Framer Motion',
    icon: <Sparkles className="w-5 h-5" />,
    color: 'pink',
    category: 'frontend',
    description:
      'Animaciones fluidas, transiciones y gestures para UI interactiva',
    version: '10.16.0',
  },
  {
    name: 'Vite',
    icon: <Zap className="w-5 h-5" />,
    color: 'yellow',
    category: 'frontend',
    description:
      'Build tool ultrarrápida con HMR y optimización de producción',
    version: '5.0.0',
  },
  {
    name: 'React Router v6',
    icon: <GitBranch className="w-5 h-5" />,
    color: 'red',
    category: 'frontend',
    description: 'Enrutamiento dinámico, rutas protegidas y lazy loading',
    version: '6.20.0',
  },
  {
    name: 'Axios',
    icon: <Cloud className="w-5 h-5" />,
    color: 'blue',
    category: 'frontend',
    description: 'Cliente HTTP con interceptores y manejo de errores',
    version: '1.6.0',
  },

  // BACKEND & DATABASE
  {
    name: 'FastAPI',
    icon: <Server className="w-5 h-5" />,
    color: 'green',
    category: 'backend',
    description:
      'API REST asíncrona con Python, documentación automática OpenAPI',
    version: '0.100.0',
  },
  {
    name: 'Supabase',
    icon: <Database className="w-5 h-5" />,
    color: 'green',
    category: 'backend',
    description:
      'Backend como servicio con PostgreSQL, autenticación y storage',
    version: '2.39.0',
  },
  {
    name: 'PostgreSQL',
    icon: <Database className="w-5 h-5" />,
    color: 'blue',
    category: 'backend',
    description: 'Base de datos relacional robusta con soporte JSON y RLS',
    version: '15.0',
  },
  {
    name: 'SQLAlchemy',
    icon: <Box className="w-5 h-5" />,
    color: 'blue',
    category: 'backend',
    description: 'ORM para Python con migraciones y relaciones complejas',
    version: '2.0.0',
  },
  {
    name: 'Pydantic',
    icon: <CheckSquare className="w-5 h-5" />,
    color: 'green',
    category: 'backend',
    description: 'Validación de datos, modelos y serialización',
    version: '2.5.0',
  },

  // SEGURIDAD Y AUTENTICACIÓN
  {
    name: 'WebAuthn',
    icon: <Fingerprint className="w-5 h-5" />,
    color: 'purple',
    category: 'security',
    description:
      'Passkeys: huella digital, Face ID, Windows Hello para login biométrico',
    version: 'Level 3',
  },
  {
    name: 'TOTP 2FA',
    icon: <Lock className="w-5 h-5" />,
    color: 'purple',
    category: 'security',
    description:
      'Google Authenticator, Authy, Microsoft Authenticator - códigos de 6 dígitos',
    version: 'RFC 6238',
  },
  {
    name: 'QR Code',
    icon: <QrCode className="w-5 h-5" />,
    color: 'purple',
    category: 'security',
    description: 'Generación de códigos QR para configuración rápida de 2FA',
    version: 'pyotp',
  },
  {
    name: 'OTP Email',
    icon: <Send className="w-5 h-5" />,
    color: 'blue',
    category: 'security',
    description:
      'Verificación por código de 6 dígitos para login sin contraseña',
    version: 'Custom',
  },
  {
    name: 'JWT Tokens',
    icon: <Key className="w-5 h-5" />,
    color: 'amber',
    category: 'security',
    description: 'HS256 + ES256 para autenticación dual y refresh tokens',
    version: 'JWT',
  },
  {
    name: 'Password History',
    icon: <History className="w-5 h-5" />,
    color: 'amber',
    category: 'security',
    description:
      'Últimas 5 contraseñas almacenadas, sin reutilización permitida',
    version: 'Custom',
  },
  {
    name: 'Session Invalidation',
    icon: <LogOut className="w-5 h-5" />,
    color: 'amber',
    category: 'security',
    description:
      'Cierre automático de sesiones al cambiar contraseña o desactivar 2FA',
    version: 'Custom',
  },
  {
    name: 'RLS Policies',
    icon: <Shield className="w-5 h-5" />,
    color: 'purple',
    category: 'security',
    description:
      'Seguridad a nivel de filas en Supabase, aislamiento de datos por usuario',
    version: 'Supabase RLS',
  },

  // CARACTERÍSTICAS DE LA APP
  {
    name: 'Gestión de Gastos',
    icon: <Wallet className="w-5 h-5" />,
    color: 'green',
    category: 'features',
    description: 'CRUD completo de gastos con categorías personalizables',
    version: '1.0',
  },
  {
    name: 'Presupuestos',
    icon: <Target className="w-5 h-5" />,
    color: 'orange',
    category: 'features',
    description:
      'Presupuestos mensuales por categoría con alertas al 70% y 100%',
    version: '1.5',
  },
  {
    name: 'Gastos Recurrentes',
    icon: <RefreshCw className="w-5 h-5" />,
    color: 'cyan',
    category: 'features',
    description:
      'Gastos diarios, semanales, mensuales o anuales automatizados',
    version: '1.5',
  },
  {
    name: 'Dashboard Estadístico',
    icon: <TrendingUp className="w-5 h-5" />,
    color: 'blue',
    category: 'features',
    description:
      'Gráficos de barras, pastel y área con filtros por fecha/categoría',
    version: '1.0',
  },
  {
    name: 'Calendario de Gastos',
    icon: <Calendar className="w-5 h-5" />,
    color: 'purple',
    category: 'features',
    description: 'Visualización de gastos por día con montos en el calendario',
    version: '1.0',
  },
  {
    name: 'Exportación de Datos',
    icon: <Download className="w-5 h-5" />,
    color: 'emerald',
    category: 'features',
    description: 'Exportar gastos a CSV o JSON para respaldo',
    version: '1.5',
  },

  // UI/UX Y DISEÑO
  {
    name: 'Modo Oscuro/Claro',
    icon: <Eye className="w-5 h-5" />,
    color: 'gray',
    category: 'design',
    description:
      'Tema oscuro/claro automático con persistencia en localStorage',
    version: '1.0',
  },
  {
    name: '12 Temas de Color',
    icon: <Palette className="w-5 h-5" />,
    color: 'pink',
    category: 'design',
    description:
      'Neon, Azul, Púrpura, Verde, Rojo, Naranja, Rosa, Cian, Amarillo, Teal, Índigo, Marrón',
    version: '2.0',
  },
  {
    name: 'Glassmorphism',
    icon: <Layers className="w-5 h-5" />,
    color: 'cyan',
    category: 'design',
    description: 'Efectos de vidrio y backdrop-blur en toda la interfaz',
    version: '1.5',
  },
  {
    name: 'Responsive Design',
    icon: <Smartphone className="w-5 h-5" />,
    color: 'green',
    category: 'design',
    description: 'Adaptación a móvil, tablet y desktop con Tailwind',
    version: '1.0',
  },

  // SESIONES Y SEGURIDAD
  {
    name: 'Sesiones Activas',
    icon: <Users className="w-5 h-5" />,
    color: 'blue',
    category: 'sessions',
    description:
      'Lista de dispositivos conectados con detalles (IP, navegador, SO)',
    version: '2.3',
  },
  {
    name: 'Historial de Accesos',
    icon: <History className="w-5 h-5" />,
    color: 'purple',
    category: 'sessions',
    description:
      'Registro completo de inicios de sesión con filtros y exportación',
    version: '2.3',
  },
  {
    name: 'Cambios de Seguridad',
    icon: <Shield className="w-5 h-5" />,
    color: 'amber',
    category: 'sessions',
    description: 'Auditoría de cambios de contraseña y configuración 2FA',
    version: '2.3',
  },

  // NOTIFICACIONES
  {
    name: 'Toast Notifications',
    icon: <Bell className="w-5 h-5" />,
    color: 'pink',
    category: 'notifications',
    description:
      'Notificaciones tipo toast con auto-cierre y tipos (éxito, error, advertencia, info)',
    version: '2.5',
  },
  {
    name: 'Alertas en Tiempo Real',
    icon: <Send className="w-5 h-5" />,
    color: 'cyan',
    category: 'notifications',
    description: 'Alertas de nuevos dispositivos y cambios de seguridad',
    version: '2.5',
  },

  // HOSTING Y DESPLIEGUE
  {
    name: 'Render',
    icon: <Cloud className="w-5 h-5" />,
    color: 'blue',
    category: 'hosting',
    description: 'Hosting de la API FastAPI con despliegue automático',
    version: 'Production',
  },
  {
    name: 'Vercel',
    icon: <Globe className="w-5 h-5" />,
    color: 'black',
    category: 'hosting',
    description: 'Hosting del frontend React con CDN global',
    version: 'Production',
  },
];

const CATEGORIES: { id: string; name: string; icon: ReactNode }[] = [
  { id: 'all', name: 'Todas', icon: <Package className="w-3.5 h-3.5" /> },
  { id: 'frontend', name: 'Frontend', icon: <Layout className="w-3.5 h-3.5" /> },
  { id: 'backend', name: 'Backend', icon: <Server className="w-3.5 h-3.5" /> },
  { id: 'security', name: 'Seguridad', icon: <Shield className="w-3.5 h-3.5" /> },
  { id: 'features', name: 'Características', icon: <Star className="w-3.5 h-3.5" /> },
  { id: 'design', name: 'Diseño', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'sessions', name: 'Sesiones', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'notifications', name: 'Notificaciones', icon: <Bell className="w-3.5 h-3.5" /> },
  { id: 'hosting', name: 'Hosting', icon: <Globe className="w-3.5 h-3.5" /> },
];

const COLOR_MAP: Record<string, string> = {
  blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25',
  cyan: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
  pink: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/25',
  green: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25',
  yellow: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/25',
  red: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25',
  purple: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25',
  indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
  teal: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/25',
  orange: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25',
  amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
  emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
  gray: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/25',
  black:
    'bg-gray-800/10 text-gray-800 dark:text-gray-300 border-gray-800/20 dark:border-gray-700/40',
};

const getColorClasses = (color: string) => COLOR_MAP[color] || COLOR_MAP.gray;

export default function DeveloperPage() {
  const navigate = useNavigate();
  const { colors } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTech, setSelectedTech] = useState<Technology | null>(null);
  const [avatarError, setAvatarError] = useState<boolean>(false);

  const filteredTechnologies = useMemo(() => {
    if (selectedCategory === 'all') return TECHNOLOGIES;
    return TECHNOLOGIES.filter((tech) => tech.category === selectedCategory);
  }, [selectedCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: TECHNOLOGIES.length };
    for (const tech of TECHNOLOGIES) {
      counts[tech.category] = (counts[tech.category] || 0) + 1;
    }
    return counts;
  }, []);

  // Cerrar modal con Escape
  useEffect(() => {
    if (!selectedTech) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedTech(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTech]);

  const stats = useMemo(
    () => [
      {
        icon: <Award className="w-5 h-5" />,
        value: APP_VERSION,
        label: 'Versión actual',
        color: colors.primary,
      },
      {
        icon: <Package className="w-5 h-5" />,
        value: TECHNOLOGIES.length,
        label: 'Tecnologías',
        color: colors.secondary,
      },
      {
        icon: <GitBranch className="w-5 h-5" />,
        value: '200+',
        label: 'Commits',
        color: colors.success,
      },
      {
        icon: <Code className="w-5 h-5" />,
        value: '15k+',
        label: 'Líneas de código',
        color: colors.info,
      },
    ],
    [colors.primary, colors.secondary, colors.success, colors.info]
  );

  const features = useMemo(
    () => [
      {
        icon: <Shield className="w-4 h-4" />,
        text: 'Autenticación biométrica con WebAuthn',
        color: '#8B5CF6',
      },
      {
        icon: <Lock className="w-4 h-4" />,
        text: '2FA con Google Authenticator',
        color: colors.primary,
      },
      {
        icon: <Target className="w-4 h-4" />,
        text: 'Presupuestos inteligentes con alertas',
        color: colors.success,
      },
      {
        icon: <TrendingUp className="w-4 h-4" />,
        text: 'Estadísticas con gráficos interactivos',
        color: colors.info,
      },
      {
        icon: <Download className="w-4 h-4" />,
        text: 'Exportación a CSV/JSON',
        color: colors.warning,
      },
      {
        icon: <Smartphone className="w-4 h-4" />,
        text: 'Diseño totalmente responsivo',
        color: colors.secondary,
      },
    ],
    [colors.primary, colors.success, colors.info, colors.warning, colors.secondary]
  );

  return (
    <div
      className="min-h-screen transition-colors duration-300 pb-8"
      style={{ backgroundColor: colors.background }}
    >
      {/* Header con efecto Liquid Glass */}
      <div
        className="sticky top-0 z-20 backdrop-blur-xl border-b transition-all duration-300"
        style={{
          background: `linear-gradient(135deg, ${colors.surface}d8, ${colors.surface}b8)`,
          borderColor: colors.border,
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.12)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05, x: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate('/settings')}
                className="p-2 rounded-xl transition-colors hover:bg-white/10"
                aria-label="Volver a configuración"
              >
                <ArrowLeft
                  className="w-5 h-5"
                  style={{ color: colors.textSecondary }}
                />
              </motion.button>

              <div className="flex items-center gap-3">
                <div
                  className="w-1.5 h-7 rounded-full"
                  style={{
                    background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                  }}
                />
                <h1
                  className="text-lg sm:text-xl font-bold"
                  style={{
                    background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}
                >
                  Perfil del Desarrollador
                </h1>
              </div>
            </div>

            <span
              className="px-3 py-1 rounded-full text-xs font-semibold"
              style={{
                backgroundColor: `${colors.primary}20`,
                color: colors.primary,
                border: `1px solid ${colors.primary}35`,
              }}
            >
              {APP_VERSION}
            </span>
          </div>
        </div>
      </div>

      {/* Banner principal panorámico */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative aspect-[21/7] min-h-[180px] max-h-[260px] w-full overflow-hidden rounded-3xl shadow-2xl"
          style={{ border: `1px solid ${colors.primary}30` }}
        >
          <div
            className="w-full h-full flex flex-col items-center justify-center relative"
            style={{
              background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
            }}
          >
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
                backgroundSize: '20px 20px',
              }}
            />
            <div
              className="absolute -top-32 -right-32 w-72 h-72 rounded-full blur-3xl opacity-40"
              style={{ backgroundColor: '#FFFFFF' }}
            />
            <div
              className="absolute -bottom-32 -left-32 w-72 h-72 rounded-full blur-3xl opacity-30"
              style={{ backgroundColor: '#000000' }}
            />

            <div className="relative z-10 flex flex-col items-center px-4">
              <h2 className="text-4xl md:text-6xl font-black text-white drop-shadow-2xl tracking-tight">
                Flutter
                <span
                  style={{
                    color: colors.primary === '#00E676' ? '#111827' : '#FEF08A',
                  }}
                >
                  Play
                </span>
              </h2>
            </div>

            <div className="absolute top-4 right-4">
              <span className="inline-flex items-center px-3 py-1 bg-black/25 backdrop-blur-md rounded-full text-white text-xs font-semibold border border-white/25 shadow-lg">
                {APP_VERSION}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Avatar circular sobre el banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className="relative -mt-16 flex justify-center"
        >
          <div className="relative">
            <div
              className="w-32 h-32 rounded-full p-1 shadow-2xl"
              style={{
                backgroundColor: colors.surface,
                border: `2.5px solid ${colors.primary}`,
              }}
            >
              {DEVELOPER_AVATAR_URL && !avatarError ? (
                <img
                  src={DEVELOPER_AVATAR_URL}
                  alt="Avatar desarrollador"
                  decoding="async"
                  className="w-full h-full rounded-full object-cover object-[50%_18%]"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <div
                  className="w-full h-full rounded-full flex items-center justify-center text-3xl font-black text-white"
                  style={{
                    background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                  }}
                >
                  PM
                </div>
              )}
            </div>

            <div
              className="absolute bottom-1 left-1 w-7 h-7 rounded-full flex items-center justify-center border-2 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #60A5FA, #2563EB)',
                borderColor: colors.surface,
              }}
              title="Desarrollador verificado"
            >
              <BadgeCheck className="w-4 h-4 text-white" />
            </div>

            <div
              className="absolute bottom-1 right-1 w-7 h-7 rounded-full flex items-center justify-center border-2 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #FBBF24, #D97706)',
                borderColor: colors.surface,
              }}
              title="Creador"
            >
              <Star className="w-3.5 h-3.5 text-slate-950 fill-slate-950" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Información del desarrollador */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-5">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="text-center"
        >
          <h2
            className="text-2xl font-bold tracking-tight mb-1"
            style={{ color: colors.text }}
          >
            José Pablo Miranda Quintanilla
          </h2>
          <p
            className="text-sm font-semibold mb-3"
            style={{ color: colors.primary }}
          >
            Desarrollador Full Stack
          </p>
          <p
            className="text-sm max-w-2xl mx-auto px-2 leading-relaxed"
            style={{ color: colors.textSecondary }}
          >
            Apasionado por la tecnología y la educación financiera. Creador de
            Flutter Play, una plataforma diseñada para gestionar finanzas
            personales de manera inteligente y segura.
          </p>
        </motion.div>
      </div>

      {/* Filtro de categorías */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-7">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="flex flex-wrap justify-center gap-2"
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <motion.button
                type="button"
                key={cat.id}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setSelectedCategory(cat.id)}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 flex items-center gap-1.5"
                style={{
                  backgroundColor: isSelected ? colors.primary : `${colors.surface}99`,
                  color: isSelected ? '#0f172a' : colors.textSecondary,
                  border: `1px solid ${isSelected ? colors.primary : colors.border}`,
                  fontWeight: isSelected ? 600 : 500,
                }}
              >
                {cat.icon}
                <span>{cat.name}</span>
                <span className="text-[10px] opacity-75">
                  ({categoryCounts[cat.id] ?? 0})
                </span>
              </motion.button>
            );
          })}
        </motion.div>
      </div>

      {/* Stack Tecnológico */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
          className="rounded-3xl p-6 backdrop-blur-sm"
          style={{
            backgroundColor: `${colors.surface}cc`,
            border: `1px solid ${colors.border}`,
          }}
        >
          <div className="flex items-center justify-between mb-5">
            <h3
              className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2"
              style={{ color: colors.textSecondary }}
            >
              <Package className="w-4 h-4" style={{ color: colors.primary }} />
              Stack Tecnológico
              <span className="text-xs font-normal opacity-60">
                ({filteredTechnologies.length})
              </span>
            </h3>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-medium hover:underline"
                style={{ color: colors.primary }}
              >
                Ver todas
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {filteredTechnologies.map((tech) => (
              <motion.button
                type="button"
                key={tech.name}
                layout
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedTech(tech)}
                className={`p-3.5 rounded-2xl border ${getColorClasses(
                  tech.color
                )} flex flex-col items-center text-center group transition-colors`}
              >
                <div className="p-2 rounded-full mb-2 group-hover:scale-110 transition-transform">
                  {tech.icon}
                </div>
                <span
                  className="text-xs font-semibold mb-0.5"
                  style={{ color: colors.text }}
                >
                  {tech.name}
                </span>
                <span
                  className="text-[10px] opacity-70 hidden sm:block line-clamp-1"
                  style={{ color: colors.textSecondary }}
                >
                  {tech.description.split('.')[0]}
                </span>
              </motion.button>
            ))}
          </div>

          {filteredTechnologies.length === 0 && (
            <div className="text-center py-12">
              <AlertCircle
                className="w-12 h-12 mx-auto mb-3 opacity-50"
                style={{ color: colors.textSecondary }}
              />
              <p style={{ color: colors.textSecondary }}>
                No hay tecnologías en esta categoría
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Estadísticas */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl p-4 text-center backdrop-blur-sm"
              style={{
                backgroundColor: `${colors.surface}cc`,
                border: `1px solid ${colors.border}`,
              }}
            >
              <div className="flex justify-center mb-2">
                <div
                  className="p-2.5 rounded-xl"
                  style={{
                    backgroundColor: `${stat.color}20`,
                    color: stat.color,
                  }}
                >
                  {stat.icon}
                </div>
              </div>
              <div
                className="text-xl font-bold"
                style={{ color: colors.text }}
              >
                {stat.value}
              </div>
              <div
                className="text-xs mt-0.5"
                style={{ color: colors.textSecondary }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Características destacadas */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div
          className="rounded-3xl p-6 backdrop-blur-sm"
          style={{
            backgroundColor: `${colors.primary}0d`,
            border: `1px solid ${colors.primary}2c`,
          }}
        >
          <h3
            className="text-xs font-semibold uppercase tracking-wider mb-4 flex items-center gap-2"
            style={{ color: colors.textSecondary }}
          >
            <Star className="w-3.5 h-3.5" style={{ color: colors.warning }} />
            Características Destacadas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {features.map((feature) => (
              <div
                key={feature.text}
                className="flex items-center gap-3 p-3 rounded-xl"
                style={{
                  backgroundColor: `${colors.surface}cc`,
                  border: `1px solid ${colors.border}80`,
                }}
              >
                <div
                  className="p-2 rounded-lg shrink-0"
                  style={{
                    backgroundColor: `${feature.color}20`,
                    color: feature.color,
                  }}
                >
                  {feature.icon}
                </div>
                <span className="text-xs font-medium" style={{ color: colors.text }}>
                  {feature.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Conectar conmigo */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="border-t pt-6" style={{ borderColor: colors.border }}>
          <h3
            className="text-xs font-semibold uppercase tracking-wider mb-4 text-center"
            style={{ color: colors.textSecondary }}
          >
            Conectar conmigo
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
            <motion.button
              type="button"
              whileHover={{ scale: 1.015, x: 2 }}
              whileTap={{ scale: 0.985 }}
              onClick={() =>
                window.open(
                  'https://github.com/JosePablo1996',
                  '_blank',
                  'noopener,noreferrer'
                )
              }
              className="w-full p-4 rounded-2xl flex items-center gap-3 transition-colors group"
              style={{
                backgroundColor: `${colors.surface}cc`,
                border: `1px solid ${colors.border}`,
              }}
            >
              <div className="w-10 h-10 rounded-xl bg-gray-900 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Code className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 text-left">
                <span
                  className="font-semibold text-sm block"
                  style={{ color: colors.text }}
                >
                  GitHub
                </span>
                <span
                  className="text-xs"
                  style={{ color: colors.textSecondary }}
                >
                  @JosePablo1996
                </span>
              </div>
              <ArrowLeft
                className="w-5 h-5 rotate-180 opacity-50 group-hover:translate-x-1 transition-transform"
                style={{ color: colors.textSecondary }}
              />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.015, x: 2 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => {
                window.location.href = 'mailto:pabloboquintanilla988@gmail.com';
              }}
              className="w-full p-4 rounded-2xl flex items-center gap-3 transition-colors group"
              style={{
                backgroundColor: `${colors.surface}cc`,
                border: `1px solid ${colors.border}`,
              }}
            >
              <div className="w-10 h-10 rounded-xl bg-red-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Send className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 text-left">
                <span
                  className="font-semibold text-sm block"
                  style={{ color: colors.text }}
                >
                  Email
                </span>
                <span
                  className="text-xs truncate block"
                  style={{ color: colors.textSecondary }}
                >
                  pabloboquintanilla988@gmail.com
                </span>
              </div>
              <ArrowLeft
                className="w-5 h-5 rotate-180 opacity-50 group-hover:translate-x-1 transition-transform"
                style={{ color: colors.textSecondary }}
              />
            </motion.button>
          </div>
        </div>
      </div>

      {/* Modal de detalles de tecnología */}
      <AnimatePresence>
        {selectedTech && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
              onClick={() => setSelectedTech(null)}
            />
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="relative rounded-3xl w-full max-w-md shadow-2xl overflow-hidden"
              style={{
                background: `linear-gradient(180deg, ${colors.surface}f5 0%, ${colors.background}f8 100%)`,
                border: `1px solid ${colors.border}`,
                backdropFilter: 'blur(20px)',
              }}
            >
              <div className="p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div
                    className={`p-3 rounded-2xl border ${getColorClasses(
                      selectedTech.color
                    )}`}
                  >
                    {selectedTech.icon}
                  </div>
                  <div>
                    <h3
                      className="text-xl font-bold"
                      style={{ color: colors.text }}
                    >
                      {selectedTech.name}
                    </h3>
                    {selectedTech.version && (
                      <p
                        className="text-xs"
                        style={{ color: colors.textSecondary }}
                      >
                        v{selectedTech.version}
                      </p>
                    )}
                  </div>
                </div>

                <p
                  className="text-sm leading-relaxed mb-5"
                  style={{ color: colors.textSecondary }}
                >
                  {selectedTech.description}
                </p>

                <div className="flex gap-2 mb-5">
                  <span
                    className="text-xs font-medium px-3 py-1 rounded-full"
                    style={{
                      backgroundColor: `${colors.primary}20`,
                      color: colors.primary,
                    }}
                  >
                    {CATEGORIES.find((c) => c.id === selectedTech.category)
                      ?.name || selectedTech.category}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTech(null)}
                  className="w-full py-2.5 rounded-xl font-semibold text-sm transition-transform active:scale-[0.99]"
                  style={{
                    background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})`,
                    color: '#ffffff',
                  }}
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <p
          className="text-center text-xs"
          style={{ color: colors.textSecondary }}
        >
          Flutter Play {APP_VERSION} · Todos los derechos reservados ·
          Desarrollado con React, FastAPI y Supabase
        </p>
      </div>
    </div>
  );
}