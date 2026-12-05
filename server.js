const express = require("express");
const session = require("express-session");
const FileStore = require("session-file-store")(session);
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const UPLOAD_DIR = path.join(PUBLIC, "uploads");
const DB_FILE = path.join(DATA_DIR, "media.json");
for (const dir of [DATA_DIR, UPLOAD_DIR]) fs.mkdirSync(dir, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "[]");

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || "";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const isProduction = process.env.NODE_ENV === "production";

if (isProduction && (!SESSION_SECRET || SESSION_SECRET.length < 32)) {
  console.error("SESSION_SECRET must be set to a random value of at least 32 characters in production.");
  process.exit(1);
}
if (!ADMIN_PASSWORD || ADMIN_PASSWORD === "ChangeThis-Immediately-123!") {
  console.warn("SECURITY WARNING: Set a unique ADMIN_PASSWORD in .env before exposing this site to the internet.");
}

let adminPasswordHash = null;
(async () => { if (ADMIN_PASSWORD) adminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, 12); })();

function readMedia() {
  try { const value = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
function writeMedia(items) {
  const temp = DB_FILE + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(items, null, 2));
  fs.renameSync(temp, DB_FILE);
}
const allowedGalleries = new Set([
  "home-hero","home-philosophy","summer-feature",
  "international-english","international-math","international-islamic",
  "national-arabic","national-math","national-islamic","summer-camp"
]);

app.disable("x-powered-by");
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'","'unsafe-inline'","https://fonts.googleapis.com"],
      fontSrc: ["'self'","https://fonts.gstatic.com","data:"],
      imgSrc: ["'self'","data:","blob:"],
      mediaSrc: ["'self'","blob:"],
      frameSrc: ["https://www.google.com","https://maps.google.com"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: isProduction ? [] : null
    }
  },
  crossOriginEmbedderPolicy: false
}));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
app.use(session({
  name: "asi.sid",
  secret: SESSION_SECRET || "development-only-change-this-session-secret",
  store: new FileStore({ path: path.join(DATA_DIR, "sessions"), ttl: 8 * 60 * 60, retries: 0 }),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "strict", secure: isProduction, maxAge: 1000 * 60 * 60 * 8 }
}));
app.use(express.static(PUBLIC, { index: "index.html", maxAge: isProduction ? "1h" : 0 }));
app.use("/uploads", express.static(UPLOAD_DIR, { index: false, dotfiles: "deny" }));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many sign-in attempts. Please try again in 15 minutes." } });
function requireAdmin(req, res, next) {
  if (req.session && req.session.admin === true) return next();
  return res.status(401).json({ error: "Please sign in to continue." });
}
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`);
  }
});
const allowedMime = new Set(["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/webm","video/quicktime"]);
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024, files: 12 },
  fileFilter: (_req, file, cb) => allowedMime.has(file.mimetype) ? cb(null, true) : cb(new Error("Unsupported file type. Upload JPG, PNG, WEBP, GIF, MP4, WEBM, or MOV files."))
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.get("/api/media", (_req, res) => res.json(readMedia().map(({ id, gallery, type, url, caption, filename, createdAt }) => ({ id, gallery, type, url, caption, filename, createdAt }))));
app.get("/api/admin/me", requireAdmin, (_req, res) => res.json({ authenticated: true, username: ADMIN_USERNAME }));
app.post("/api/admin/login", loginLimiter, async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!adminPasswordHash || username !== ADMIN_USERNAME || typeof password !== "string" || !(await bcrypt.compare(password, adminPasswordHash))) {
      return res.status(401).json({ error: "Incorrect username or password." });
    }
    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.admin = true;
      req.session.save(err2 => err2 ? next(err2) : res.json({ authenticated: true }));
    });
  } catch (err) { next(err); }
});
app.post("/api/admin/logout", requireAdmin, (req, res, next) => req.session.destroy(err => err ? next(err) : res.clearCookie("asi.sid", { httpOnly: true, sameSite: "strict", secure: isProduction }).json({ ok: true })));
app.post("/api/admin/upload", requireAdmin, (req, res, next) => {
  upload.array("media", 12)(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });
    try {
      const gallery = String(req.body.gallery || "");
      if (!allowedGalleries.has(gallery)) {
        (req.files || []).forEach(f => fs.existsSync(f.path) && fs.unlinkSync(f.path));
        return res.status(400).json({ error: "Please select a valid website section." });
      }
      if (!req.files || !req.files.length) return res.status(400).json({ error: "Choose at least one file." });
      const caption = String(req.body.caption || "").slice(0, 140);
      const items = readMedia();
      const created = req.files.map(file => ({
        id: crypto.randomUUID(), gallery,
        type: file.mimetype.startsWith("video/") ? "video" : "image",
        filename: file.filename, originalName: path.basename(file.originalname).slice(0, 180),
        url: `/uploads/${file.filename}`, caption, createdAt: new Date().toISOString()
      }));
      writeMedia([...items, ...created]);
      res.status(201).json({ uploaded: created.length, items: created });
    } catch (e) { next(e); }
  });
});
app.delete("/api/admin/media/:id", requireAdmin, (req, res, next) => {
  try {
    const items = readMedia();
    const item = items.find(x => x.id === req.params.id);
    if (!item) return res.status(404).json({ error: "Media item not found." });
    const filename = path.basename(item.filename || "");
    const fullPath = path.join(UPLOAD_DIR, filename);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    writeMedia(items.filter(x => x.id !== req.params.id));
    res.json({ ok: true });
  } catch (e) { next(e); }
});
app.get("/admin", (_req, res) => res.sendFile(path.join(PUBLIC, "admin.html")));
app.use((err, _req, res, _next) => {
  console.error(err);
  if (res.headersSent) return;
  res.status(500).json({ error: "The server could not complete that request." });
});

app.listen(PORT, () => {
  console.log(`ASI website running at http://localhost:${PORT}`);
  console.log(`Admin dashboard: http://localhost:${PORT}/admin`);
});
