import { Server, Socket } from "socket.io";
import { verifyToken } from "../lib/jwt";
import { prisma } from "../lib/prisma";
import { setIO } from "./io";

export function initSockets(io: Server) {
  setIO(io);

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) return next(new Error("Authentication required"));
    try {
      socket.data.user = verifyToken(token);
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", async (socket: Socket) => {
    const user = socket.data.user as { sub: string; role: string };
    socket.join(`user:${user.sub}`);

    if (user.role === "AGENT" || user.role === "ADMIN") {
      socket.join("agents");
    }
    if (user.role === "DOCTOR") {
      const doctor = await prisma.doctorProfile.findUnique({ where: { userId: user.sub } });
      if (doctor) socket.join(`doctor:${doctor.id}`);
    }

    socket.on("consultation:join", (consultationId: string) => {
      socket.join(`consultation:${consultationId}`);
    });

    socket.on("consultation:typing", (payload: { consultationId: string; isTyping: boolean }) => {
      socket.to(`consultation:${payload.consultationId}`).emit("consultation:typing", {
        userId: user.sub,
        isTyping: payload.isTyping,
      });
    });
  });
}
