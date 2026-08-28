import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import http from "http";
import { Server } from "socket.io";

import authRoutes from "./routes/auth";
import consultationRoutes from "./routes/consultations";
import doctorRoutes from "./routes/doctors";
import agentRoutes from "./routes/agent";
import adminRoutes from "./routes/admin";
import notificationRoutes from "./routes/notifications";
import patientRoutes from "./routes/patients";
import publicRoutes from "./routes/public";
import { initSockets } from "./sockets";

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

app.use(helmet());
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "5mb" }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/consultations", consultationRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/agent", agentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/public", publicRoutes);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: CLIENT_URL, credentials: true } });
initSockets(io);

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Elajnow API server listening on port ${PORT}`);
});
