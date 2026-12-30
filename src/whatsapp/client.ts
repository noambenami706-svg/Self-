import path from "node:path";
import makeWASocket, {
  DisconnectReason,
  type WAMessage,
  type WASocket,
  fetchLatestBaileysVersion,
  fetchLatestWaWebVersion,
  jidNormalizedUser,
  normalizeMessageContent,
  useMultiFileAuthState,
} from "baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";
import { DATA_DIR } from "../db/index.js";

// ספריית ההצפנה של ווטסאפ מדפיסה מפתחות למסך ("Closing session: ..."). משתיקים את זה.
const originalInfo = console.info;
console.info = (...args: unknown[]) => {
  if (typeof args[0] === "string" && /^(Closing|Opening|Removing old closed|Migrating) session/.test(args[0])) return;
  originalInfo(...args);
};

const SESSION_DIR = path.join(DATA_DIR, "wa-session");

export interface WhatsAppHandlers {
  /** נקרא על כל הודעה חדשה (כולל הודעות שאני שולח). */
  onMessage: (msg: WAMessage, wa: WhatsApp) => void | Promise<void>;
  /** נקרא כשהחיבור מוכן. */
  onReady?: (wa: WhatsApp) => void | Promise<void>;
}

export interface WhatsApp {
  sock: WASocket;
  /** כל המזהים של הצ'אט "הודעה לעצמי" (מספר טלפון + LID). */
  selfJids: Set<string>;
  /** שולח הודעה לצ'אט מסוים (רק הצ'אט עם עצמי או קבוצת הבוט). */
  sendTo: (jid: string, text: string) => Promise<void>;
  /** שולח הודעה יזומה: לקבוצת הבוט אם קיימת, אחרת ל"הודעה לעצמי". */
  sendToMe: (text: string) => Promise<void>;
  /** מזהה קבוצת הבוט ("יודע הכל"), אם נמצאה. */
  botGroupId?: string;
  /** מזהי הודעות שהבוט עצמו שלח – כדי לא לענות לעצמו. */
  sentByBot: Set<string>;
}

let reconnectAttempts = 0;

/** כמה ניסיונות התחברות נכשלו ברצף (0 = מחובר). */
export function getReconnectAttempts(): number {
  return reconnectAttempts;
}

/** מתחבר לווטסאפ. בפעם הראשונה מציג QR לסריקה; אחר כך נכנס לבד. */
export async function startWhatsApp(handlers: WhatsAppHandlers): Promise<void> {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
  // הגרסה שהספרייה מכירה מתיישנת, ואז ווטסאפ דוחה את החיבור (קוד 405).
  // לוקחים את הגרסה העדכנית ישירות מ-WhatsApp Web, ואם זה נכשל – את של הספרייה.
  const version = await fetchLatestWaWebVersion({})
    .then((v) => v.version)
    .catch(async () => (await fetchLatestBaileysVersion()).version);

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: "silent" }),
    markOnlineOnConnect: false, // לא להופיע "מחובר" בגלל הבוט
    syncFullHistory: false,
  });

  sock.ev.on("creds.update", saveCreds);

  const sentByBot = new Set<string>();
  const wa: WhatsApp = {
    sock,
    selfJids: new Set(),
    sentByBot,
    async sendTo(jid, text) {
      const sent = await sock.sendMessage(jid, { text });
      if (sent?.key.id) sentByBot.add(sent.key.id);
    },
    async sendToMe(text) {
      const to = wa.botGroupId ?? (sock.user?.id ? jidNormalizedUser(sock.user.id) : undefined);
      if (!to) throw new Error("ווטסאפ עוד לא מחובר");
      await wa.sendTo(to, text);
    },
  };

  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log("\n📱 סרוק את הקוד: ווטסאפ ← ⋮ ← מכשירים מקושרים ← קישור מכשיר\n");
      qrcode.generate(qr, { small: true });
    }
    if (connection === "open") {
      wa.selfJids.clear();
      if (sock.user?.id) wa.selfJids.add(jidNormalizedUser(sock.user.id));
      if (sock.user?.lid) wa.selfJids.add(jidNormalizedUser(sock.user.lid));
      reconnectAttempts = 0;
      console.log("✅ ווטסאפ מחובר");
      await handlers.onReady?.(wa);
    }
    if (connection === "close") {
      const err = lastDisconnect?.error as { message?: string; output?: { statusCode?: number } } | undefined;
      const code = err?.output?.statusCode;
      const stamp = new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" });
      console.log(`[${stamp}] החיבור לווטסאפ נסגר – קוד ${code ?? "?"} (${err?.message ?? ""})`);

      if (code === DisconnectReason.loggedOut || code === DisconnectReason.forbidden) {
        console.log("❌ התנתקת מווטסאפ. מחק את התיקייה data\\wa-session והרץ npm run list-groups כדי לסרוק QR חדש.");
        process.exit(1);
      }

      let delay: number;
      if (code === DisconnectReason.connectionReplaced) {
        // חיבור אחר עם אותו חשבון החליף את זה – בדרך כלל הבוט רץ פעמיים
        console.log("⚠️ חיבור אחר של הבוט החליף את זה. כנראה הבוט רץ פעמיים (למשל גם npm start וגם ברקע). מחכה 5 דקות.");
        delay = 5 * 60_000;
      } else if (code === DisconnectReason.restartRequired) {
        delay = 1_000; // רגיל אחרי סריקת QR / עדכון
      } else {
        // המתנה הולכת וגדלה: 3ש', 6ש', 12ש'... עד 5 דקות
        delay = Math.min(3_000 * 2 ** reconnectAttempts, 5 * 60_000);
        reconnectAttempts++;
      }
      console.log(`🔄 מתחבר מחדש בעוד ${Math.round(delay / 1000)} שניות...`);
      setTimeout(() => void startWhatsApp(handlers), delay);
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    for (const msg of messages) {
      try {
        await handlers.onMessage(msg, wa);
      } catch (err) {
        console.error("שגיאה בטיפול בהודעה:", err);
      }
    }
  });
}

/** שולף את הטקסט מהודעה (טקסט רגיל, טקסט מורחב, או כיתוב של תמונה/קובץ). */
export function messageText(msg: WAMessage): string {
  const m = normalizeMessageContent(msg.message);
  return (
    m?.conversation ??
    m?.extendedTextMessage?.text ??
    m?.imageMessage?.caption ??
    m?.documentMessage?.caption ??
    m?.documentWithCaptionMessage?.message?.documentMessage?.caption ??
    ""
  ).trim();
}
