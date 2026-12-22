import { prisma } from "@/lib/prisma";

export const DEFAULT_TOTAL_PAGES = 682;

// Read-only lookup for page renders. A missing row just means nothing has been
// recorded yet, so we fall back to defaults instead of writing (an upsert on
// every page view turned each navigation into a database write).
export async function getReadingProgress() {
  const row = await prisma.readingProgress.findUnique({ where: { id: "singleton" } });
  return row ?? { id: "singleton", pagesRead: 0, totalPages: DEFAULT_TOTAL_PAGES };
}
