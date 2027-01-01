async function startBot() {
  const {
    default: makeWASocket,
    DisconnectReason,
    useMultiFileAuthState
  } = await import("@whiskeysockets/baileys");

  const { default: qrcode } = await import("qrcode-terminal");
  const { default: pino } = await import("pino");

  async function connect() {
    const { state, saveCreds } =
      await useMultiFileAuthState("auth_info_baileys");

    const sock = makeWASocket({
      auth: state,
      logger: pino({ level: "silent" })
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        qrcode.generate(qr, { small: true });
      }

      if (connection === "open") {
        console.log("Missen Black Taino konekte!");
      }

      if (connection === "close") {
        const reconnect =
          lastDisconnect?.error?.output?.statusCode !==
          DisconnectReason.loggedOut;

        if (reconnect) {
          setTimeout(connect, 3000);
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;

      for (const msg of messages) {
        if (msg.key.fromMe) continue;

        const jid = msg.key.remoteJid;

        const text =
          msg.message?.conversation ||
          msg.message?.extendedTextMessage?.text ||
          "";

        if (!text || !jid) continue;

        if (text.toLowerCase().trim() === "menu") {
          await sock.sendMessage(jid, {
            text:
              "🐬 MISSEN BLACK TAÍNO\n\n" +
              "1. Download\n" +
              "2. Admin\n" +
              "3. Help\n\n" +
              "Ekri yon kòmand pou kontinye."
          });
        } else {
          await sock.sendMessage(jid, {
            text: "Bonjou! 🐬 Mwen se Missen Black Taíno.\nEkri MENU pou wè kòmand mwen yo."
          });
        }
      }
    });
  }

  await connect();
}

startBot().catch(console.error);
