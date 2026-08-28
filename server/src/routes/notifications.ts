import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

const router = Router();

router.get("/mine", requireAuth, async (req: AuthedRequest, res) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user!.sub },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return res.json(notifications);
});

router.patch("/:id/read", requireAuth, async (req: AuthedRequest, res) => {
  const notification = await prisma.notification.findUnique({ where: { id: req.params.id } });
  if (!notification || notification.userId !== req.user!.sub) {
    return res.status(404).json({ error: "Notification not found" });
  }
  const updated = await prisma.notification.update({ where: { id: notification.id }, data: { read: true } });
  return res.json(updated);
});

export default router;
