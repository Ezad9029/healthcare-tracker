import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export async function allowed(action: "login" | "register", email: string) {
  const now = new Date();
  const key = createHash("sha256")
    .update(action + ":" + email.trim().toLowerCase())
    .digest("hex");
  await prisma.rateLimit.deleteMany({ where: { expiresAt: { lte: now } } });
  const row = await prisma.rateLimit.upsert({
    where: { key },
    create: { key, attempts: 1, expiresAt: new Date(now.getTime() + 900000) },
    update: { attempts: { increment: 1 } },
  });
  return row.attempts <= (action === "login" ? 10 : 5);
}

export async function audited<T extends { id: string }>(
  actorId: string,
  action: string,
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  return prisma.$transaction(async (tx) => {
    const result = await operation(tx);
    await tx.auditEvent.create({
      data: { actorId, action, targetId: result.id },
    });
    return result;
  });
}
