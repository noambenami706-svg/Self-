/**
 * הרצת הבוט ברקע ב-Windows: בלי חלון, עולה לבד כשהמחשב נדלק, וקם מחדש אם נפל.
 *
 *   npm run bot-install   מתקין ומפעיל (פעם אחת)
 *   npm run bot-restart   מפעיל מחדש (אחרי עדכון)
 *   npm run bot-stop      עוצר
 *   npm run bot-status    האם רץ
 *   npm run bot-log       40 השורות האחרונות ביומן של הבוט
 *   npm run bot-uninstall מבטל את ההפעלה האוטומטית ועוצר
 */
import { execSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

const cmd = process.argv[2] ?? "status";
const root = process.cwd();
const dataDir = path.join(root, "data");
const logFile = path.join(dataDir, "bot.log");
const runner = path.join(dataDir, "start-bot.cmd");
const launcher = path.join(dataDir, "start-bot.vbs");
const startupDir = path.join(process.env.APPDATA ?? "", "Microsoft", "Windows", "Start Menu", "Programs", "Startup");
const startupFile = path.join(startupDir, "self-bot.vbs");

if (process.platform !== "win32") {
  if (!cmd.endsWith("if-installed") && cmd !== "stop") console.log("הפקודה הזו מיועדת ל-Windows.");
  process.exit(0);
}
mkdirSync(dataDir, { recursive: true });

function ps(script: string): string {
  // מקודד את הסקריפט כדי לא להסתבך עם מרכאות ותווים מיוחדים
  const encoded = Buffer.from(`$ProgressPreference='SilentlyContinue'; ${script}`, "utf16le").toString("base64");
  return execSync(`powershell -NoProfile -NonInteractive -EncodedCommand ${encoded}`, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
}

/** מזהי התהליכים של הבוט (הלולאה, npm, ו-node שמריץ את src/index.ts). */
function botPids(): number[] {
  const out = ps(
    "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'start-bot\\.cmd' -or ($_.CommandLine -match 'index\\.ts' -and $_.CommandLine -match 'tsx') -or $_.CommandLine -match 'npm-cli\\.js.* start' } | ForEach-Object { $_.ProcessId }",
  );
  return out
    .split(/\s+/)
    .map(Number)
    .filter((n) => n > 0 && n !== process.pid);
}

function writeFiles() {
  writeFileSync(
    runner,
    [
      "@echo off",
      "chcp 65001 >nul",
      `cd /d "${root}"`,
      ":loop",
      "echo [%date% %time%] starting bot >> data\\bot.log",
      "call npm start >> data\\bot.log 2>&1",
      "echo [%date% %time%] bot stopped, restarting in 15s >> data\\bot.log",
      "timeout /t 15 /nobreak >nul",
      "goto loop",
      "",
    ].join("\r\n"),
  );
  writeFileSync(launcher, `CreateObject("WScript.Shell").Run "cmd /c """"${runner}""""", 0, False\r\n`);
}

function start() {
  if (botPids().length) {
    console.log("✅ הבוט כבר רץ ברקע.");
    return;
  }
  // יומן גדול מדי – שומרים עותק ומתחילים חדש
  if (existsSync(logFile) && statSync(logFile).size > 5_000_000) renameSync(logFile, path.join(dataDir, "bot.old.log"));
  writeFiles();
  spawn("wscript", [launcher], { detached: true, stdio: "ignore" }).unref();
  console.log("✅ הבוט הופעל ברקע. אפשר לסגור את החלון הזה.");
  console.log("   לבדיקה: npm run bot-log");
}

function stop() {
  const pids = botPids();
  for (const pid of pids) {
    try {
      process.kill(pid);
    } catch {
      /* כבר נסגר */
    }
  }
  console.log(pids.length ? "🛑 הבוט נעצר." : "הבוט לא רץ.");
}

switch (cmd) {
  case "install":
    writeFiles();
    mkdirSync(startupDir, { recursive: true });
    writeFileSync(startupFile, readFileSync(launcher));
    console.log("✅ הבוט יעלה לבד בכל פעם שהמחשב נדלק.");
    start();
    break;
  case "uninstall":
    if (existsSync(startupFile)) unlinkSync(startupFile);
    stop();
    console.log("✅ ההפעלה האוטומטית בוטלה.");
    break;
  case "start":
    start();
    break;
  case "start-if-installed":
    if (existsSync(startupFile)) start();
    break;
  case "stop":
    stop();
    break;
  case "restart":
    stop();
    setTimeout(start, 3000);
    break;
  case "status":
    console.log(botPids().length ? "✅ הבוט רץ ברקע." : "❌ הבוט לא רץ. להפעלה: npm run bot-restart");
    break;
  case "log": {
    if (!existsSync(logFile)) {
      console.log("אין עדיין יומן.");
      break;
    }
    const lines = readFileSync(logFile, "utf8").split(/\r?\n/);
    console.log(lines.slice(-40).join("\n"));
    break;
  }
  default:
    console.log("פקודה לא מוכרת.");
}
