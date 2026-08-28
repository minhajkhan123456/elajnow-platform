import { prisma } from "./prisma";
import { getIO } from "../sockets/io";

export async function notify(userId: string, type: string, title: string, body?: string) {
  const notification = await prisma.notification.create({
    data: { userId, type, title, body },
  });
  getIO()?.to(`user:${userId}`).emit("notification:new", notification);
  return notification;
}
