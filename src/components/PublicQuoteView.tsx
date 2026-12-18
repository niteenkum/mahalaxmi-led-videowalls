"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, CheckCircle2, Copy, MessageCircle, Printer } from "lucide-react";
import type { CrmQuotation } from "@/lib/crmStore";
import type { LedCatalogItem } from "@/data/crmCatalog";
import { CONTACT_INFO } from "@/data/mahalaxmiContent";

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n || 0);

export default function PublicQuoteView({
  quote,
  catalog,
}: {
  quote: CrmQuotation;
  catalog: LedCatalogItem[];
}) {
  const [copied, setCopied] = useState(false);

  const lineItems =
    quote.items && quote.items.length > 0
      ? quote.items
      : [
          {
            productId: quote.productId,
            productName: quote.productName,
            widthFt: quote.widthFt,
            heightFt: quote.heightFt,
            qty: 1,
            areaSqFt: quote.areaSqFt,
            ratePerSqFt: quote.ratePerSqFt,
            amount: Math.round(quote.areaSqFt * quote.ratePerSqFt),
          },
        ];

  const totalArea = lineItems.reduce((s, it) => s + Number(it.areaSqFt || 0), 0);

  const issueDate = new Date(quote.createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappText = encodeURIComponent(
    `Hello Mahalaxmi Team, I reviewed Quotation ${quote.quoteNumber} (${quote.productName}, Total ${INR(quote.totalAmount)}) and would like to proceed. Link: ${shareUrl}`
  );

  let rowIdx = 0;

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900 py-6 px-3 sm:px-6 print:bg-white print:p-0">
      <style>{`
        @page { size: A4; margin: 0; }
      `}</style>

      {/* Top Action Bar */}
      <div className="mx-auto max-w-[820px] mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2 text-xs text-zinc-600">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>Official Digital Quotation — Mahalaxmi Visuals Pvt. Ltd.</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Link Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </>
            )}
          </button>
          <a
            href={`https://wa.me/919209167669?text=${whatsappText}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Download / Save PDF
          </button>
        </div>
      </div>

      {/* A4 Quotation Sheet */}
      <div className="mx-auto max-w-[820px] bg-white rounded-xl shadow-xl border border-zinc-200 overflow-hidden print:shadow-none print:border-none print:rounded-none">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-600 via-amber-400 to-amber-700" />

        <div className="p-7 sm:p-10 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-5 border-b border-zinc-200">
            <div className="flex items-start gap-4">
              <div className="relative h-14 w-20 rounded-xl bg-black overflow-hidden shrink-0">
                <Image
                  src="/images/logo.png"
                  alt="Mahalaxmi Visuals Private Limited"
                  fill
                  unoptimized
                  className="object-contain p-1"
                />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-zinc-900">
                  Mahalaxmi Visuals Private Limited
                </h1>
                <p className="text-xs font-medium text-amber-700">
                  Mahalaxmi LED Video Walls • Est. 2022
                </p>
                <p className="text-[11px] text-zinc-500 mt-1 max-w-sm leading-relaxed">
                  Head Office: New Indora Jaripatka Road, Bansod Complex, Nagpur – 440014, MH
                </p>
                <p className="text-[11px] text-zinc-500 font-mono mt-0.5">
                  {CONTACT_INFO.phones.join(" / ")} • {CONTACT_INFO.email}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-2xl sm:text-3xl font-light tracking-[0.16em] uppercase text-zinc-900">
                QUOTATION
              </p>
              <div className="mt-2.5 space-y-1 text-xs font-mono">
                <div>
                  <span className="text-zinc-400">Quote No: </span>
                  <span className="font-bold text-zinc-900">{quote.quoteNumber}</span>
                </div>
                <div>
                  <span className="text-zinc-400">Date: </span>
                  <span className="text-zinc-800">{issueDate}</span>
                </div>
                <div>
                  <span className="text-zinc-400">Validity: </span>
                  <span className="text-zinc-800">15 Days</span>
                </div>
              </div>
            </div>
          </div>

          {/* Prepared For */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-700 mb-1">
                Prepared For
              </p>
              <p className="text-base font-bold text-zinc-900">{quote.clientName}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-600 mt-0.5">
                {quote.company && <span className="font-medium">{quote.company}</span>}
                {quote.phone && <span className="font-mono text-zinc-500">{quote.phone}</span>}
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-700 mb-1">
                Total Display Area
              </p>
              <p className="text-base font-bold font-mono text-zinc-900">
                {lineItems.length} {lineItems.length === 1 ? "Screen" : "Screens"} • {totalArea} sq.ft
              </p>
            </div>
          </div>

          {/* Selected LED Products Showcase */}
          <div className="space-y-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-700">
              Selected LED Display Systems &amp; Technical Specs
            </p>
            <div className="grid grid-cols-1 gap-3">
              {lineItems.map((item, idx) => {
                const prod = catalog.find((c) => c.id === item.productId);
                return (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 flex flex-col sm:flex-row gap-3.5 items-center"
                  >
                    {prod?.photoUrl && (
                      <div className="relative h-24 w-full sm:w-36 rounded-lg overflow-hidden border border-zinc-200 bg-black shrink-0">
                        <img
                          src={prod.photoUrl}
                          alt={item.productName}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-1.5 w-full">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                            {prod ? `${prod.environment} • ${prod.series}` : "LED Display"}
                          </p>
                          <h2 className="text-sm font-bold text-zinc-900">{item.productName}</h2>
                        </div>
                        <span className="font-mono text-xs font-semibold text-zinc-800 bg-white border border-zinc-200 px-2.5 py-1 rounded-md">
                          {item.widthFt}×{item.heightFt} ft × {item.qty} ({item.areaSqFt} sq.ft)
                        </span>
                      </div>
                      {prod && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1.5 border-t border-zinc-200/80 text-[11px] text-zinc-600">
                          <span>Pitch: <strong className="text-zinc-900">{prod.pitchLabel}</strong></span>
                          <span>Lamp: <strong className="text-zinc-900">{prod.lampBrand}</strong></span>
                          <span>Brightness: <strong className="text-zinc-900">{prod.brightnessNits} Nits</strong></span>
                          <span>Protection: <strong className="text-zinc-900">{prod.ipRating}</strong></span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pricing Table */}
          <div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-zinc-900 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
                  <th className="pb-2.5 pr-3 w-10">#</th>
                  <th className="pb-2.5 pr-4">Item &amp; Description</th>
                  <th className="pb-2.5 px-3 text-right w-28">Qty / Area</th>
                  <th className="pb-2.5 pl-3 text-right w-32">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 text-xs">
                {lineItems.map((item, idx) => {
                  rowIdx += 1;
                  return (
                    <tr key={`row-${idx}`}>
                      <td className="py-3 pr-3 font-mono text-amber-700 font-semibold">
                        {String(rowIdx).padStart(2, "0")}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-bold text-zinc-900">{item.productName}</p>
                        <p className="text-zinc-500 mt-0.5">
                          {item.widthFt} ft × {item.heightFt} ft (Qty: {item.qty}) @ {INR(item.ratePerSqFt)} / sq.ft
                        </p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-700">
                        {item.areaSqFt} sq.ft
                      </td>
                      <td className="py-3 pl-3 text-right font-mono font-semibold text-zinc-900">
                        {INR(item.amount)}
                      </td>
                    </tr>
                  );
                })}

                {quote.processorCost > 0 && (
                  <tr>
                    <td className="py-3 pr-3 font-mono text-amber-700 font-semibold">
                      {String(++rowIdx).padStart(2, "0")}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-bold text-zinc-900">Novastar / Video Processor &amp; Sending Card</p>
                      <p className="text-zinc-500 mt-0.5">Calibration &amp; high-refresh controller setup</p>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-zinc-700">1 Set</td>
                    <td className="py-3 pl-3 text-right font-mono font-semibold text-zinc-900">
                      {INR(quote.processorCost)}
                    </td>
                  </tr>
                )}

                {quote.structureCost > 0 && (
                  <tr>
                    <td className="py-3 pr-3 font-mono text-amber-700 font-semibold">
                      {String(++rowIdx).padStart(2, "0")}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-bold text-zinc-900">MS / Fabrication Mounting Structure</p>
                      <p className="text-zinc-500 mt-0.5">Custom heavy-duty cabinet &amp; frame fabrication</p>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-zinc-700">1 Lot</td>
                    <td className="py-3 pl-3 text-right font-mono font-semibold text-zinc-900">
                      {INR(quote.structureCost)}
                    </td>
                  </tr>
                )}

                {quote.installationCost > 0 && (
                  <tr>
                    <td className="py-3 pr-3 font-mono text-amber-700 font-semibold">
                      {String(++rowIdx).padStart(2, "0")}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-bold text-zinc-900">On-Site Installation, Commissioning &amp; Training</p>
                      <p className="text-zinc-500 mt-0.5">End-to-end rigging, wiring &amp; CMS handover</p>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-zinc-700">1 Job</td>
                    <td className="py-3 pl-3 text-right font-mono font-semibold text-zinc-900">
                      {INR(quote.installationCost)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="pt-5 border-t-2 border-zinc-900 flex flex-col sm:flex-row justify-between gap-6 items-start">
            <div className="text-[11px] text-zinc-500 max-w-sm space-y-1 leading-relaxed">
              <p className="font-bold uppercase tracking-wider text-zinc-800 text-[10px]">
                Terms &amp; Payment Milestones
              </p>
              <p>• 50% advance with confirmed Purchase Order</p>
              <p>• 40% prior to dispatch from manufacturing unit</p>
              <p>• 10% upon successful installation &amp; testing</p>
            </div>

            <div className="w-full sm:w-64 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-zinc-900">{INR(quote.subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>GST (18%)</span>
                <span className="font-mono font-semibold text-zinc-900">{INR(quote.gstAmount)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-zinc-200">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  Grand Total
                </span>
                <span className="font-mono text-2xl font-extrabold text-zinc-900">
                  {INR(quote.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-zinc-50 border-t border-zinc-200 px-7 sm:px-10 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-zinc-500">
          <span>Mahalaxmi Visuals Pvt. Ltd. • Nagpur | Ahmedabad | Karnataka</span>
          <span>Computer-generated quotation</span>
        </div>
      </div>
    </div>
  );
}
