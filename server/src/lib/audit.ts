import { prisma } from "./prisma";

export async function logAudit(userId: string | null, action: string, targetType?: string, targetId?: string, metadata?: unknown) {
  await prisma.auditLog.create({
    data: {
      userId: userId ?? undefined,
      action,
      targetType,
      targetId,
      metadata: metadata ? JSON.stringify(metadata) : undefined,
    },
  });
}
