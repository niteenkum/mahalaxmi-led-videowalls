import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getQuotationById, listCatalog } from "@/lib/crmStore";
import PublicQuoteView from "@/components/PublicQuoteView";

async function QuoteLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [quote, catalog] = await Promise.all([
    getQuotationById(id),
    listCatalog(),
  ]);

  if (!quote) {
    notFound();
  }

  return <PublicQuoteView quote={quote} catalog={catalog} />;
}

export default function PublicQuotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-100 flex items-center justify-center font-mono text-xs text-zinc-500">
          Loading quotation...
        </div>
      }
    >
      <QuoteLoader params={params} />
    </Suspense>
  );
}
