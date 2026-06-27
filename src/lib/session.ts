import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

/** Returns the authenticated user id or redirects to /login. */
export async function requireUserId(): Promise<string> {
  const user = await getCurrentUser();
  if (!user?.id) redirect("/login");
  return user.id;
}

/** Loads the full user record (currency, timezone, etc.) */
export async function requireUser() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser?.id) redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: sessionUser.id } });
  if (!user) redirect("/login");
  return user;
}
