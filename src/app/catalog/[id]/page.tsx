import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCatalogShareById, listCatalog } from "@/lib/crmStore";
import PublicCatalogShareView from "@/components/PublicCatalogShareView";

async function CatalogShareLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [share, catalog] = await Promise.all([
    getCatalogShareById(id),
    listCatalog(),
  ]);

  if (!share) {
    notFound();
  }

  const products = catalog.filter((c) => share.productIds.includes(c.id));
  return <PublicCatalogShareView share={share} products={products} />;
}

export default function PublicCatalogSharePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 flex items-center justify-center font-mono text-xs text-zinc-500">
          Loading LED Product Showcase...
        </div>
      }
    >
      <CatalogShareLoader params={params} />
    </Suspense>
  );
}
