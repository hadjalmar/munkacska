const { Router } = require("express");
const { and, asc, count, eq, gt, lt } = require("drizzle-orm");
const db = require("../db/db");
const { lessons, bookings } = require("../db/schema");
const { requireAuth, requireAdmin, httpError } = require("../middleware/auth");

const router = Router();

// Összes meghirdetett óra: foglaltság + hogy a bejelentkezett user jelentkezett-e
router.get("/", requireAuth, async (req, res) => {
  const rows = await db.select().from(lessons).orderBy(asc(lessons.startTime), asc(lessons.room));
  const counts = await db
    .select({ lessonId: bookings.lessonId, n: count() })
    .from(bookings)
    .groupBy(bookings.lessonId);
  const mine = await db
    .select({ lessonId: bookings.lessonId })
    .from(bookings)
    .where(eq(bookings.userId, req.user.id));

  const countMap = new Map(counts.map((c) => [c.lessonId, Number(c.n)]));
  const mineSet = new Set(mine.map((m) => m.lessonId));

  res.json(
    rows.map((l) => {
      const booked = countMap.get(l.id) || 0;
      return { ...l, booked, free: Math.max(l.capacity - booked, 0), joined: mineSet.has(l.id) };
    })
  );
});

// Óra létrehozása (admin) + teremütközés-validáció
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  const teacherName = String(req.body.teacherName || "").trim();
  const subject = String(req.body.subject || "").trim();
  const room = String(req.body.room || "").trim();
  const capacity = Number(req.body.capacity);
  const start = new Date(req.body.startTime);
  const end = new Date(req.body.endTime);

  if (!teacherName || !subject || !room) {
    return res.status(400).json({ error: "A tanár, a tantárgy és a terem megadása kötelező." });
  }
  if (!Number.isInteger(capacity) || capacity < 1) {
    return res.status(400).json({ error: "A maximális létszám pozitív egész szám legyen." });
  }
  if (isNaN(start) || isNaN(end)) return res.status(400).json({ error: "Érvénytelen időpont." });
  if (end <= start) return res.status(400).json({ error: "A befejezésnek a kezdés után kell lennie." });

  const result = await db.transaction(async (tx) => {
    // két időszak átfedi egymást, ha: start < másik.end ÉS end > másik.start
    const [clash] = await tx
      .select()
      .from(lessons)
      .where(and(eq(lessons.room, room), lt(lessons.startTime, end), gt(lessons.endTime, start)))
      .limit(1)
      .for("update");
    if (clash) return { clash };
    const [r] = await tx
      .insert(lessons)
      .values({ teacherName, subject, room, startTime: start, endTime: end, capacity });
    return { id: r.insertId };
  });

  if (result.clash) {
    const c = result.clash;
    const f = (d) =>
      new Date(d).toLocaleTimeString("hu-HU", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Budapest" });
    return res.status(409).json({
      error: `Teremütközés: a(z) ${room} terem már foglalt ebben az idősávban (${c.subject}, ${f(c.startTime)}–${f(c.endTime)}).`,
    });
  }
  res.status(201).json({ id: result.id });
});

// Óra törlése (a jelentkezések ON DELETE CASCADE-del törlődnek)
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const [r] = await db.delete(lessons).where(eq(lessons.id, id));
  if (!r.affectedRows) throw httpError(404, "Az óra nem található.");
  res.json({ ok: true });
});

module.exports = router;
