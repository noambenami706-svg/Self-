/**
 * מחבר את סטראבה (פעם אחת).
 * הרצה: npm run strava-auth  → מדביקים Client ID ו-Client Secret → מאשרים בדפדפן.
 */
import { exec } from "node:child_process";
import { createServer } from "node:http";
import { exchangeToken } from "../src/connectors/strava/strava.js";
import { setEnvValues } from "./env-file.js";
import { ask, askHidden, clearScreen } from "./prompt.js";

const clientId = await ask("\nהדבק את ה-Client ID (מספר) ולחץ Enter:\n> ");
const clientSecret = await askHidden("\nהדבק את ה-Client Secret (יוסתר בכוכביות) ולחץ Enter:\n> ");
clearScreen();
if (!/^\d+$/.test(clientId) || clientSecret.length < 20) {
  console.log("❌ משהו לא נראה נכון. Client ID הוא מספר, ו-Client Secret הוא רצף ארוך של אותיות ומספרים. נסה שוב.");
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
console.log("✅ סטראבה מחוברת. מפעילים את הבוט מחדש: npm start");
process.exit(0);
