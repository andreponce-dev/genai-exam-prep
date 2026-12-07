import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { ServiceIcon } from "@/components/ServiceIcon";

export default async function ServicesPage() {
  const services = await prisma.service.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const byCategory = new Map<string, typeof services>();
  for (const s of services) {
    const arr = byCategory.get(s.category) ?? [];
    arr.push(s);
    byCategory.set(s.category, arr);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Service Catalog</h1>
        <p className="text-sm text-muted-foreground">
          {services.length} AWS services &mdash; what they&apos;re for, when to choose them, and their limits.
        </p>
      </div>

      {Array.from(byCategory.entries()).map(([category, items]) => (
        <div key={category} className="space-y-2">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
            {category}
          </h2>
          <Card className="p-0">
            <CardContent className="p-0">
              <ul className="divide-y">
                {items.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/services/${s.slug}`}
                      className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/50 transition-colors"
                    >
                      <ServiceIcon slug={s.slug} name={s.name} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm">{s.name}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">{s.description}</p>
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}
