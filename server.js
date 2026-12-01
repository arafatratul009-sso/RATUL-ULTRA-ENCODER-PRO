
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { Telegraf } from "telegraf";
import "dotenv/config";
import { encodeHTML } from "./encoder.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(cors({
  origin: process.env.WEB_APP_URL || false
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

const limiter = rateLimit({
  windowMs: 60000,
  limit: 20
});
app.use("/api", limiter);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

const bot = process.env.BOT_TOKEN
  ? new Telegraf(process.env.BOT_TOKEN)
  : null;

app.get("/", (req, res) => {
  res.json({
    name: "RATUL ULTRA ENCODER PRO",
    status: "ONLINE"
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "healthy" });
});

app.post("/api/encode", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "HTML file required" });
    }

    const filename = req.file.originalname || "";

    if (!filename.toLowerCase().endsWith(".html")) {
      return res.status(400).json({ error: "Only HTML files allowed" });
    }

    const html = req.file.buffer.toString("utf8");
    const mode = req.body.mode === "heavy" ? "heavy" : "standard";

    const result = encodeHTML(html, mode);

    res.json({
      success: true,
      filename: "RATUL_ENCODED.html",
      output: result.output,
      integrity: result.integrity,
      mode: result.mode
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Encoding failed" });
  }
});

if (bot) {
  bot.start((ctx) => {
    ctx.reply("Welcome to RATUL ULTRA ENCODER PRO 🔐", {
      reply_markup: {
        inline_keyboard: [[{
          text: "OPEN ENCODER",
          web_app: { url: process.env.WEB_APP_URL }
        }]]
      }
    });
  });

  bot.on("document", async (ctx) => {
    try {
      const doc = ctx.message.document;

      if (!doc.file_name?.toLowerCase().endsWith(".html")) {
        return ctx.reply("Please send an HTML file.");
      }

      if (doc.file_size > 5 * 1024 * 1024) {
        return ctx.reply("Maximum file size is 5 MB.");
      }

      await ctx.reply("⚡ Encoding started...");

      const fileUrl = await ctx.telegram.getFileLink(doc.file_id);
      const response = await fetch(fileUrl);

      if (!response.ok) throw new Error("File download failed");

      const html = await response.text();
      const result = encodeHTML(html, "heavy");

      await ctx.replyWithDocument({
        source: Buffer.from(result.output),
        filename: "RATUL_ENCODED.html"
      }, {
        caption: "✅ RATUL ULTRA ENCODER PRO\nMode: HEAVY"
      });
    } catch (error) {
      console.error(error);
      await ctx.reply("Encoding failed. Please try again.");
    }
  });

  bot.launch().catch(console.error);

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
}

app.listen(PORT, () => {
  console.log(`RATUL ULTRA ENCODER PRO running on ${PORT}`);
});
