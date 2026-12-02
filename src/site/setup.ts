import { config } from "../config.js";
import { setEnvValues } from "../util/envFile.js";
import { currentLogin, enablePages, encrypt, ensureDefaultFolders, newKey, putFile, snapshot, viewerHtml } from "./publish.js";

/**
 * מקים את אתר הרעיונות: מעלה את העמוד והנתונים לריפו, מפעיל GitHub Pages ושומר הגדרות.
 * מחזיר את הקישור (עם המפתח).
 */
export let pagesManual = false;

export async function setupSite(token: string, repoName = "ideas"): Promise<string> {
  pagesManual = false;
  const login = await currentLogin(token);
  const repo = `${login}/${repoName}`;
  const key = config.IDEAS_KEY ?? newKey();
  await ensureDefaultFolders();
  await putFile(token, repo, "index.html", viewerHtml(), "viewer");
  await putFile(token, repo, "data.json", JSON.stringify(encrypt(await snapshot(), key)), "data");
  // שומרים את ההגדרות לפני הפעלת Pages, כדי שגם אם השלב הזה ייכשל – הבוט ימשיך לעדכן את האתר
  setEnvValues({ SITE_REPO: repo, SITE_TOKEN: token, IDEAS_KEY: key });
  try {
    await enablePages(token, repo);
  } catch {
    // מפתח מסוג fine-grained לא תמיד רשאי להפעיל Pages – מפעילים ידנית בהגדרות הריפו
    pagesManual = true;
  }
  // מעדכן גם את ההגדרות בזיכרון, כדי שלא יצטרכו להפעיל מחדש
  Object.assign(config, { SITE_REPO: repo, SITE_TOKEN: token, IDEAS_KEY: key });
  return `https://${login}.github.io/${repoName}/#k=${key}`;
}
