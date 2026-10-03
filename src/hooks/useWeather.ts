// ═══════════════════════════════════════════════════════════════
//  useWeather — météo complète via expo-location + Open-Meteo
//  Open-Meteo : gratuit, sans clé API, RGPD-friendly
// ═══════════════════════════════════════════════════════════════

import { useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as Location from 'expo-location';

type TFn = (key: string, opts?: Record<string, unknown>) => string;

export type HourlyWeather = { label: string; temp: number; emoji: string };
export type DailyWeather  = { label: string; min: number; max: number; emoji: string };

export type WeatherData = {
  temp:         number;
  apparentTemp: number;
  description:  string;
  emoji:        string;
  city:         string | null;
  hourly:       HourlyWeather[];
  daily:        DailyWeather[];
};

function interpretWMO(code: number, isDay: boolean, t: TFn): { description: string; emoji: string } {
  if (code === 0)  return { description: t('home.wmoClear'),       emoji: isDay ? '☀️' : '🌙' };
  if (code <= 2)   return { description: t('home.wmoPartly'),      emoji: isDay ? '🌤️' : '🌙' };
  if (code === 3)  return { description: t('home.wmoCloudy'),      emoji: '☁️' };
  if (code <= 49)  return { description: t('home.wmoFog'),         emoji: '🌫️' };
  if (code <= 57)  return { description: t('home.wmoDrizzle'),     emoji: '🌧️' };
  if (code <= 65)  return { description: t('home.wmoRain'),        emoji: '🌧️' };
  if (code <= 77)  return { description: t('home.wmoSnow'),        emoji: '❄️' };
  if (code <= 82)  return { description: t('home.wmoShowers'),     emoji: '🌦️' };
  if (code <= 86)  return { description: t('home.wmoSnowShowers'), emoji: '🌨️' };
  if (code <= 99)  return { description: t('home.wmoThunder'),     emoji: '⛈️' };
  return { description: t('home.wmoVariable'), emoji: '🌡️' };
}

export function useWeather() {
  const { t, i18n } = useTranslation();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const weatherRef = useRef<WeatherData | null>(null);
  useEffect(() => { weatherRef.current = weather; }, [weather]);

  useEffect(() => {
    let cancelled = false;
    let deniedOnce = false;

    async function load() {
      setLoading(true);
      try {
        // Verification silencieuse d'abord : si l'utilisateur a deja refuse,
        // on ne redemande pas (sinon la demande fait passer l'appli en
        // arriere-plan/premier plan, ce qui redeclenche AppState 'change'
        // et rappelle load() -> boucle infinie de popups de permission).
        let { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'undetermined') {
          ({ status } = await Location.requestForegroundPermissionsAsync());
        }
        if (status !== 'granted') {
          deniedOnce = true;
          if (!cancelled) { setLoading(false); setPermissionDenied(true); }
          return;
        }
        if (cancelled) return;
        setPermissionDenied(false);

        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
        if (cancelled) return;

        const { latitude, longitude } = loc.coords;

        let city: string | null = null;
        try {
          const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
          city = place?.city ?? place?.subregion ?? place?.region ?? null;
        } catch { /* ville optionnelle */ }

        const url = [
          `https://api.open-meteo.com/v1/forecast`,
          `?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}`,
          `&current=temperature_2m,apparent_temperature,weather_code,is_day`,
          `&hourly=temperature_2m,weather_code,is_day`,
          `&daily=temperature_2m_max,temperature_2m_min,weather_code`,
          `&timezone=auto&forecast_days=14`,
        ].join('');

        const res  = await fetch(url);
        if (!res.ok || cancelled) { setLoading(false); return; }
        const json = await res.json();

        // ── Météo actuelle ────────────────────────────────────────
        const temp         = Math.round(json.current?.temperature_2m ?? 0);
        const apparentTemp = Math.round(json.current?.apparent_temperature ?? temp);
        const code         = json.current?.weather_code ?? 0;
        const isDay        = (json.current?.is_day ?? 1) === 1;
        const { description, emoji } = interpretWMO(code, isDay, t);

        // ── Prévisions horaires (7 prochaines heures) ─────────────
        const hourlyTimes: string[] = json.hourly?.time ?? [];
        const hourlyTemps: number[] = json.hourly?.temperature_2m ?? [];
        const hourlyCodes: number[] = json.hourly?.weather_code ?? [];
        const hourlyIsDay: number[] = json.hourly?.is_day ?? [];

        const nowISO = new Date().toISOString().slice(0, 13);
        const startIdx = Math.max(0, hourlyTimes.findIndex((ts: string) => ts.startsWith(nowISO)));

        const hourly: HourlyWeather[] = Array.from({ length: 48 }, (_, i) => {
          const idx   = startIdx + i;
          const time  = hourlyTimes[idx] ?? '';
          const h     = time ? new Date(time).getHours() : 0;
          const label = i === 0 ? t('home.weatherNow') : `${String(h).padStart(2, '0')}.00`;
          const t2    = Math.round(hourlyTemps[idx] ?? 0);
          const { emoji: e } = interpretWMO(hourlyCodes[idx] ?? 0, (hourlyIsDay[idx] ?? 1) === 1, t);
          return { label, temp: t2, emoji: e };
        });

        // ── Prévisions 7 jours ────────────────────────────────────
        const dailyTimes: string[] = json.daily?.time ?? [];
        const dailyMax:   number[] = json.daily?.temperature_2m_max ?? [];
        const dailyMin:   number[] = json.daily?.temperature_2m_min ?? [];
        const dailyCodes: number[] = json.daily?.weather_code ?? [];

        const daily: DailyWeather[] = dailyTimes.slice(0, 14).map((dt: string, i: number) => {
          const label = i === 0
            ? t('home.weatherTodayShort')
            : i === 1
              ? t('home.weatherTomorrowShort')
              : new Date(dt).toLocaleDateString(i18n.language, { weekday: 'short' });
          return {
            label,
            max: Math.round(dailyMax[i] ?? 0),
            min: Math.round(dailyMin[i] ?? 0),
            emoji: interpretWMO(dailyCodes[i] ?? 0, true, t).emoji,
          };
        });

        if (!cancelled) setWeather({ temp, apparentTemp, description, emoji, city, hourly, daily });
      } catch {
        /* silencieux — météo optionnelle */
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    // Si la permission a été refusée puis accordée depuis les réglages,
    // retente automatiquement au retour sur l'appli (sans ça, le hook ne
    // se relance jamais puisque l'effet ne s'exécute qu'une fois au montage)
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && !weatherRef.current && !deniedOnce) {
        load();
      }
    });

    return () => { cancelled = true; sub.remove(); };
    // i18n.language en dépendance : recharge la météo (descriptions/labels traduits) au changement de langue
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i18n.language]);

  return { weather, loading, permissionDenied };
}
