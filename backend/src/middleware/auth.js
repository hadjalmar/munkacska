// Külső csomag nélküli hitelesítés: scrypt jelszóhash + HS256 JWT (Node beépített crypto)
const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);
const secret = () => process.env.JWT_SECRET || "dev-secret-change-me";
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, 64);
  return `${salt}:${key.toString("hex")}`;
}

async function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const key = await scrypt(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

function signToken(user) {
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({
    id: user.id,
    role: user.role,
    name: user.name,
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
  });
  const sig = crypto.createHmac("sha256", secret()).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}

function verifyToken(token) {
  const [head, body, sig] = String(token).split(".");
  if (!head || !body || !sig) throw new Error("bad token");
  const expected = crypto.createHmac("sha256", secret()).update(`${head}.${body}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new Error("bad signature");
  const payload = JSON.parse(Buffer.from(body, "base64url").toString());
  if (payload.exp < Date.now() / 1000) throw new Error("expired");
  return payload;
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Jelentkezz be a folytatáshoz." });
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ error: "A munkamenet lejárt, jelentkezz be újra." });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Ehhez adminisztrátori jogosultság kell." });
  }
  next();
}

function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

module.exports = { hashPassword, verifyPassword, signToken, requireAuth, requireAdmin, httpError };