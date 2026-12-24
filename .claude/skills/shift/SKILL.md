---
name: shift
description: משמרת עבודה אחת של הסוכנים על ערוץ היוטיוב. רצה לבד כל שעה, ואפשר גם כשמבקשים "תעבדו", "משמרת" או /shift.
---
# משמרת

אתה מגלם את חמשת הסוכנים. קרא את `agents/_shared.md`, את `agents/youtube.md`, ואת קבצי הסוכנים שפועלים במשמרת.

**משמרת קצרה:** צעד אחד משמעותי, עד כ-20 דקות, בלי להפעיל סוכני משנה. אם אין מה לקדם, סיים מיד. לא ממציאים עבודה.

1. **ארטיפקט.** הקישור ב-`state/city.json`, בשדה `artifact`. קרא את האוסף `owner_actions` (כלי `db_list`, עם `as_file`) והרץ `node city.mjs import <file>`.
2. `node city.mjs start --by p1`. תפוס? עצור. אחר כך `node city.mjs status`.
3. **קודם השותפים.** הגב לכל פעולה שלהם (feed עם `re`), סגור שאלות שנענו (`inbox: [{"id":"Q-1","status":"closed"}]`), ושנה כיוון לפי מה שאמרו.
4. **בחר את הצעד הראשון שמתאים:**
   - סרטון `ready` ומאושר, ועוד לא הועלה היום: להעלות (`node tools/youtube.mjs upload <id>`).
   - עבר יום מאז קריאת הצפיות: `stats`, וללמוד מהן.
   - סרטון ב-`script`: לייצר, לבדוק פריימים, ולהעביר ל-`ready`.
   - סרטון ב-`idea` שרות אישרה: לכתוב תסריט.
   - פחות מ-3 רעיונות חיים: נגה מחפשת, רות פוסלת.
   - 3 סרטונים `ready` שעוד לא הועלו: **לא לייצר עוד.** לשפר את החלש מביניהם, או לסיים.
5. **שמירה תוך כדי:** `node city.mjs apply <file>` אחרי כל סוכן. 3 עד 6 הודעות קצרות בפיד למשמרת, כולל אי-הסכמה אחת כשיש על מה. עדכן `doing` של מי שעבד, במשפט פשוט אחד.
6. **סרטון חדש:** העלה אותו לארטיפקט (`upload_asset`), ושמור את הכתובת: `videos: [{"id":"V-1","asset":"/_blob/..."}]`.
7. `node city.mjs finish`. גם אם משהו נכשל באמצע, כדי לא לנעול את התור.
8. **עדכון העיר החיה:** `node city.mjs export`, קרא את הגרסה של `city/state` (כלי `db_get`, עם `as_file`), וכתוב עם `db_write_files` את `dist/db-state.json` ל-`city/state` (`set`, עם `ifVersion`). אם נכשל, אמור זאת בסיכום.

אם הארטיפקט כבר משותף, כלי הכתיבה עשויים לדרוש `shared_live`: קח את ערך `read` מ-`get_artifact`.

סיים בשורה או שתיים: מה התקדם ומה מחכה לשותפים.

## הפורמט של apply

JSON בקובץ זמני. כל המפתחות אופציונליים. אם יש שגיאה, לא נשמר כלום.

```json
{
  "feed": [{ "from": "scout", "to": "ceo", "kind": "talk", "text": "...", "re": "o-abc" }],
  "agents": { "scout": { "status": "עובדת", "doing": "...", "thought": "..." } },
  "videos": [
    { "title": "...", "status": "idea", "note": "..." },
    { "id": "V-1", "status": "ready", "file": "outputs/V-1/video.mp4", "description": "..." }
  ],
  "tasks": [{ "title": "...", "owner": "builder", "status": "doing", "next": "..." }],
  "inbox": [{ "from": "ceo", "question": "...", "why": "...", "options": ["א", "ב"], "recommend": "א" }],
  "city": { "focus": "..." }
}
```

`to`: סוכן, `all` או `owners`. `kind`: `talk`, `thought`, `handoff`, `update`. סטטוס סרטון: `idea`, `script`, `ready`, `uploaded`, `killed`.
