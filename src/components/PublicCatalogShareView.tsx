"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { CrmCatalogShare } from "@/lib/crmStore";
import type { LedCatalogItem } from "@/data/crmCatalog";
import { COMPANY_OFFICES, CONTACT_INFO } from "@/data/mahalaxmiContent";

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
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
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

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Website
            </Link>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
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

      {/* Company Overview Hero Banner */}
      <section className="bg-[#111317] text-white border-b border-zinc-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-9 sm:py-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3 w-3" />
              Est. {CONTACT_INFO.established} • GST Verified LED Display Manufacturer
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {share.title}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-2xl">
              Curated LED Display Specifications by <strong className="text-white">Mahalaxmi Visuals Private Limited</strong> — delivering end-to-end structural fabrication, Novastar calibration, and Pan-India installation &amp; AMC support from Nagpur, Ahmedabad, and Karnataka.
            </p>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <p className="text-amber-300 font-bold text-base">3,840 Hz</p>
              <p className="text-zinc-400 mt-0.5 text-[11px]">Broadcast Refresh</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <p className="text-amber-300 font-bold text-base">IP65</p>
              <p className="text-zinc-400 mt-0.5 text-[11px]">Monsoon Weatherproof</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <p className="text-amber-300 font-bold text-base">In-House</p>
              <p className="text-zinc-400 mt-0.5 text-[11px]">Cabinet Manufacturing</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <p className="text-amber-300 font-bold text-base">Pan-India</p>
              <p className="text-zinc-400 mt-0.5 text-[11px]">Install &amp; AMC Support</p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Showcase Grid */}
      <main className="mx-auto max-w-6xl px-4 sm:px-8 py-9 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => {
            const gallery =
              p.photos && p.photos.length > 0
                ? p.photos
                : p.photoUrl
                ? [p.photoUrl]
                : [];
            const modelWa = encodeURIComponent(
              `Hello Mahalaxmi Team, please share a quote for ${p.name} (${p.pitchLabel}).`
            );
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

                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                      {p.environment} • {p.series}
                    </span>
                    <h3 className="text-base font-bold text-zinc-900 mt-1">{p.name}</h3>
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

                  <a
                    href={`https://wa.me/919209167669?text=${modelWa}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-50 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white transition"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Get Quote for This Model
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* Company Offices & Contact Section */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                About Mahalaxmi Visuals Private Limited
              </p>
              <h3 className="text-lg font-bold text-zinc-900 mt-1">
                Our Offices, Manufacturing Unit &amp; Direct Support
              </h3>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <a
                href={`tel:${CONTACT_INFO.phones[0].replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 font-mono font-semibold text-zinc-800 hover:bg-zinc-50"
              >
                <Phone className="h-3.5 w-3.5 text-amber-700" />
                {CONTACT_INFO.phones[0]}
              </a>
              <a
                href={`mailto:${CONTACT_INFO.email}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 font-mono font-semibold text-zinc-800 hover:bg-zinc-50"
              >
                <Mail className="h-3.5 w-3.5 text-amber-700" />
                {CONTACT_INFO.email}
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {COMPANY_OFFICES.map((office) => (
              <div
                key={office.label}
                className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-1.5"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                  <Building2 className="h-3 w-3" />
                  {office.label}
                </p>
                <p className="text-sm font-bold text-zinc-900 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                  {office.location}
                </p>
                <p className="text-xs text-zinc-600 leading-relaxed">{office.address}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-white mt-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <span>© 2026 Mahalaxmi Visuals Private Limited (Est. 2022) • All rights reserved.</span>
          <span className="font-mono">
            {CONTACT_INFO.phones.join(" / ")} • {CONTACT_INFO.email}
          </span>
        </div>
      </footer>
    </div>
  );
}
