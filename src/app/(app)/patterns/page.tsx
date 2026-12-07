import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { ServiceIcon } from "@/components/ServiceIcon";

export default async function PatternsPage() {
  const patterns = await prisma.pattern.findMany({
    orderBy: { name: "asc" },
    include: { scenarios: { include: { services: true } } },
  });

  // Patterns don't link services directly - approximate "the services this
  // pattern typically involves" from the services used by its scenarios.
  const servicesFor = (p: (typeof patterns)[number]) => {
    const seen = new Map<string, { slug: string; name: string }>();
    for (const sc of p.scenarios) {
      for (const s of sc.services) seen.set(s.slug, s);
    }
    return Array.from(seen.values()).slice(0, 6);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Architecture Pattern Library</h1>
        <p className="text-sm text-muted-foreground">
          {patterns.length} recurring patterns &mdash; capacity, cost profile, and trade-offs.
        </p>
      </div>
      <Card className="p-0">
        <CardContent className="p-0">
          <ul className="divide-y">
            {patterns.map((p) => {
              const services = servicesFor(p);
              return (
                <li key={p.slug}>
                  <Link
                    href={`/patterns/${p.slug}`}
                    className="flex items-center gap-3 px-5 py-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm">{p.name}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{p.description}</p>
                    </div>
                    {services.length > 0 && (
                      <div className="flex -space-x-2 shrink-0">
                        {services.map((s) => (
                          <ServiceIcon
                            key={s.slug}
                            slug={s.slug}
                            name={s.name}
                            size={28}
                            className="ring-2 ring-background"
                          />
                        ))}
                      </div>
                    )}
                    <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
