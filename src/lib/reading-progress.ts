import { prisma } from "@/lib/prisma";
import { cached, REVALIDATE, TAGS } from "@/lib/cache";

export const DEFAULT_TOTAL_PAGES = 682;

// Read-only, cached lookup for page renders. A missing row just means nothing
// has been recorded yet, so fall back to defaults instead of writing (an upsert
// on every page view turned each navigation into a database write).
export const getReadingProgress = cached(
  async () => {
    const row = await prisma.readingProgress.findUnique({ where: { id: "singleton" } });
    return row ?? { id: "singleton", pagesRead: 0, totalPages: DEFAULT_TOTAL_PAGES };
  },
  "reading-progress",
  [TAGS.readingProgress],
  REVALIDATE.activity
);
