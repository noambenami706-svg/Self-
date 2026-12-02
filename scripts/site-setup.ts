/**
 * מקים את אתר הרעיונות (פעם אחת).
 * לפני: יוצרים ב-GitHub ריפו ציבורי ריק בשם ideas, וטוקן עם הרשאות Contents + Pages לריפו הזה בלבד.
 * הרצה: npm run site-setup
 */
import { config } from "../src/config.js";
import { migrateDb } from "../src/db/index.js";
import { currentLogin, enablePages, encrypt, ensureDefaultFolders, newKey, putFile, snapshot, viewerHtml } from "../src/site/publish.js";
import { setEnvValues } from "./env-file.js";
import { ask, askHidden, clearScreen } from "./prompt.js";

const name = (await ask('\nשם הריפו של האתר (Enter = "ideas"):\n> ')) || "ideas";
const token = await askHidden("\nהדבק את הטוקן של GitHub (יוסתר בכוכביות) ולחץ Enter:\n> ");
clearScreen();

try {
  const login = await currentLogin(token);
  const repo = `${login}/${name}`;
  const key = config.IDEAS_KEY ?? newKey();
  console.log(`⏳ מקים את האתר ב-${repo}...`);

  await migrateDb();
  await ensureDefaultFolders();
  await putFile(token, repo, "index.html", viewerHtml(), "viewer");
  await putFile(token, repo, "data.json", JSON.stringify(encrypt(await snapshot(), key)), "data");
  await enablePages(token, repo);

  setEnvValues({ SITE_REPO: repo, SITE_TOKEN: token, IDEAS_KEY: key });
  const url = `https://${login}.github.io/${name}/#k=${key}`;
  console.log("\n✅ האתר מוכן! (בפעם הראשונה לוקח לגיטהאב עד 2 דקות להעלות אותו)");
  console.log("הקישור (גם הבוט ישלח לך אותו כשתשאל):");
  console.log(url);
  console.log("\nמפעילים את הבוט מחדש: npm run bot-restart");
} catch (err) {
  console.log(`❌ ${err instanceof Error ? err.message : err}`);
  console.log("בדוק שיצרת ריפו ציבורי בשם הזה, ושלטוקן יש Contents + Pages (Read and write).");
  process.exit(1);
}
process.exit(0);
