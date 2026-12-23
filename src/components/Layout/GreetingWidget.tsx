import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { profileApi } from '../../services/api';
import type { User } from '../../types';
import { Sunrise, Sun, Sunset, Moon, Clock } from 'lucide-react';

interface GreetingWidgetProps {
  className?: string;
}

type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

const WEEKDAYS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export default function GreetingWidget({ className = '' }: GreetingWidgetProps) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [profile, setProfile] = useState<User | null>(null);
  const [currentTime, setCurrentTime] = useState(() => new Date());

  // Sincronizar el reloj al inicio del siguiente minuto y refrescar cada 60s
  useEffect(() => {
    let intervalId: number | undefined;
    const now = new Date();
    const msUntilNextMinute =
      (60 - now.getSeconds()) * 1000 - now.getMilliseconds();

    const timeoutId = window.setTimeout(() => {
      setCurrentTime(new Date());
      intervalId = window.setInterval(() => {
        setCurrentTime(new Date());
      }, 60000);
    }, Math.max(0, msUntilNextMinute));

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, []);

  // Cargar perfil para obtener el nombre más reciente
  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await profileApi.get();
        if (active) {
          setProfile(response.data);
        }
      } catch (error) {
        console.error('Error loading profile for greeting:', error);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const period: TimePeriod = useMemo(() => {
    const hour = currentTime.getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'afternoon';
    if (hour >= 18 && hour < 22) return 'evening';
    return 'night';
  }, [currentTime]);

  const greeting = useMemo(() => {
    switch (period) {
      case 'morning':
        return 'Buenos días';
      case 'afternoon':
        return 'Buenas tardes';
      case 'evening':
        return 'Buenas noches';
      default:
        return 'Buenas noches';
    }
  }, [period]);

  const themeStyle = useMemo(() => {
    switch (period) {
      case 'morning':
        return {
          from: '#F59E0B',
          via: '#EA580C',
          to: '#9A3412',
          glow: 'rgba(245, 158, 11, 0.28)',
          Icon: Sunrise,
        };
      case 'afternoon':
        return {
          from: '#0EA5E9',
          via: '#2563EB',
          to: '#1E3A8A',
          glow: 'rgba(14, 165, 233, 0.28)',
          Icon: Sun,
        };
      case 'evening':
        return {
          from: '#6366F1',
          via: '#7C3AED',
          to: '#4C1D95',
          glow: 'rgba(99, 102, 241, 0.28)',
          Icon: Sunset,
        };
      default:
        return {
          from: '#6D28D9',
          via: '#9333EA',
          to: '#311042',
          glow: 'rgba(147, 51, 234, 0.30)',
          Icon: Moon,
        };
    }
  }, [period]);

  const formattedTime = useMemo(() => {
    let hour = currentTime.getHours();
    const minute = currentTime.getMinutes().toString().padStart(2, '0');
    const meridiem = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12;
    if (hour === 0) hour = 12;
    return `${hour}:${minute} ${meridiem}`;
  }, [currentTime]);

  const formattedDate = useMemo(() => {
    return `${WEEKDAYS[currentTime.getDay()]}, ${currentTime.getDate()} de ${
      MONTHS[currentTime.getMonth()]
    }`;
  }, [currentTime]);

  const displayName = useMemo(() => {
    const rawName =
      profile?.full_name ||
      user?.full_name ||
      user?.email?.split('@')[0] ||
      'Usuario';
    const trimmed = rawName.trim();
    return trimmed.length > 28 ? `${trimmed.slice(0, 28)}…` : trimmed;
  }, [profile?.full_name, user?.full_name, user?.email]);

  const PeriodIcon = themeStyle.Icon;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border backdrop-blur-md transition-all duration-500 ${className}`}
      style={{
        borderColor: 'rgba(255, 255, 255, 0.16)',
        boxShadow: `0 12px 28px ${themeStyle.glow}`,
      }}
    >
      {/* Fondo degradado panorámico */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, ${themeStyle.from} 0%, ${themeStyle.via} 55%, ${themeStyle.to} 100%)`,
        }}
      />

      {/* Destellos suaves */}
      <div
        className="absolute -top-8 -right-8 w-28 h-28 rounded-full opacity-25 blur-2xl pointer-events-none"
        style={{ backgroundColor: '#FFFFFF' }}
      />
      <div
        className="absolute -bottom-10 -left-8 w-28 h-28 rounded-full opacity-20 blur-2xl pointer-events-none"
        style={{ backgroundColor: colors.background }}
      />

      {/* Marca de agua sutil */}
      <div className="absolute -bottom-3 -right-2 opacity-10 pointer-events-none">
        <PeriodIcon className="w-16 h-16 text-white" strokeWidth={1.5} />
      </div>

      {/* Contenido centrado */}
      <div className="relative px-4 py-3.5 flex flex-col items-center text-center">
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/20 border border-white/20">
            <Clock className="w-3 h-3 text-white/90" />
            <span className="text-white font-bold text-[11px] tracking-wide tabular-nums">
              {formattedTime}
            </span>
          </div>

          <div
            className="w-7 h-7 rounded-xl flex items-center justify-center bg-white/15 border border-white/25"
            aria-hidden="true"
          >
            <PeriodIcon className="w-3.5 h-3.5 text-white" />
          </div>
        </div>

        <p className="text-white/85 text-[10px] font-medium tracking-wide">
          {formattedDate}
        </p>

        <div className="w-14 h-px my-1.5 bg-gradient-to-r from-transparent via-white/60 to-transparent rounded-full" />

        <p className="text-white/90 text-[11px] font-medium leading-tight">
          {greeting}
        </p>
        <h2 className="text-white font-bold text-sm leading-snug truncate max-w-full">
          {displayName}
        </h2>
      </div>
    </div>
  );
}