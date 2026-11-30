/**
 * שומר את קוד התחנה שלך ובודק שהיא עובדת.
 * הרצה: npm run set-bus
 */
import { arrivals } from "../src/connectors/bus/bus.js";
import { setEnvValues } from "./env-file.js";
import { ask } from "./prompt.js";

const code = (await ask("\nהקלד את קוד התחנה (5 ספרות, מהשלט בתחנה או ממוביט) ולחץ Enter:\n> ")).replace(/\D/g, "");
if (!/^\d{4,6}$/.test(code)) {
  console.log("❌ קוד תחנה הוא 4–6 ספרות. נסה שוב: npm run set-bus");
  process.exit(1);
}
try {
  const list = await arrivals(code);
  console.log(`\n✅ התחנה נמצאה. אוטובוסים בשעה הקרובה: ${list.length}`);
  const lines = [...new Map(list.map((a) => [`${a.line}|${a.city}`, a])).values()];
  for (const a of lines.slice(0, 12)) console.log(`   קו ${a.line} → ${a.destination} (${a.city})`);
} catch (err) {
  console.log(`❌ ${err instanceof Error ? err.message : err}. בדוק את הקוד ונסה שוב.`);
  process.exit(1);
}
setEnvValues({ BUS_STOP_CODE: code });
console.log("\n✅ נשמר. מפעילים את הבוט מחדש: npm run bot-restart");
