import Link from "next/link";
import { siteUrl } from "@/lib/site";

export function Breadcrumbs({ items }: { items: { name: string; href: string }[] }) {
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${siteUrl()}${it.href}` })),
  };
  return (
    <nav aria-label="Ruta" className="text-xs text-slate-500">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {items.map((it, i) => (
        <span key={it.href}>
          {i > 0 && <span className="mx-1">›</span>}
          {i < items.length - 1 ? (
            <Link href={it.href} className="hover:underline">
              {it.name}
            </Link>
          ) : (
            <span className="text-slate-700">{it.name}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
