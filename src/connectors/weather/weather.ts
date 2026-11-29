/**
 * מזג אוויר מ-Open-Meteo (חינם, בלי מפתח). ברירת מחדל: מזכרת בתיה.
 */
const LAT = 31.853;
const LON = 34.846;

const CODES: Record<number, string> = {
  0: "בהיר ☀️", 1: "בהיר ברובו 🌤️", 2: "מעונן חלקית ⛅", 3: "מעונן ☁️", 45: "ערפל 🌫️", 48: "ערפל 🌫️",
  51: "טפטוף 🌦️", 53: "טפטוף 🌦️", 55: "טפטוף 🌦️", 61: "גשם קל 🌧️", 63: "גשם 🌧️", 65: "גשם חזק 🌧️",
  80: "ממטרים 🌦️", 81: "ממטרים 🌧️", 82: "ממטרים חזקים ⛈️", 95: "סופת רעמים ⛈️", 96: "סופת רעמים ⛈️", 99: "סופת רעמים ⛈️",
};
const desc = (c: number) => CODES[c] ?? `קוד ${c}`;

interface Forecast {
  hourly: { time: string[]; temperature_2m: number[]; precipitation_probability: number[]; weather_code: number[]; wind_speed_10m: number[] };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    precipitation_sum: number[];
    weather_code: number[];
    sunset: string[];
  };
}

/** תחזית לימים הקרובים: סיכום יומי + פירוט כל 3 שעות בין 06:00 ל-21:00. */
export async function forecast(days: number): Promise<string> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
    `&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,weather_code,sunset` +
    `&timezone=Asia%2FJerusalem&forecast_days=${Math.min(Math.max(days, 1), 7)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`שירות מזג האוויר החזיר ${res.status}`);
  const f = (await res.json()) as Forecast;

  const out: string[] = [];
  f.daily.time.forEach((day, i) => {
    out.push(
      `${day}: ${desc(f.daily.weather_code[i]!)}, ${Math.round(f.daily.temperature_2m_min[i]!)}–${Math.round(f.daily.temperature_2m_max[i]!)}°, ` +
        `סיכוי גשם ${f.daily.precipitation_probability_max[i]}% (${f.daily.precipitation_sum[i]} מ"מ), שקיעה ${f.daily.sunset[i]!.slice(11)}`,
    );
    f.hourly.time.forEach((t, h) => {
      if (!t.startsWith(day)) return;
      const hour = Number(t.slice(11, 13));
      if (hour < 6 || hour > 21 || hour % 3 !== 0) return;
      out.push(
        `  ${t.slice(11)} ${Math.round(f.hourly.temperature_2m[h]!)}° ${desc(f.hourly.weather_code[h]!)} גשם ${f.hourly.precipitation_probability[h]}% רוח ${Math.round(f.hourly.wind_speed_10m[h]!)} קמ"ש`,
      );
    });
  });
  return out.join("\n");
}
