"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Copy, MessageCircle } from "lucide-react";
import type { CrmCatalogShare } from "@/lib/crmStore";
import type { LedCatalogItem } from "@/data/crmCatalog";
import { CONTACT_INFO } from "@/data/mahalaxmiContent";

export default function PublicCatalogShareView({
  share,
  products,
}: {
  share: CrmCatalogShare;
  products: LedCatalogItem[];
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappText = encodeURIComponent(
    `Hello Mahalaxmi Team, I reviewed your LED Product Showcase (${share.title}) and would like a quotation for these models.`
  );

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      {/* Branded Top Header */}
      <header className="border-b border-zinc-200 bg-white sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative h-12 w-16 rounded-xl bg-black overflow-hidden shrink-0">
              <Image
                src="/images/logo.png"
                alt="Mahalaxmi Visuals Private Limited"
                fill
                unoptimized
                className="object-contain p-1"
              />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-zinc-900">
                Mahalaxmi Visuals Private Limited
              </h1>
              <p className="text-xs text-amber-700 font-medium">
                {share.title} • {products.length} {products.length === 1 ? "Model" : "Models"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Request Quote on WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* Product Showcase Grid */}
      <main className="mx-auto max-w-6xl px-4 sm:px-8 py-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => {
            const gallery =
              p.photos && p.photos.length > 0
                ? p.photos
                : p.photoUrl
                ? [p.photoUrl]
                : [];
            return (
              <div
                key={p.id}
                className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-xs flex flex-col"
              >
                {gallery[0] && (
                  <div className="relative h-52 w-full bg-black">
                    <img
                      src={gallery[0]}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                {gallery.length > 1 && (
                  <div className="flex gap-1.5 p-2 bg-zinc-100 border-b border-zinc-200 overflow-x-auto">
                    {gallery.map((imgUrl, idx) => (
                      <a
                        key={`${imgUrl}-${idx}`}
                        href={imgUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="h-12 w-16 rounded-md overflow-hidden border border-zinc-300 shrink-0"
                      >
                        <img
                          src={imgUrl}
                          alt={`${p.name} ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                )}

                <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                      {p.environment} • {p.series}
                    </span>
                    <h2 className="text-base font-bold text-zinc-900 mt-1">{p.name}</h2>
                  </div>

                  <div className="grid grid-cols-2 gap-y-1.5 text-xs text-zinc-600 pt-3 border-t border-zinc-100">
                    <span>Pitch: <strong className="text-zinc-900">{p.pitchLabel}</strong></span>
                    <span>Lamp: <strong className="text-zinc-900">{p.lampBrand}</strong></span>
                    <span>Module: <strong className="text-zinc-900">{p.moduleSizeMm} mm</strong></span>
                    <span>Cabinet: <strong className="text-zinc-900">{p.cabinetSizeMm}</strong></span>
                    <span>Brightness: <strong className="text-zinc-900">{p.brightnessNits} Nits</strong></span>
                    <span>Refresh: <strong className="text-zinc-900">{p.refreshRateHz} Hz</strong></span>
                    <span>Protection: <strong className="text-zinc-900">{p.ipRating}</strong></span>
                    <span>Max Power: <strong className="text-zinc-900">{p.maxPowerWPerSqm} W/m²</strong></span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <footer className="border-t border-zinc-200 bg-white mt-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <span>Mahalaxmi Visuals Private Limited • Nagpur | Ahmedabad | Karnataka</span>
          <span className="font-mono">
            {CONTACT_INFO.phones.join(" / ")} • {CONTACT_INFO.email}
          </span>
        </div>
      </footer>
    </div>
  );
}
