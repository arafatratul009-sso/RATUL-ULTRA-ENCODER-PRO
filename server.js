
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { Telegraf } from "telegraf";
import "dotenv/config";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors({
  origin: process.env.WEB_APP_URL
    ? [process.env.WEB_APP_URL]
    : false
}));
app.use(express.json({ limit: "1mb" }));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30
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
    status: "ONLINE",
    version: "1.0.0"
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "healthy" });
});

app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: "HTML file required"
    });
  }

  const name = req.file.originalname || "";

  if (!name.toLowerCase().endsWith(".html")) {
    return res.status(400).json({
      error: "Only HTML files are allowed"
    });
  }

  res.json({
    success: true,
    filename: name,
    size: req.file.size,
    message: "File received successfully"
  });
});

if (bot) {
  bot.start((ctx) => {
    ctx.reply(
      "Welcome to RATUL ULTRA ENCODER PRO 🔐",
      {
        reply_markup: {
          inline_keyboard: [[
            {
              text: "OPEN ENCODER",
              web_app: {
                url: process.env.WEB_APP_URL
              }
            }
          ]]
        }
      }
    );
  });

  bot.on("document", async (ctx) => {
    const file = ctx.message.document;

    if (!file.file_name?.toLowerCase().endsWith(".html")) {
      return ctx.reply("Please send an HTML file.");
    }

    return ctx.reply(
      "HTML file received. Encoding engine setup is pending."
    );
  });

  bot.launch().catch(console.error);
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
