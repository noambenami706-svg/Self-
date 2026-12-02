/**
 * מקים את אתר הרעיונות מהמחשב (אפשר גם מהבוט: "הגדרת אתר <טוקן>").
 * הרצה: npm run site-setup
 */
import { migrateDb } from "../src/db/index.js";
import { setupSite } from "../src/site/setup.js";
import { ask, askHidden, clearScreen } from "./prompt.js";

const name = (await ask('\nשם הריפו של האתר (Enter = "ideas"):\n> ')) || "ideas";
const token = await askHidden("\nהדבק את הטוקן של GitHub (יוסתר בכוכביות) ולחץ Enter:\n> ");
clearScreen();
try {
  await migrateDb();
  const url = await setupSite(token, name);
  console.log("\n✅ האתר מוכן! (בפעם הראשונה לוקח לגיטהאב עד 2 דקות)\n" + url + "\n\nמפעילים את הבוט מחדש: npm run bot-restart");
  process.exit(0);
} catch (err) {
  console.log(`❌ ${err instanceof Error ? err.message : err}`);
  process.exit(1);
}
