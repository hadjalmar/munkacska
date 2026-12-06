const { Router } = require("express");
const { eq } = require("drizzle-orm");
const db = require("../db/db");
const { users } = require("../db/schema");
const { hashPassword, verifyPassword, signToken, requireAuth } = require("../middleware/auth");

const router = Router();
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

router.post("/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (!name) return res.status(400).json({ error: "A név megadása kötelező." });
  if (!emailRe.test(email)) return res.status(400).json({ error: "Érvénytelen e-mail cím." });
  if (password.length < 6) return res.status(400).json({ error: "A jelszó legalább 6 karakter legyen." });

  const [exists] = await db.select().from(users).where(eq(users.email, email));
  if (exists) return res.status(409).json({ error: "Ezzel az e-mail címmel már van regisztráció." });

  const passwordHash = await hashPassword(password);
  const [r] = await db.insert(users).values({ name, email, passwordHash, role: "visitor" });
  const user = { id: r.insertId, name, email, role: "visitor" };
  res.status(201).json({ token: signToken(user), user });
});

router.post("/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return res.status(401).json({ error: "Hibás e-mail cím vagy jelszó." });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get("/me", requireAuth, async (req, res) => {
  const [user] = await db.select().from(users).where(eq(users.id, req.user.id));
  if (!user) return res.status(401).json({ error: "A felhasználó nem létezik." });
  res.json({ user: publicUser(user) });
});

module.exports = router;
