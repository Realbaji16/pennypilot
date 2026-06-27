"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { profileSchema } from "@/validators/finance";
import type { ActionResult } from "@/types";

export async function updateProfile(values: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { success: false, errors: parsed.error.flatten().fieldErrors };

  await prisma.user.update({
    where: { id: userId },
    data: {
      name: parsed.data.name,
      currency: parsed.data.currency,
      timezone: parsed.data.timezone,
    },
  });
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { success: true, message: "Profile updated." };
}
