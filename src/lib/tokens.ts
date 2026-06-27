import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

const ONE_HOUR = 1000 * 60 * 60;

export async function generateVerificationToken(email: string) {
  const token = crypto.randomUUID();
  const expires = new Date(Date.now() + ONE_HOUR * 24);

  // Invalidate previous tokens for this identifier.
  await prisma.verificationToken.deleteMany({ where: { identifier: email } });
  await prisma.verificationToken.create({
    data: { identifier: email, token, expires },
  });
  return token;
}

export async function generatePasswordResetToken(email: string) {
  const token = crypto.randomUUID();
  const expires = new Date(Date.now() + ONE_HOUR);

  await prisma.passwordResetToken.deleteMany({ where: { email } });
  await prisma.passwordResetToken.create({ data: { email, token, expires } });
  return token;
}

export async function consumeVerificationToken(token: string) {
  const record = await prisma.verificationToken.findUnique({ where: { token } });
  if (!record || record.expires < new Date()) return null;
  await prisma.verificationToken.deleteMany({ where: { identifier: record.identifier } });
  return record;
}

export async function consumePasswordResetToken(token: string) {
  const record = await prisma.passwordResetToken.findUnique({ where: { token } });
  if (!record || record.expires < new Date()) return null;
  await prisma.passwordResetToken.delete({ where: { id: record.id } });
  return record;
}
