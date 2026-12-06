const { Router } = require("express");
const { and, asc, count, eq } = require("drizzle-orm");
const db = require("../db/db");
const { lessons, bookings } = require("../db/schema");
const { requireAuth, httpError } = require("../middleware/auth");

const router = Router();

// Saját menetrend
router.get("/mine", requireAuth, async (req, res) => {
  const rows = await db
    .select({
      bookingId: bookings.id,
      lessonId: lessons.id,
      teacherName: lessons.teacherName,
      subject: lessons.subject,
      room: lessons.room,
      startTime: lessons.startTime,
      endTime: lessons.endTime,
    })
    .from(bookings)
    .innerJoin(lessons, eq(bookings.lessonId, lessons.id))
    .where(eq(bookings.userId, req.user.id))
    .orderBy(asc(lessons.startTime));
  res.json(rows);
});

// Jelentkezés – kapacitásellenőrzéssel (sorzárolással, hogy ne lehessen túljelentkezni)
router.post("/", requireAuth, async (req, res) => {
  const lessonId = Number(req.body.lessonId);
  if (!Number.isInteger(lessonId)) throw httpError(400, "Hiányzó óra azonosító.");

  await db.transaction(async (tx) => {
    const [lesson] = await tx.select().from(lessons).where(eq(lessons.id, lessonId)).for("update");
    if (!lesson) throw httpError(404, "Az óra nem található.");

    const [dup] = await tx
      .select()
      .from(bookings)
      .where(and(eq(bookings.userId, req.user.id), eq(bookings.lessonId, lessonId)));
    if (dup) throw httpError(409, "Erre az órára már jelentkeztél.");

    const [{ n }] = await tx.select({ n: count() }).from(bookings).where(eq(bookings.lessonId, lessonId));
    if (Number(n) >= lesson.capacity) throw httpError(409, "Sajnos betelt ez az óra.");

    await tx.insert(bookings).values({ userId: req.user.id, lessonId });
  });
  res.status(201).json({ ok: true });
});

// Jelentkezés visszamondása
router.delete("/:lessonId", requireAuth, async (req, res) => {
  const lessonId = Number(req.params.lessonId);
  const [r] = await db
    .delete(bookings)
    .where(and(eq(bookings.userId, req.user.id), eq(bookings.lessonId, lessonId)));
  if (!r.affectedRows) throw httpError(404, "Nincs ilyen jelentkezésed.");
  res.json({ ok: true });
});

module.exports = router;
