/**
 * מחבר את סטראבה (פעם אחת).
 * הרצה: npm run strava-auth  → מדביקים Client ID ו-Client Secret → מאשרים בדפדפן.
 */
import { exec } from "node:child_process";
import { createServer } from "node:http";
import { exchangeToken } from "../src/connectors/strava/strava.js";
import { setEnvValues } from "./env-file.js";
import { ask, askHidden, clearScreen } from "./prompt.js";

const clientId = (await ask("\nהקלד את ה-Client ID (מספר, למשל 301897) ולחץ Enter:\n> ")).replace(/\s/g, "");
if (!/^\d+$/.test(clientId)) {
  console.log(`❌ ה-Client ID צריך להיות רק ספרות (קיבלתי ${clientId.length} תווים שהם לא רק ספרות). נסה שוב: npm run strava-auth`);
  process.exit(1);
}
const clientSecret = (await askHidden("\nהדבק את ה-Client Secret (קליק ימני, יוסתר בכוכביות) ולחץ Enter:\n> ")).replace(/\s/g, "");
clearScreen();
if (!/^[0-9a-f]{30,}$/i.test(clientSecret)) {
  console.log(
    clientSecret.length === 0
      ? "❌ ה-Client Secret לא הודבק (קיבלתי 0 תווים). באתר: Show ← מסמנים ← Ctrl+C, ובחלון: קליק ימני. נסה שוב: npm run strava-auth"
      : `❌ ה-Client Secret לא נראה נכון (קיבלתי ${clientSecret.length} תווים, צריך בערך 40 אותיות ומספרים). נסה שוב: npm run strava-auth`,
  );
  process.exit(1);
}

const PORT = 53683;
const redirect = `http://localhost:${PORT}`;
const url =
  `https://www.strava.com/oauth/authorize?client_id=${clientId}&response_type=code` +
  `&redirect_uri=${encodeURIComponent(redirect)}&approval_prompt=force&scope=read,activity:read_all`;

const code = await new Promise<string>((resolve, reject) => {
  const server = createServer((req, res) => {
    const u = new URL(req.url ?? "/", redirect);
    const c = u.searchParams.get("code");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(
      c
        ? '<h2 dir="rtl" style="font-family:sans-serif">✅ סטראבה חוברה. אפשר לסגור את החלון ולחזור לחלון הכחול.</h2>'
        : '<h2 dir="rtl" style="font-family:sans-serif">❌ האישור בוטל. חוזרים לחלון הכחול ומנסים שוב.</h2>',
    );
    server.close();
    c ? resolve(c) : reject(new Error("בוטל"));
  });
  server.listen(PORT, () => {
    console.log("\n🌐 נפתח דפדפן. מאשרים (Authorize).");
    console.log("אם הדפדפן לא נפתח, מעתיקים את הקישור הזה לדפדפן:\n" + url + "\n");
    exec(process.platform === "win32" ? `start "" "${url}"` : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`);
  });
});

await exchangeToken({ grant_type: "authorization_code", code }, clientId, clientSecret);
setEnvValues({ STRAVA_CLIENT_ID: clientId, STRAVA_CLIENT_SECRET: clientSecret });
console.log("✅ סטראבה מחוברת. מפעילים את הבוט מחדש: npm run bot-restart");
process.exit(0);
