"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { seedDefaultCategories } from "@/services/category-service";
import { seedStarterAccount } from "@/services/account-service";
import {
  generatePasswordResetToken,
  generateVerificationToken,
  consumePasswordResetToken,
  consumeVerificationToken,
} from "@/lib/tokens";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/lib/mail";
import {
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/validators/auth";
import type { ActionResult } from "@/types";

export async function registerAction(values: unknown): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, errors: parsed.error.flatten().fieldErrors };
  }
  const { name, email, password } = parsed.data;

  const limit = rateLimit(`register:${email}`, { limit: 5, windowMs: 60_000 });
  if (!limit.success) {
    return { success: false, message: "Too many attempts. Please try again shortly." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { success: false, message: "An account with this email already exists." };
  }

  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, password: hashed },
  });
  await seedDefaultCategories(user.id);
  await seedStarterAccount(user.id, user.currency);

  const token = await generateVerificationToken(email);
  await sendVerificationEmail(email, token);

  return { success: true, message: "Account created! Check your email to verify." };
}

export async function resendVerificationAction(email: string): Promise<ActionResult> {
  const limit = rateLimit(`resend-verify:${email}`, { limit: 3, windowMs: 60_000 });
  if (!limit.success) {
    return { success: false, message: "Too many attempts. Please try again shortly." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  // Always respond with success to avoid account enumeration.
  if (user && !user.emailVerified) {
    const token = await generateVerificationToken(email);
    await sendVerificationEmail(email, token);
  }
  return { success: true, message: "If your account needs verification, a new link has been sent." };
}

export async function verifyEmailAction(token: string): Promise<ActionResult> {
  const record = await consumeVerificationToken(token);
  if (!record) return { success: false, message: "This verification link is invalid or expired." };
  await prisma.user.update({
    where: { email: record.identifier },
    data: { emailVerified: new Date() },
  });
  return { success: true, message: "Email verified! You can now sign in." };
}

export async function forgotPasswordAction(values: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };
  const { email } = parsed.data;

  const limit = rateLimit(`forgot:${email}`, { limit: 3, windowMs: 60_000 });
  if (!limit.success) {
    return { success: false, message: "Too many attempts. Please try again shortly." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  // Always respond with success to avoid account enumeration.
  if (user?.password) {
    const token = await generatePasswordResetToken(email);
    await sendPasswordResetEmail(email, token);
  }
  return { success: true, message: "If an account exists, a reset link has been sent." };
}

export async function resetPasswordAction(values: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  const record = await consumePasswordResetToken(parsed.data.token);
  if (!record) return { success: false, message: "This reset link is invalid or expired." };

  const hashed = await bcrypt.hash(parsed.data.password, 12);
  await prisma.user.update({ where: { email: record.email }, data: { password: hashed } });
  return { success: true, message: "Password updated. You can now sign in." };
}
