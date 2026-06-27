import { prisma } from "@/lib/prisma";
import { DEFAULT_CATEGORIES } from "@/lib/constants";

/** Seeds the default category set for a newly-created user. */
export async function seedDefaultCategories(userId: string) {
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((c) => ({
      userId,
      name: c.name,
      icon: c.icon,
      color: c.color,
      isDefault: true,
    })),
    skipDuplicates: true,
  });
}

export async function getCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: { name: "asc" },
  });
}

export async function getCategoryByName(userId: string, name: string) {
  return prisma.category.findFirst({
    where: { userId, name: { equals: name, mode: "insensitive" } },
  });
}
