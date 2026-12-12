import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { config } from "../../config.js";
import { DATA_DIR } from "../../db/index.js";

export const STRAVA_TOKEN_PATH = path.join(DATA_DIR, "strava-token.json");
const API = "https://www.strava.com/api/v3";

interface Token {
  access_token: string;
  refresh_token: string;
  expires_at: number; // שניות
}

export function stravaConfigured(): boolean {
  return !!(config.STRAVA_CLIENT_ID && config.STRAVA_CLIENT_SECRET && existsSync(STRAVA_TOKEN_PATH));
}

/** מחליף קוד אישור / טוקן ישן בטוקן חדש. */
export async function exchangeToken(params: Record<string, string>, clientId: string, clientSecret: string): Promise<Token> {
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...params }),
  });
  if (!res.ok) throw new Error(`סטראבה החזירה ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const t = (await res.json()) as Token;
  writeFileSync(STRAVA_TOKEN_PATH, JSON.stringify({ access_token: t.access_token, refresh_token: t.refresh_token, expires_at: t.expires_at }));
  return t;
}

async function accessToken(): Promise<string> {
  if (!stravaConfigured()) throw new Error("סטראבה לא מחוברת. מריצים במחשב: npm run strava-auth");
  let t = JSON.parse(readFileSync(STRAVA_TOKEN_PATH, "utf8")) as Token;
  if (t.expires_at - 60 < Date.now() / 1000) {
    t = await exchangeToken({ grant_type: "refresh_token", refresh_token: t.refresh_token }, config.STRAVA_CLIENT_ID!, config.STRAVA_CLIENT_SECRET!);
  }
  return t.access_token;
}

async function get<T>(pathAndQuery: string): Promise<T> {
  const res = await fetch(`${API}${pathAndQuery}`, { headers: { Authorization: `Bearer ${await accessToken()}` } });
  if (!res.ok) throw new Error(`סטראבה: ${res.status}`);
  return (await res.json()) as T;
}

interface Activity {
  id: number;
  name: string;
  sport_type: string;
  start_date_local: string;
  distance: number; // מטר
  moving_time: number; // שניות
  elapsed_time: number;
  total_elevation_gain: number;
  average_heartrate?: number;
  max_heartrate?: number;
}

interface Lap {
  lap_index: number;
  distance: number;
  moving_time: number;
  average_heartrate?: number;
}

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;
const pace = (meters: number, sec: number) => (meters > 0 ? `${mmss(sec / (meters / 1000))}/ק"מ` : "-");

function summarize(a: Activity): string {
  const km = (a.distance / 1000).toFixed(2);
  const hr = a.average_heartrate ? ` | דופק ממוצע ${Math.round(a.average_heartrate)}` : "";
  const runPace = /Run/.test(a.sport_type) ? ` | קצב ${pace(a.distance, a.moving_time)}` : "";
  return `${a.start_date_local.replace("T", " ").slice(0, 16)} | ${a.sport_type} | ${a.name} | ${km} ק"מ | זמן ${mmss(a.moving_time)}${runPace}${hr} | id=${a.id}`;
}

/** פעילויות מהימים האחרונים. */
export async function recentActivities(days: number): Promise<string> {
  const after = Math.floor(Date.now() / 1000 - days * 86_400);
  const list = await get<Activity[]>(`/athlete/activities?after=${after}&per_page=50`);
  return list.length ? list.map(summarize).join("\n") : "אין פעילויות בסטראבה בתקופה הזו.";
}

/** פרטי פעילות אחת, כולל הקפות (לאינטרוולים). */
export async function activityDetails(id: number): Promise<string> {
  const a = await get<Activity>(`/activities/${id}`);
  const laps = await get<Lap[]>(`/activities/${id}/laps`);
  const lapLines = laps.map(
    (l) => `  הקפה ${l.lap_index}: ${(l.distance / 1000).toFixed(2)} ק"מ, ${mmss(l.moving_time)}, קצב ${pace(l.distance, l.moving_time)}${l.average_heartrate ? `, דופק ${Math.round(l.average_heartrate)}` : ""}`,
  );
  return [summarize(a), `טיפוס מצטבר: ${Math.round(a.total_elevation_gain)} מ'`, "הקפות:", ...lapLines].join("\n");
}
