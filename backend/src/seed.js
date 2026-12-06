const { eq } = require("drizzle-orm");
const db = require("./db/db");
const { users } = require("./db/schema");
const { hashPassword } = require("./middleware/auth");

async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || "admin@iskola.hu").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "admin123";
  try {
    const [exists] = await db.select().from(users).where(eq(users.email, email));
    if (exists) return;
    await db.insert(users).values({ name: "Admin", email, passwordHash: await hashPassword(password), role: "admin" });
    console.log(`👤 Admin létrehozva: ${email} / ${password}`);
  } catch (e) {
    console.warn("⚠️  Admin létrehozása sikertelen (futott már a db:push?):", e.message);
  }
}

module.exports = { ensureAdmin };