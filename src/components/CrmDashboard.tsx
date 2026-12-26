"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Cpu,
  ExternalLink,
  FileText,
  ImagePlus,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Trash2,
  Truck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import {
  BRANCH_LOCATIONS,
  LEAD_STAGES,
  ORDER_STAGES,
  type LedCatalogItem,
} from "@/data/crmCatalog";
import type {
  CrmCatalogShare,
  CrmClient,
  CrmComment,
  CrmLead,
  CrmOrder,
  CrmQuotation,
  CrmTicket,
  LeadStage,
  OrderStage,
  TicketStatus,
} from "@/lib/crmStore";
import type { Inquiry, InquiryStatus } from "@/lib/inquiriesStore";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import ClientSelect from "@/components/ClientSelect";

type CrmTab =
  | "overview"
  | "leads"
  | "clients"
  | "quotes"
  | "orders"
  | "tickets"
  | "catalog"
  | "inquiries";

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n || 0);

const STAGE_BADGE: Record<string, string> = {
  new: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  survey: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
  quoted: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  negotiation: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  won: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  lost: "bg-red-500/15 text-red-400 border-red-500/30",
  open: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  in_progress: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  resolved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
};

export default function CrmDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<CrmTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [clients, setClients] = useState<CrmClient[]>([]);
  const [clientDrawerOpen, setClientDrawerOpen] = useState(false);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  // Which form opened the "New Client" drawer, so the new client gets selected there.
  const [clientDrawerTarget, setClientDrawerTarget] = useState<"quote" | "order" | "ticket" | null>(null);
  const [clientFormError, setClientFormError] = useState("");
  const [historyClientId, setHistoryClientId] = useState<string | null>(null);
  const [clientForm, setClientForm] = useState({
    name: "",
    company: "",
    phone: "",
    email: "",
    city: "",
    address: "",
    gstin: "",
    branch: BRANCH_LOCATIONS[0] as string,
    notes: "",
  });
  const [quotations, setQuotations] = useState<CrmQuotation[]>([]);
  const [orders, setOrders] = useState<CrmOrder[]>([]);
  const [tickets, setTickets] = useState<CrmTicket[]>([]);
  const [catalog, setCatalog] = useState<LedCatalogItem[]>([]);
  const [catalogShares, setCatalogShares] = useState<CrmCatalogShare[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [shareTitle, setShareTitle] = useState("");
  const [shareNotice, setShareNotice] = useState<{ url: string; reused: boolean } | null>(null);
  const [sharesDrawerOpen, setSharesDrawerOpen] = useState(false);
  const [copiedShareId, setCopiedShareId] = useState<string | null>(null);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [activeLead, setActiveLead] = useState<CrmLead | null>(null);
  const [leadComments, setLeadComments] = useState<CrmComment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);

  const openLeadModal = async (lead: CrmLead) => {
    setActiveLead(lead);
    setCommentText("");
    setCommentLoading(true);
    try {
      const res = await fetch(
        `/api/crm/comments?entityType=lead&entityId=${encodeURIComponent(lead.id)}`
      );
      if (res.ok) {
        const data = await res.json();
        setLeadComments(data.comments ?? []);
      }
    } finally {
      setCommentLoading(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead || !commentText.trim()) return;
    const res = await fetch("/api/crm/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entityType: "lead",
        entityId: activeLead.id,
        body: commentText,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.comment) setLeadComments((prev) => [data.comment, ...prev]);
      setCommentText("");
    }
  };

  // Collapsible form drawers so data stays clean & focused
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showTicketForm, setShowTicketForm] = useState(false);

  const [leadForm, setLeadForm] = useState({
    clientName: "",
    company: "",
    phone: "",
    city: "",
    branch: BRANCH_LOCATIONS[0] as string,
    requirement: "",
    stage: "new" as LeadStage,
    estimatedValue: "",
    followUpDate: "",
  });

  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [quoteForm, setQuoteForm] = useState({
    clientId: "",
    leadId: "",
    /** Name saved on an old quote that is not linked to a client yet. */
    legacyClientName: "",
    processorCost: "25000",
    structureCost: "45000",
    installationCost: "20000",
    status: "sent" as CrmQuotation["status"],
  });
  const [quoteItems, setQuoteItems] = useState<
    { productId: string; widthFt: string; heightFt: string; qty: string }[]
  >([{ productId: "outdoor-p6-kinglight", widthFt: "20", heightFt: "10", qty: "1" }]);

  const [orderForm, setOrderForm] = useState({
    clientId: "",
    city: "",
    branch: BRANCH_LOCATIONS[0] as string,
    screenSpec: "",
    totalAmount: "",
    paidAmount: "",
    deliveryDate: "",
  });

  const [ticketForm, setTicketForm] = useState({
    clientId: "",
    siteLocation: "",
    screenModel: "",
    issueType: "AMC Visit" as CrmTicket["issueType"],
    priority: "medium" as CrmTicket["priority"],
    assignedEngineer: "Vikramjeet Singh",
    notes: "",
  });

  const [catalogFilter, setCatalogFilter] = useState<string>("All");
  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [editingRateVal, setEditingRateVal] = useState<string>("");
  const [copiedQuoteId, setCopiedQuoteId] = useState<string | null>(null);

  const copyQuoteLink = (id: string) => {
    const url = `${window.location.origin}/quote/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedQuoteId(id);
    setTimeout(() => setCopiedQuoteId(null), 2000);
  };
  const [saving, setSaving] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [orderError, setOrderError] = useState("");
  const [ticketError, setTicketError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [leadPhoto, setLeadPhoto] = useState("");
  const [orderPhoto, setOrderPhoto] = useState("");
  const [ticketPhoto, setTicketPhoto] = useState("");
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<LedCatalogItem | null>(null);
  const [productDraft, setProductDraft] = useState<Omit<LedCatalogItem, "id">>({
    series: "Commercial S Series",
    name: "",
    environment: "Indoor",
    pitchMm: 2.5,
    pitchLabel: "P2.5",
    moduleSizeMm: "320x160",
    cabinetSizeMm: "960x960",
    lampBrand: "Kinglight",
    brightnessNits: 1000,
    refreshRateHz: 3840,
    maxPowerWPerSqm: 500,
    avgPowerWPerSqm: 170,
    weightKgPerSqm: 28,
    ratePerSqFt: 6500,
    ipRating: "IP40",
    photoUrl: "",
    photos: [],
  });

  const openProductModal = (item?: LedCatalogItem) => {
    if (item) {
      setEditingProduct(item);
      const { id: _id, ...rest } = item;
      void _id;
      const existingPhotos =
        item.photos && item.photos.length > 0
          ? item.photos
          : item.photoUrl
          ? [item.photoUrl]
          : [];
      setProductDraft({ ...rest, photos: existingPhotos, photoUrl: existingPhotos[0] ?? "" });
    } else {
      setEditingProduct(null);
      setProductDraft({
        series: "Commercial S Series",
        name: "",
        environment: "Indoor",
        pitchMm: 2.5,
        pitchLabel: "P2.5",
        moduleSizeMm: "320x160",
        cabinetSizeMm: "960x960",
        lampBrand: "Kinglight",
        brightnessNits: 1000,
        refreshRateHz: 3840,
        maxPowerWPerSqm: 500,
        avgPowerWPerSqm: 170,
        weightKgPerSqm: 28,
        ratePerSqFt: 6500,
        ipRating: "IP40",
        photoUrl: "",
        photos: [],
      });
    }
    setProductModalOpen(true);
  };

  const compressImageFile = (file: File): Promise<File> =>
    new Promise((resolve) => {
      if (file.size <= 750 * 1024 || typeof document === "undefined") {
        resolve(file);
        return;
      }
      const img = new window.Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const base = file.name.replace(/\.[^.]+$/, "") || "photo";
            resolve(new File([blob], `${base}.jpg`, { type: "image/jpeg" }));
          },
          "image/jpeg",
          0.84
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });

  const uploadSingleImage = async (
    file: File,
    folder: "leads" | "orders" | "tickets" | "catalog"
  ): Promise<string> => {
    const readyFile = await compressImageFile(file);
    const fd = new FormData();
    fd.append("file", readyFile);
    fd.append("folder", folder);
    const res = await fetch("/api/crm/upload", { method: "POST", body: fd });
    const raw = await res.text();
    let data: { url?: string; error?: string } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      data = { error: raw || `HTTP ${res.status}` };
    }
    if (!res.ok || !data.url) {
      throw new Error(data.error || `Upload failed (${res.status})`);
    }
    return data.url;
  };

  const uploadMultipleCatalogPhotos = async (files: FileList) => {
    setUploading(true);
    setError("");
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadSingleImage(file, "catalog");
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setProductDraft((p) => {
          const next = [...(p.photos ?? []), ...uploadedUrls];
          return { ...p, photos: next, photoUrl: next[0] ?? "" };
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProductModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productDraft.name.trim()) return;
    setSaving(true);
    try {
      if (editingProduct) {
        const res = await fetch("/api/crm/catalog", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingProduct.id, ...productDraft }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.item) {
            setCatalog((prev) =>
              prev.map((c) => (c.id === editingProduct.id ? data.item : c))
            );
          }
          setProductModalOpen(false);
        }
      } else {
        const res = await fetch("/api/crm/catalog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(productDraft),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.item) setCatalog((prev) => [data.item, ...prev]);
          setProductModalOpen(false);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    await fetch(`/api/crm/catalog?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setCatalog((prev) => prev.filter((c) => c.id !== id));
    setProductModalOpen(false);
  };

  const uploadPhoto = async (
    file: File,
    folder: "leads" | "orders" | "tickets" | "catalog",
    onSuccess: (url: string) => void
  ) => {
    setUploading(true);
    setError("");
    try {
      const url = await uploadSingleImage(file, folder);
      onSuccess(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [res, inqRes] = await Promise.all([
        fetch("/api/crm/overview", { cache: "no-store" }),
        fetch("/api/inquiries", { cache: "no-store" }),
      ]);
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) throw new Error("Failed to load CRM data");
      const data = await res.json();
      setLeads(data.leads ?? []);
      setClients(data.clients ?? []);
      setQuotations(data.quotations ?? []);
      setOrders(data.orders ?? []);
      setTickets(data.tickets ?? []);
      setCatalog(data.catalog ?? []);
      setCatalogShares(data.catalogShares ?? []);
      if (inqRes.ok) {
        const inqData = await inqRes.json();
        setInquiries(inqData.inquiries ?? []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error loading CRM");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const openQuoteDrawer = (q?: CrmQuotation) => {
    if (q) {
      setEditingQuoteId(q.id);
      setQuoteForm({
        clientId: q.clientId,
        leadId: q.leadId,
        legacyClientName: q.clientId ? "" : q.clientName,
        processorCost: String(q.processorCost),
        structureCost: String(q.structureCost),
        installationCost: String(q.installationCost),
        status: q.status,
      });
      const existingItems =
        q.items && q.items.length > 0
          ? q.items.map((it) => ({
              productId: it.productId,
              widthFt: String(it.widthFt),
              heightFt: String(it.heightFt),
              qty: String(it.qty || 1),
            }))
          : [
              {
                productId: q.productId,
                widthFt: String(q.widthFt),
                heightFt: String(q.heightFt),
                qty: "1",
              },
            ];
      setQuoteItems(existingItems);
    } else {
      setEditingQuoteId(null);
      setQuoteForm({
        clientId: "",
        leadId: "",
        legacyClientName: "",
        processorCost: "25000",
        structureCost: "45000",
        installationCost: "20000",
        status: "sent",
      });
      setQuoteItems([
        {
          productId: catalog[0]?.id ?? "outdoor-p6-kinglight",
          widthFt: "20",
          heightFt: "10",
          qty: "1",
        },
      ]);
    }
    setQuoteError("");
    setQuoteDrawerOpen(true);
  };

  const quoteCalc = useMemo(() => {
    const computedItems = quoteItems.map((row) => {
      const prod = catalog.find((c) => c.id === row.productId) ?? catalog[0];
      const w = Math.max(1, Number(row.widthFt) || 0);
      const h = Math.max(1, Number(row.heightFt) || 0);
      const qty = Math.max(1, Number(row.qty) || 1);
      const areaSqFt = Number((w * h * qty).toFixed(2));
      const rate = prod?.ratePerSqFt ?? 0;
      const amount = Math.round(areaSqFt * rate);
      return {
        productId: prod?.id ?? row.productId,
        productName: prod?.name ?? "",
        widthFt: w,
        heightFt: h,
        qty,
        areaSqFt,
        ratePerSqFt: rate,
        amount,
        prod,
      };
    });
    const totalArea = Number(
      computedItems.reduce((s, it) => s + it.areaSqFt, 0).toFixed(2)
    );
    const screenCost = computedItems.reduce((s, it) => s + it.amount, 0);
    const proc = Number(quoteForm.processorCost) || 0;
    const struct = Number(quoteForm.structureCost) || 0;
    const inst = Number(quoteForm.installationCost) || 0;
    const subtotal = screenCost + proc + struct + inst;
    const gstAmount = Math.round(subtotal * 0.18);
    const totalAmount = subtotal + gstAmount;
    return {
      computedItems,
      totalArea,
      screenCost,
      subtotal,
      gstAmount,
      totalAmount,
    };
  }, [quoteItems, quoteForm, catalog]);

  async function handleCreateLead(e: React.FormEvent) {
    e.preventDefault();
    if (!leadForm.clientName.trim() || !leadForm.phone.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/crm/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...leadForm,
          estimatedValue: Number(leadForm.estimatedValue) || 0,
          photoUrl: leadPhoto,
        }),
      });
      if (res.ok) {
        setLeadForm({
          clientName: "",
          company: "",
          phone: "",
          city: "",
          branch: BRANCH_LOCATIONS[0],
          requirement: "",
          stage: "new",
          estimatedValue: "",
          followUpDate: "",
        });
        setLeadPhoto("");
        setShowLeadForm(false);
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleLeadStage(id: string, stage: LeadStage) {
    await fetch("/api/crm/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, stage }),
    });
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage } : l)));
  }

  async function handleDeleteLead(id: string) {
    await fetch(`/api/crm/leads?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }

  async function handleSaveQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!quoteForm.clientId || quoteCalc.computedItems.length === 0) return;
    setSaving(true);
    setQuoteError("");
    try {
      const itemsPayload = quoteCalc.computedItems.map(({ prod: _p, ...rest }) => {
        void _p;
        return rest;
      });
      const payload = {
        id: editingQuoteId ?? undefined,
        clientId: quoteForm.clientId,
        leadId: quoteForm.leadId,
        items: itemsPayload,
        processorCost: Number(quoteForm.processorCost) || 0,
        structureCost: Number(quoteForm.structureCost) || 0,
        installationCost: Number(quoteForm.installationCost) || 0,
        subtotal: quoteCalc.subtotal,
        gstAmount: quoteCalc.gstAmount,
        totalAmount: quoteCalc.totalAmount,
        status: quoteForm.status,
      };
      const res = await fetch("/api/crm/quotations", {
        method: editingQuoteId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setQuoteDrawerOpen(false);
        await loadAll();
      } else {
        const data = await res.json().catch(() => ({}));
        setQuoteError(data.error || "Failed to save quotation");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteQuote(id: string) {
    await fetch(`/api/crm/quotations?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setQuotations((prev) => prev.filter((q) => q.id !== id));
  }

  async function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!orderForm.clientId || !orderForm.screenSpec.trim()) return;
    setSaving(true);
    setOrderError("");
    try {
      const res = await fetch("/api/crm/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...orderForm,
          totalAmount: Number(orderForm.totalAmount) || 0,
          paidAmount: Number(orderForm.paidAmount) || 0,
          photoUrl: orderPhoto,
        }),
      });
      if (res.ok) {
        setOrderForm({
          clientId: "",
          city: "",
          branch: BRANCH_LOCATIONS[0],
          screenSpec: "",
          totalAmount: "",
          paidAmount: "",
          deliveryDate: "",
        });
        setOrderPhoto("");
        setShowOrderForm(false);
        await loadAll();
      } else {
        const data = await res.json().catch(() => ({}));
        setOrderError(data.error || "Failed to create order");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleOrderStage(id: string, stage: OrderStage) {
    await fetch("/api/crm/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, stage }),
    });
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, stage } : o)));
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!ticketForm.clientId) return;
    setSaving(true);
    setTicketError("");
    try {
      const res = await fetch("/api/crm/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...ticketForm, photoUrl: ticketPhoto }),
      });
      if (res.ok) {
        setTicketForm({
          clientId: "",
          siteLocation: "",
          screenModel: "",
          issueType: "AMC Visit",
          priority: "medium",
          assignedEngineer: "Vikramjeet Singh",
          notes: "",
        });
        setTicketPhoto("");
        setShowTicketForm(false);
        await loadAll();
      } else {
        const data = await res.json().catch(() => ({}));
        setTicketError(data.error || "Failed to log ticket");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleTicketStatus(id: string, status: TicketStatus) {
    await fetch("/api/crm/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  }

  async function handleSaveRate(id: string) {
    const rate = Number(editingRateVal);
    if (!rate || rate < 0) return;
    await fetch("/api/crm/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ratePerSqFt: rate }),
    });
    setCatalog((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ratePerSqFt: rate } : c))
    );
    setEditingRateId(null);
  }

  const toggleProductSelect = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setShareNotice(null);
  };

  const copyShareLink = (id: string) => {
    const url = `${window.location.origin}/catalog/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedShareId(id);
    setTimeout(() => setCopiedShareId(null), 2000);
  };

  async function handleCreateOrReuseShare() {
    if (selectedProductIds.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/crm/catalog-shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds: selectedProductIds, title: shareTitle }),
      });
      const data = (await res.json()) as { share?: CrmCatalogShare; reused?: boolean };
      if (res.ok && data.share) {
        const url = `${window.location.origin}/catalog/${data.share.id}`;
        navigator.clipboard.writeText(url);
        setShareNotice({ url, reused: Boolean(data.reused) });
        if (!data.reused) {
          setCatalogShares((prev) => [data.share!, ...prev]);
        }
        setShareTitle("");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteShare(id: string) {
    await fetch(`/api/crm/catalog-shares?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setCatalogShares((prev) => prev.filter((s) => s.id !== id));
  }

  async function handleInquiryStatus(id: string, status: InquiryStatus) {
    await fetch(`/api/inquiries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
  }

  async function handleDeleteInquiry(id: string) {
    await fetch(`/api/inquiries/${encodeURIComponent(id)}`, { method: "DELETE" });
    setInquiries((prev) => prev.filter((i) => i.id !== id));
  }

  async function handleConvertInquiryToLead(inq: Inquiry) {
    await fetch("/api/crm/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientName: inq.name,
        phone: inq.phone,
        email: inq.email,
        requirement: `${inq.category}: ${inq.message}`.trim(),
        stage: "new",
      }),
    });
    await handleInquiryStatus(inq.id, "contacted");
    await loadAll();
    selectTab("leads");
  }

  const openClientDrawer = (
    c?: CrmClient,
    target: "quote" | "order" | "ticket" | null = null,
    prefillName = ""
  ) => {
    setClientDrawerTarget(target);
    setClientFormError("");
    if (c) {
      setEditingClientId(c.id);
      setClientForm({
        name: c.name,
        company: c.company,
        phone: c.phone,
        email: c.email,
        city: c.city,
        address: c.address,
        gstin: c.gstin,
        branch: c.branch,
        notes: c.notes,
      });
    } else {
      setEditingClientId(null);
      setClientForm({
        name: prefillName,
        company: "",
        phone: "",
        email: "",
        city: "",
        address: "",
        gstin: "",
        branch: BRANCH_LOCATIONS[0],
        notes: "",
      });
    }
    setClientDrawerOpen(true);
  };

  async function handleSaveClient(e: React.FormEvent) {
    e.preventDefault();
    if (!clientForm.name.trim() || !clientForm.phone.trim()) return;
    setSaving(true);
    setClientFormError("");
    try {
      const res = await fetch("/api/crm/clients", {
        method: editingClientId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingClientId ? { id: editingClientId, ...clientForm } : clientForm
        ),
      });
      const data = (await res.json().catch(() => ({}))) as {
        client?: CrmClient;
        error?: string;
      };
      if (!res.ok || !data.client) {
        setClientFormError(data.error || "Failed to save client");
        return;
      }
      const saved = data.client;
      setClients((prev) =>
        prev.some((c) => c.id === saved.id)
          ? prev.map((c) => (c.id === saved.id ? saved : c))
          : [saved, ...prev]
      );
      if (!editingClientId) selectClientInTarget(saved, clientDrawerTarget);
      setClientDrawerOpen(false);
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  // Puts a freshly created client into the form that asked for it.
  function selectClientInTarget(
    c: CrmClient,
    target: "quote" | "order" | "ticket" | null
  ) {
    if (target === "quote") {
      setQuoteForm((f) => ({ ...f, clientId: c.id, legacyClientName: "" }));
    } else if (target === "order") {
      setOrderForm((f) => ({
        ...f,
        clientId: c.id,
        city: f.city || c.city,
        branch: c.branch || f.branch,
      }));
    } else if (target === "ticket") {
      setTicketForm((f) => ({ ...f, clientId: c.id }));
    }
  }

  async function handleDeleteClient(c: CrmClient) {
    if (!window.confirm(`Delete client "${c.name}" (${c.phone})?`)) return;
    setError("");
    const res = await fetch(`/api/crm/clients?id=${encodeURIComponent(c.id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to delete client");
      return;
    }
    setClients((prev) => prev.filter((x) => x.id !== c.id));
  }

  // Quote a lead: links (or creates) its client record first, without marking the lead won.
  async function handleQuoteLead(lead: CrmLead) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/crm/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, mode: "link" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        client?: CrmClient;
        error?: string;
      };
      if (!res.ok || !data.client) {
        setError(data.error || "Could not create a client for this lead");
        return;
      }
      const client = data.client;
      setClients((prev) => (prev.some((c) => c.id === client.id) ? prev : [client, ...prev]));
      setActiveLead(null);
      selectTab("quotes");
      openQuoteDrawer();
      setQuoteForm((f) => ({ ...f, clientId: client.id, leadId: lead.id, legacyClientName: "" }));
    } finally {
      setSaving(false);
    }
  }

  async function handleConvertLeadToClient(lead: CrmLead) {
    setSaving(true);
    try {
      const res = await fetch("/api/crm/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id }),
      });
      if (res.ok) {
        setActiveLead(null);
        await loadAll();
        selectTab("clients");
      }
    } finally {
      setSaving(false);
    }
  }

  const pipelineValue = leads
    .filter((l) => l.stage !== "lost")
    .reduce((acc, l) => acc + l.estimatedValue, 0);
  const openTickets = tickets.filter((t) => t.status !== "resolved").length;
  const activeOrdersValue = orders.reduce((acc, o) => acc + o.totalAmount, 0);

  const clientById = new Map(clients.map((c) => [c.id, c]));
  const quoteClient = clientById.get(quoteForm.clientId) ?? null;
  const historyClient = historyClientId ? clientById.get(historyClientId) ?? null : null;
  const clientHistory = (id: string) => ({
    quotations: quotations.filter((x) => x.clientId === id),
    orders: orders.filter((x) => x.clientId === id),
    tickets: tickets.filter((x) => x.clientId === id),
  });

  const q = search.trim().toLowerCase();
  const filteredLeads = leads.filter(
    (l) =>
      !q ||
      l.clientName.toLowerCase().includes(q) ||
      l.company.toLowerCase().includes(q) ||
      l.city.toLowerCase().includes(q) ||
      l.phone.includes(q)
  );
  const filteredOrders = orders.filter(
    (o) =>
      !q ||
      o.clientName.toLowerCase().includes(q) ||
      o.phone.includes(q) ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.screenSpec.toLowerCase().includes(q)
  );
  const filteredTickets = tickets.filter(
    (t) =>
      !q ||
      t.clientName.toLowerCase().includes(q) ||
      (clientById.get(t.clientId)?.phone ?? "").includes(q) ||
      t.ticketNumber.toLowerCase().includes(q) ||
      t.siteLocation.toLowerCase().includes(q)
  );
  const filteredClients = clients.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.company.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.gstin.toLowerCase().includes(q)
  );

  const navItems: {
    id: CrmTab;
    label: string;
    icon: typeof Layers;
    badge?: number;
  }[] = [
    { id: "overview", label: "Dashboard", icon: Layers },
    { id: "leads", label: "Leads Pipeline", icon: Users, badge: leads.length },
    { id: "clients", label: "Clients", icon: Building2, badge: clients.length },
    { id: "quotes", label: "Quotation Builder", icon: Calculator, badge: quotations.length },
    { id: "orders", label: "Production Orders", icon: Truck, badge: orders.length },
    { id: "tickets", label: "AMC & Service", icon: Wrench, badge: openTickets },
    { id: "catalog", label: "All Products", icon: Cpu, badge: catalog.length },
  ];

  const activeNav = navItems.find((n) => n.id === tab) ?? navItems[0];

  const selectTab = (next: CrmTab) => {
    setTab(next);
    setSearch("");
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-t-surface text-t-text flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-t-border bg-t-card flex flex-col justify-between overflow-y-auto transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-t-border">
            <div>
              <p className="font-display text-sm font-bold tracking-tight">
                Mahalaxmi CRM
              </p>
              <p className="text-[11px] text-t-muted">LED Video Walls</p>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-t-muted hover:text-t-text"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Primary CRM Navigation */}
          <div className="px-3 py-4 space-y-1">
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-t-muted">
              Workspace
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-t-accent text-white shadow-sm"
                      : "text-t-muted hover:text-t-text hover:bg-t-surface"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-mono ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-t-surface text-t-muted border border-t-border"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Admin & Site Links */}
          <div className="px-3 pt-2 pb-4 space-y-1 border-t border-t-border/70">
            <p className="px-3 pt-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-t-muted">
              Admin Controls
            </p>
            <button
              type="button"
              onClick={() => selectTab("inquiries")}
              className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                tab === "inquiries"
                  ? "bg-t-accent text-white shadow-sm"
                  : "text-t-muted hover:text-t-text hover:bg-t-surface"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="h-4 w-4" />
                Website Inquiries &amp; Theme
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-mono ${
                  tab === "inquiries"
                    ? "bg-white/20 text-white"
                    : "bg-t-surface text-t-muted border border-t-border"
                }`}
              >
                {inquiries.length}
              </span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium text-t-muted hover:text-t-text hover:bg-t-surface transition"
            >
              <span className="flex items-center gap-2.5">
                <ExternalLink className="h-4 w-4" />
                View Live Website
              </span>
            </Link>
          </div>
        </div>

        {/* Bottom Logout */}
        <div className="p-3 border-t border-t-border">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-t-border bg-t-surface px-3 py-2 text-xs font-semibold text-t-muted hover:text-red-400 hover:border-red-400/50 transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout Admin
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col lg:pl-64">
        {/* Clean Top Header */}
        <header className="sticky top-0 z-30 border-b border-t-border bg-t-surface/90 backdrop-blur px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-t-border p-2 text-t-text"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-base sm:text-lg font-bold tracking-tight">
                {tab === "inquiries" ? "Website Inquiries & Theme" : activeNav.label}
              </h1>
              <p className="text-[11px] text-t-muted">
                Nagpur HO • Ahmedabad Unit • Karnataka Branch
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {tab !== "overview" && tab !== "quotes" && tab !== "catalog" && (
              <div className="relative hidden sm:block">
                <Search className="h-3.5 w-3.5 text-t-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="w-52 rounded-lg border border-t-border bg-t-card pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-t-accent"
                />
              </div>
            )}
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-t-border bg-t-card px-3 py-1.5 text-xs font-medium hover:border-t-accent transition cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-8 w-full space-y-6">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-400">
              {error}
            </div>
          )}

          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <button
                  onClick={() => selectTab("leads")}
                  className="text-left rounded-2xl border border-t-border bg-t-card p-5 hover:border-t-accent transition cursor-pointer"
                >
                  <p className="text-xs text-t-muted">Active Pipeline Value</p>
                  <p className="mt-2 text-2xl font-bold font-mono">{INR(pipelineValue)}</p>
                  <p className="mt-1 text-[11px] text-t-accent">{leads.length} total leads →</p>
                </button>
                <button
                  onClick={() => selectTab("quotes")}
                  className="text-left rounded-2xl border border-t-border bg-t-card p-5 hover:border-t-accent transition cursor-pointer"
                >
                  <p className="text-xs text-t-muted">Quotations Generated</p>
                  <p className="mt-2 text-2xl font-bold font-mono">{quotations.length}</p>
                  <p className="mt-1 text-[11px] text-t-accent">
                    {INR(quotations.reduce((a, q) => a + q.totalAmount, 0))} quoted →
                  </p>
                </button>
                <button
                  onClick={() => selectTab("orders")}
                  className="text-left rounded-2xl border border-t-border bg-t-card p-5 hover:border-t-accent transition cursor-pointer"
                >
                  <p className="text-xs text-t-muted">Production Orders</p>
                  <p className="mt-2 text-2xl font-bold font-mono">{orders.length}</p>
                  <p className="mt-1 text-[11px] text-t-accent">
                    {INR(activeOrdersValue)} order book →
                  </p>
                </button>
                <button
                  onClick={() => selectTab("tickets")}
                  className="text-left rounded-2xl border border-t-border bg-t-card p-5 hover:border-t-accent transition cursor-pointer"
                >
                  <p className="text-xs text-t-muted">Open AMC / Service</p>
                  <p className="mt-2 text-2xl font-bold font-mono">{openTickets}</p>
                  <p className="mt-1 text-[11px] text-t-accent">
                    {tickets.length} total logged →
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-t-border bg-t-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold flex items-center gap-2">
                      <ClipboardList className="h-4 w-4 text-t-accent" />
                      Recent Leads
                    </h2>
                    <button
                      onClick={() => {
                        selectTab("leads");
                        setShowLeadForm(true);
                      }}
                      className="text-xs font-semibold text-t-accent hover:underline cursor-pointer"
                    >
                      + Add Lead
                    </button>
                  </div>
                  {leads.slice(0, 5).map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center justify-between rounded-xl border border-t-border/60 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold">{l.clientName}</p>
                        <p className="text-t-muted">
                          {l.company || l.city || "India"} • {l.requirement || "LED Inquiry"}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                            STAGE_BADGE[l.stage] ?? "bg-t-surface text-t-muted border-t-border"
                          }`}
                        >
                          {l.stage}
                        </span>
                        <p className="mt-1 font-mono text-[11px]">{INR(l.estimatedValue)}</p>
                      </div>
                    </div>
                  ))}
                  {leads.length === 0 && (
                    <p className="text-xs text-t-muted py-4">
                      No leads yet. Click &quot;+ Add Lead&quot; to add your first prospect.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-t-border bg-t-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold flex items-center gap-2">
                      <FileText className="h-4 w-4 text-t-accent" />
                      Recent Quotations
                    </h2>
                    <button
                      onClick={() => selectTab("quotes")}
                      className="text-xs font-semibold text-t-accent hover:underline cursor-pointer"
                    >
                      Open Calculator →
                    </button>
                  </div>
                  {quotations.slice(0, 5).map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between rounded-xl border border-t-border/60 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold">
                          {q.quoteNumber} — {q.clientName}
                        </p>
                        <p className="text-t-muted">
                          {q.productName} ({q.widthFt}×{q.heightFt} ft = {q.areaSqFt} sq.ft)
                        </p>
                      </div>
                      <div className="text-right font-mono font-bold">{INR(q.totalAmount)}</div>
                    </div>
                  ))}
                  {quotations.length === 0 && (
                    <p className="text-xs text-t-muted py-4">
                      No quotations yet. Open Quotation Builder to calculate &amp; save one.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* LEADS PIPELINE */}
          {tab === "leads" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-t-muted">
                  Showing {filteredLeads.length} of {leads.length} leads
                </p>
                <button
                  onClick={() => {
                    setLeadForm((f) => ({ ...f, stage: "new" }));
                    setShowLeadForm(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-t-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New Lead
                </button>
              </div>

              {/* TRELLO KANBAN BOARD */}
              <div className="w-full min-w-0 overflow-x-auto pb-4">
                <div className="flex gap-4 items-start w-max min-w-full">
                {LEAD_STAGES.map((stage) => {
                  const colLeads = filteredLeads.filter((l) => l.stage === stage);
                  const colValue = colLeads.reduce((s, l) => s + l.estimatedValue, 0);
                  return (
                    <div
                      key={stage}
                      className="w-72 shrink-0 rounded-2xl border border-t-border bg-t-card/70 p-3 space-y-3"
                    >
                      <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                              STAGE_BADGE[stage] ?? "bg-t-surface text-t-muted border-t-border"
                            }`}
                          >
                            {stage}
                          </span>
                          <span className="text-xs font-mono text-t-muted">
                            {colLeads.length}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono font-semibold text-t-muted">
                          {INR(colValue)}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {colLeads.map((l) => (
                          <div
                            key={l.id}
                            onClick={() => openLeadModal(l)}
                            className="rounded-xl border border-t-border bg-t-surface p-3 space-y-2 cursor-pointer hover:border-t-accent transition group shadow-xs"
                          >
                            {l.photoUrl && (
                              <div className="h-24 w-full rounded-lg overflow-hidden border border-t-border/70">
                                <img
                                  src={l.photoUrl}
                                  alt={l.clientName}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-xs text-t-text group-hover:text-t-accent transition-colors">
                                {l.clientName}
                              </p>
                              {l.company && (
                                <p className="text-[11px] text-t-muted truncate">{l.company}</p>
                              )}
                            </div>
                            <p className="text-[11px] text-t-muted line-clamp-2">
                              {l.requirement || "LED Video Wall Inquiry"}
                            </p>
                            <div className="flex items-center justify-between pt-2 border-t border-t-border/60 text-[11px]">
                              <span className="font-mono font-bold text-t-text">
                                {INR(l.estimatedValue)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-t-muted">
                                <MessageSquare className="h-3 w-3" />
                                {l.city || l.branch.split(" ")[0]}
                              </span>
                            </div>
                          </div>
                        ))}
                        {colLeads.length === 0 && (
                          <div className="rounded-xl border border-dashed border-t-border/70 py-6 text-center text-[11px] text-t-muted">
                            No leads
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setLeadForm((f) => ({ ...f, stage }));
                          setShowLeadForm(true);
                        }}
                        className="w-full flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-t-muted hover:text-t-text hover:bg-t-surface transition cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add a lead
                      </button>
                    </div>
                  );
                })}
                </div>
              </div>

              {/* ADD NEW LEAD SLIDE-OVER DRAWER */}
              {showLeadForm && (
                <div
                  onClick={() => setShowLeadForm(false)}
                  className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
                >
                  <form
                    onSubmit={handleCreateLead}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md bg-t-card border-l border-t-border h-full overflow-y-auto p-6 space-y-4 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-t-border pb-4">
                      <div>
                        <h2 className="text-base font-bold">Add New Lead</h2>
                        <p className="text-[11px] text-t-muted">
                          Create a prospect card on the Trello pipeline
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowLeadForm(false)}
                        className="p-1.5 rounded-lg text-t-muted hover:text-t-text cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <input
                        required
                        placeholder="Client Name *"
                        value={leadForm.clientName}
                        onChange={(e) => setLeadForm({ ...leadForm, clientName: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <input
                        placeholder="Company / Organization"
                        value={leadForm.company}
                        onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          required
                          placeholder="Phone *"
                          value={leadForm.phone}
                          onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        />
                        <input
                          placeholder="City"
                          value={leadForm.city}
                          onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <select
                          value={leadForm.stage}
                          onChange={(e) =>
                            setLeadForm({ ...leadForm, stage: e.target.value as LeadStage })
                          }
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5 uppercase font-semibold"
                        >
                          {LEAD_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <select
                          value={leadForm.branch}
                          onChange={(e) => setLeadForm({ ...leadForm, branch: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        >
                          {BRANCH_LOCATIONS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea
                        rows={3}
                        placeholder="Screen Requirement (e.g. 20x10 ft P6 Outdoor)"
                        value={leadForm.requirement}
                        onChange={(e) => setLeadForm({ ...leadForm, requirement: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="number"
                          placeholder="Est. Value (₹)"
                          value={leadForm.estimatedValue}
                          onChange={(e) =>
                            setLeadForm({ ...leadForm, estimatedValue: e.target.value })
                          }
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5 font-mono"
                        />
                        <input
                          type="date"
                          value={leadForm.followUpDate}
                          onChange={(e) =>
                            setLeadForm({ ...leadForm, followUpDate: e.target.value })
                          }
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        />
                      </div>
                      <label className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-t-border bg-t-surface px-3 py-3 text-xs text-t-muted hover:border-t-accent cursor-pointer">
                        <ImagePlus className="h-4 w-4" />
                        {uploading ? "Uploading..." : leadPhoto ? "Site Photo Uploaded ✓" : "Upload Site Survey Photo"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) uploadPhoto(f, "leads", setLeadPhoto);
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex gap-2 pt-3 border-t border-t-border">
                      <button
                        type="button"
                        onClick={() => setShowLeadForm(false)}
                        className="rounded-lg border border-t-border px-4 py-2.5 text-xs font-semibold hover:border-t-accent cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving || uploading}
                        className="flex-1 rounded-lg bg-t-accent py-2.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        {saving ? "Saving..." : "Save Lead"}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* CLIENTS DIRECTORY */}
          {tab === "clients" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-t-muted">
                  Showing {filteredClients.length} of {clients.length} active clients
                </p>
                <button
                  onClick={() => openClientDrawer()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-t-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Client
                </button>
              </div>

              <div className="rounded-2xl border border-t-border bg-t-card overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-t-border text-[10px] font-bold uppercase tracking-wider text-t-muted">
                      <th className="py-3.5 px-4">Client &amp; Company</th>
                      <th className="py-3.5 px-4">Contact</th>
                      <th className="py-3.5 px-4">City &amp; Branch</th>
                      <th className="py-3.5 px-4">GSTIN</th>
                      <th className="py-3.5 px-4">History</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-t-border/60">
                    {filteredClients.map((c) => (
                      <tr key={c.id} className="hover:bg-t-surface/60 transition">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-t-text">{c.name}</p>
                          <p className="text-[11px] text-t-muted">{c.company || "Individual"}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono">
                          <p>{c.phone}</p>
                          {c.email && <p className="text-[11px] text-t-muted">{c.email}</p>}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium">{c.city || "India"}</p>
                          <p className="text-[11px] text-t-muted">{c.branch}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-t-muted">
                          {c.gstin || "—"}
                        </td>
                        <td className="py-3.5 px-4">
                          {(() => {
                            const h = clientHistory(c.id);
                            return (
                              <button
                                type="button"
                                onClick={() => setHistoryClientId(c.id)}
                                className="text-left text-[11px] leading-relaxed hover:text-t-accent cursor-pointer"
                                title="View everything sent to this client"
                              >
                                <span className="font-semibold">{h.quotations.length}</span> Quotes •{" "}
                                <span className="font-semibold">{h.orders.length}</span> Orders •{" "}
                                <span className="font-semibold">{h.tickets.length}</span> Tickets
                              </button>
                            );
                          })()}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openClientDrawer(c)}
                              className="inline-flex items-center gap-1 rounded-lg border border-t-border bg-t-surface px-2.5 py-1 text-[11px] font-medium hover:border-t-accent cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                selectTab("quotes");
                                openQuoteDrawer();
                                setQuoteForm((q) => ({ ...q, clientId: c.id }));
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-t-accent/40 bg-t-accent/10 px-2.5 py-1 text-[11px] font-semibold text-t-accent hover:bg-t-accent hover:text-white transition cursor-pointer"
                            >
                              Quote →
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOrderForm((o) => ({
                                  ...o,
                                  clientId: c.id,
                                  city: c.city,
                                  branch: c.branch,
                                }));
                                setOrderError("");
                                selectTab("orders");
                                setShowOrderForm(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-t-border bg-t-surface px-2.5 py-1 text-[11px] font-medium hover:border-t-accent cursor-pointer"
                            >
                              Order →
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClient(c)}
                              className="p-1.5 rounded-lg border border-t-border text-t-muted hover:text-red-400 hover:border-red-400/50 cursor-pointer"
                              title="Delete client"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredClients.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-t-muted">
                          No clients yet. Click &quot;+ Add Client&quot; or convert a Lead from the Leads Pipeline!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* QUOTATIONS TABLE + SLIDE-OVER DRAWER */}
          {tab === "quotes" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-t-muted">
                  {quotations.length} quotations • Manage, edit &amp; share public PDF links
                </p>
                <button
                  onClick={() => openQuoteDrawer()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-t-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Quotation
                </button>
              </div>

              <div className="rounded-2xl border border-t-border bg-t-card overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-t-border text-[10px] font-bold uppercase tracking-wider text-t-muted">
                      <th className="py-3.5 px-4">Quote No.</th>
                      <th className="py-3.5 px-4">Client</th>
                      <th className="py-3.5 px-4">LED Products &amp; Size</th>
                      <th className="py-3.5 px-4 text-right">Total (incl. GST)</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-t-border/60">
                    {quotations.map((q) => {
                      const itemsCount = q.items?.length || 1;
                      return (
                        <tr key={q.id} className="hover:bg-t-surface/60 transition">
                          <td className="py-3.5 px-4 font-mono text-t-accent font-semibold whitespace-nowrap">
                            {q.quoteNumber}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-t-text">{q.clientName}</p>
                            <p className="text-[11px] text-t-muted font-mono">
                              {[q.phone, q.company].filter(Boolean).join(" • ") || "—"}
                            </p>
                            {!q.clientId && (
                              <span className="text-[10px] text-amber-400" title="Edit this quote and select a client to link it">
                                Not linked to a client
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-t-text">{q.productName}</p>
                            <p className="text-[11px] text-t-muted">
                              {itemsCount} {itemsCount === 1 ? "item" : "items"} • {q.areaSqFt} sq.ft total
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold whitespace-nowrap">
                            {INR(q.totalAmount)}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="inline-block rounded-full border border-t-border bg-t-surface px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                              {q.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openQuoteDrawer(q)}
                                className="inline-flex items-center gap-1 rounded-lg border border-t-border bg-t-surface px-2.5 py-1 text-[11px] font-medium hover:border-t-accent cursor-pointer"
                                title="Edit quotation"
                              >
                                <Pencil className="h-3 w-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => copyQuoteLink(q.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-t-border bg-t-surface px-2.5 py-1 text-[11px] font-medium hover:border-t-accent cursor-pointer"
                                title="Copy public link"
                              >
                                {copiedQuoteId === q.id ? (
                                  <Check className="h-3 w-3 text-emerald-400" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                                {copiedQuoteId === q.id ? "Copied" : "Link"}
                              </button>
                              <Link
                                href={`/quote/${q.id}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 rounded-lg border border-t-border bg-t-surface px-2.5 py-1 text-[11px] font-medium hover:border-t-accent"
                                title="Open public PDF view"
                              >
                                <ExternalLink className="h-3 w-3" />
                                PDF
                              </Link>
                              <a
                                href={`https://wa.me/${q.phone ? q.phone.replace(/\D/g, "") : ""}?text=${encodeURIComponent(
                                  `Hello ${q.clientName}, please view your Mahalaxmi LED Video Wall Quotation (${q.quoteNumber}) — Total: ${INR(q.totalAmount)}: ${typeof window !== "undefined" ? window.location.origin : ""}/quote/${q.id}`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-600/30"
                              >
                                WA
                              </a>
                              <button
                                type="button"
                                onClick={() => handleDeleteQuote(q.id)}
                                className="p-1.5 rounded-lg border border-t-border text-t-muted hover:text-red-400 hover:border-red-400/50 cursor-pointer"
                                title="Delete quotation"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {quotations.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-t-muted">
                          No quotations yet. Click &quot;+ Create Quotation&quot; to build your first multi-product quote.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CREATE / EDIT QUOTATION SLIDE-OVER DRAWER */}
          {quoteDrawerOpen && (
            <div
              onClick={() => setQuoteDrawerOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
            >
              <form
                onSubmit={handleSaveQuote}
                onClick={(e) => e.stopPropagation()}
                className="w-[96vw] max-w-7xl bg-t-card border-l border-t-border h-full flex flex-col shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-t-border px-6 py-4 shrink-0 bg-t-card">
                  <div>
                    <h2 className="text-base font-bold flex items-center gap-2">
                      <Calculator className="h-4 w-4 text-t-accent" />
                      {editingQuoteId ? "Edit Quotation" : "Create Multi-Product Quotation"}
                    </h2>
                    <p className="text-[11px] text-t-muted">
                      Add one or multiple LED displays on the left — see live client PDF preview on the right
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuoteDrawerOpen(false)}
                    className="p-2 rounded-lg text-t-muted hover:text-t-text hover:bg-t-surface cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-t-border">
                  {/* LEFT: FORM CONTROLS */}
                  <div className="lg:col-span-6 p-6 space-y-5 overflow-y-auto">

                {/* Client Details */}
                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-t-muted">
                    Client Details
                  </p>
                  {quoteError && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-400">
                      {quoteError}
                    </div>
                  )}
                  {quoteForm.legacyClientName && !quoteForm.clientId && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-400">
                      This old quote was saved for &quot;{quoteForm.legacyClientName}&quot; before the client
                      link existed. Select the matching client (or add a new one) to save it.
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <ClientSelect
                      required
                      clients={clients}
                      value={quoteForm.clientId}
                      onChange={(c) =>
                        setQuoteForm({ ...quoteForm, clientId: c?.id ?? "", legacyClientName: c ? "" : quoteForm.legacyClientName })
                      }
                      onCreateNew={(name) =>
                        openClientDrawer(undefined, "quote", name || quoteForm.legacyClientName)
                      }
                    />
                    <select
                      value={quoteForm.status}
                      onChange={(e) =>
                        setQuoteForm({
                          ...quoteForm,
                          status: e.target.value as CrmQuotation["status"],
                        })
                      }
                      className="rounded-lg border border-t-border bg-t-surface px-3 py-2 text-xs uppercase"
                    >
                      <option value="draft">Draft</option>
                      <option value="sent">Sent</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                {/* Multi-Product Line Items */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-t-muted">
                      LED Display Products ({quoteItems.length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setQuoteItems((prev) => [
                          ...prev,
                          {
                            productId: catalog[0]?.id ?? "outdoor-p6-kinglight",
                            widthFt: "10",
                            heightFt: "6",
                            qty: "1",
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-t-accent/40 bg-t-accent/10 px-2.5 py-1 text-[11px] font-semibold text-t-accent hover:bg-t-accent hover:text-white transition cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      Add LED Product
                    </button>
                  </div>

                  <div className="space-y-3">
                    {quoteItems.map((row, idx) => {
                      const comp = quoteCalc.computedItems[idx];
                      return (
                        <div
                          key={idx}
                          className="rounded-xl border border-t-border bg-t-surface p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-t-accent">
                              Screen #{idx + 1}
                            </span>
                            {quoteItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setQuoteItems((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="text-[11px] text-red-400 hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <select
                            value={row.productId}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQuoteItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, productId: val } : it))
                              );
                            }}
                            className="w-full rounded-lg border border-t-border bg-t-card px-3 py-2 text-xs"
                          >
                            {catalog.map((c) => (
                              <option key={c.id} value={c.id}>
                                [{c.environment}] {c.name} — {INR(c.ratePerSqFt)}/sq.ft
                              </option>
                            ))}
                          </select>

                          {comp?.prod && (
                            <div className="flex items-center gap-2.5 text-[11px] text-t-muted">
                              {comp.prod.photoUrl && (
                                <img
                                  src={comp.prod.photoUrl}
                                  alt={comp.prod.name}
                                  className="h-9 w-14 rounded object-cover border border-t-border shrink-0"
                                />
                              )}
                              <span className="truncate">
                                {comp.prod.pitchLabel} • {comp.prod.lampBrand} •{" "}
                                {comp.prod.brightnessNits} Nits
                              </span>
                            </div>
                          )}

                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[10px] text-t-muted mb-1">Width (ft)</label>
                              <input
                                type="number"
                                min="1"
                                step="0.5"
                                value={row.widthFt}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setQuoteItems((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, widthFt: val } : it))
                                  );
                                }}
                                className="w-full rounded-lg border border-t-border bg-t-card px-2.5 py-1.5 text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-t-muted mb-1">Height (ft)</label>
                              <input
                                type="number"
                                min="1"
                                step="0.5"
                                value={row.heightFt}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setQuoteItems((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, heightFt: val } : it))
                                  );
                                }}
                                className="w-full rounded-lg border border-t-border bg-t-card px-2.5 py-1.5 text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-t-muted mb-1">Qty</label>
                              <input
                                type="number"
                                min="1"
                                value={row.qty}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setQuoteItems((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, qty: val } : it))
                                  );
                                }}
                                className="w-full rounded-lg border border-t-border bg-t-card px-2.5 py-1.5 text-xs font-mono"
                              />
                            </div>
                          </div>

                          <div className="flex justify-between text-[11px] pt-1 text-t-muted">
                            <span>Area: {comp?.areaSqFt ?? 0} sq.ft</span>
                            <span className="font-mono font-semibold text-t-text">
                              {INR(comp?.amount ?? 0)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Extra Costs */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Processor (₹)</label>
                    <input
                      type="number"
                      value={quoteForm.processorCost}
                      onChange={(e) => setQuoteForm({ ...quoteForm, processorCost: e.target.value })}
                      className="w-full rounded-lg border border-t-border bg-t-surface px-2.5 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Structure (₹)</label>
                    <input
                      type="number"
                      value={quoteForm.structureCost}
                      onChange={(e) => setQuoteForm({ ...quoteForm, structureCost: e.target.value })}
                      className="w-full rounded-lg border border-t-border bg-t-surface px-2.5 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Install (₹)</label>
                    <input
                      type="number"
                      value={quoteForm.installationCost}
                      onChange={(e) =>
                        setQuoteForm({ ...quoteForm, installationCost: e.target.value })
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-2.5 py-2 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Totals */}
                <div className="rounded-xl border border-t-border bg-t-surface p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between text-t-muted">
                    <span>Total Display Area</span>
                    <span className="font-mono text-t-text">{quoteCalc.totalArea} sq.ft</span>
                  </div>
                  <div className="flex justify-between text-t-muted">
                    <span>LED Screens Cost</span>
                    <span className="font-mono text-t-text">{INR(quoteCalc.screenCost)}</span>
                  </div>
                  <div className="flex justify-between text-t-muted">
                    <span>Subtotal + 18% GST</span>
                    <span className="font-mono text-t-text">
                      {INR(quoteCalc.subtotal)} + {INR(quoteCalc.gstAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-t-border font-bold text-sm">
                    <span>Grand Total</span>
                    <span className="font-mono text-t-accent">{INR(quoteCalc.totalAmount)}</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setQuoteDrawerOpen(false)}
                    className="rounded-lg border border-t-border px-4 py-2.5 text-xs font-semibold hover:border-t-accent cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 rounded-lg bg-t-accent py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                  >
                    {saving
                      ? "Saving..."
                      : editingQuoteId
                      ? "Update Quotation"
                      : "Save Quotation"}
                  </button>
                </div>
                  </div>

                  {/* RIGHT: LIVE CLIENT QUOTATION PREVIEW */}
                  <div className="lg:col-span-6 p-6 bg-t-surface/60 overflow-y-auto">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-t-muted">
                        Live Client Quotation Preview
                      </span>
                      <span className="text-[10px] font-mono text-t-accent">
                        {quoteCalc.computedItems.length} {quoteCalc.computedItems.length === 1 ? "Screen" : "Screens"} • {quoteCalc.totalArea} sq.ft
                      </span>
                    </div>

                    <div className="rounded-xl bg-white text-zinc-900 border border-zinc-200 shadow-lg overflow-hidden">
                      <div className="h-1 w-full bg-gradient-to-r from-amber-600 via-amber-400 to-amber-700" />
                      <div className="p-5 space-y-4">
                        <div className="flex items-start justify-between gap-4 pb-3 border-b border-zinc-200">
                          <div className="flex items-center gap-2.5">
                            <img
                              src="/images/logo.png"
                              alt="Mahalaxmi"
                              className="h-9 w-12 rounded-lg bg-black object-contain p-0.5 shrink-0"
                            />
                            <div>
                              <p className="text-xs font-bold text-zinc-900">
                                Mahalaxmi Visuals Private Limited
                              </p>
                              <p className="text-[10px] text-amber-700 font-medium">
                                Mahalaxmi LED Video Walls • Nagpur
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-light tracking-[0.14em] uppercase text-zinc-900">
                              QUOTATION
                            </p>
                            <p className="text-[10px] text-zinc-500 uppercase font-mono">
                              {quoteForm.status}
                            </p>
                          </div>
                        </div>

                        <div className="flex justify-between gap-2 text-xs pb-3 border-b border-zinc-200">
                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-amber-700">
                              Prepared For
                            </p>
                            <p className="font-bold text-zinc-900">
                              {quoteClient?.name || "Select a client"}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {quoteClient
                                ? [quoteClient.company, quoteClient.phone].filter(Boolean).join(" • ")
                                : "Company / Phone"}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-amber-700">
                              Total Area
                            </p>
                            <p className="font-mono font-bold text-zinc-900">
                              {quoteCalc.totalArea} sq.ft
                            </p>
                          </div>
                        </div>

                        {/* Preview Products */}
                        <div className="space-y-2">
                          {quoteCalc.computedItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 flex items-center gap-3"
                            >
                              {item.prod?.photoUrl && (
                                <img
                                  src={item.prod.photoUrl}
                                  alt={item.productName}
                                  className="h-12 w-16 rounded object-cover border border-zinc-200 shrink-0 bg-black"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold text-zinc-900 truncate">
                                  {item.productName}
                                </p>
                                <p className="text-[10px] text-zinc-500">
                                  {item.widthFt}×{item.heightFt} ft (Qty: {item.qty}) = {item.areaSqFt} sq.ft
                                  {item.prod ? ` • ${item.prod.pitchLabel} • ${item.prod.lampBrand}` : ""}
                                </p>
                              </div>
                              <div className="text-right font-mono text-xs font-bold text-zinc-900 shrink-0">
                                {INR(item.amount)}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Preview Pricing Breakdown */}
                        <div className="pt-3 border-t border-zinc-200 space-y-1 text-[11px]">
                          {Number(quoteForm.processorCost) > 0 && (
                            <div className="flex justify-between text-zinc-600">
                              <span>Video Processor &amp; Sending Card</span>
                              <span className="font-mono">{INR(Number(quoteForm.processorCost))}</span>
                            </div>
                          )}
                          {Number(quoteForm.structureCost) > 0 && (
                            <div className="flex justify-between text-zinc-600">
                              <span>MS / Fabrication Structure</span>
                              <span className="font-mono">{INR(Number(quoteForm.structureCost))}</span>
                            </div>
                          )}
                          {Number(quoteForm.installationCost) > 0 && (
                            <div className="flex justify-between text-zinc-600">
                              <span>Installation &amp; Commissioning</span>
                              <span className="font-mono">{INR(Number(quoteForm.installationCost))}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-zinc-600 pt-1">
                            <span>Subtotal</span>
                            <span className="font-mono font-semibold text-zinc-900">
                              {INR(quoteCalc.subtotal)}
                            </span>
                          </div>
                          <div className="flex justify-between text-zinc-600">
                            <span>GST (18%)</span>
                            <span className="font-mono font-semibold text-zinc-900">
                              {INR(quoteCalc.gstAmount)}
                            </span>
                          </div>
                          <div className="flex justify-between items-baseline pt-2 border-t border-zinc-300">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                              Grand Total
                            </span>
                            <span className="font-mono text-lg font-extrabold text-zinc-900">
                              {INR(quoteCalc.totalAmount)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* PRODUCTION ORDERS */}
          {tab === "orders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-t-muted">
                  Showing {filteredOrders.length} of {orders.length} production orders
                </p>
                <button
                  onClick={() => {
                    setOrderError("");
                    setShowOrderForm(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-t-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Production Order
                </button>
              </div>

              <div className="rounded-2xl border border-t-border bg-t-card overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-t-border text-[10px] font-bold uppercase tracking-wider text-t-muted">
                      <th className="py-3.5 px-4">Order No.</th>
                      <th className="py-3.5 px-4">Client</th>
                      <th className="py-3.5 px-4">Screen Spec &amp; Branch</th>
                      <th className="py-3.5 px-4 text-right">Amount / Paid</th>
                      <th className="py-3.5 px-4 text-right">Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-t-border/60">
                    {filteredOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-t-surface/60 transition">
                        <td className="py-3.5 px-4 font-mono text-t-accent font-semibold whitespace-nowrap">
                          {o.orderNumber}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            {o.photoUrl && (
                              <a
                                href={o.photoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="h-9 w-9 rounded-lg overflow-hidden border border-t-border shrink-0"
                              >
                                <img src={o.photoUrl} alt={o.clientName} className="h-full w-full object-cover" />
                              </a>
                            )}
                            <div>
                              <p className="font-bold text-t-text">{o.clientName}</p>
                              <p className="text-[11px] text-t-muted font-mono">
                                {[o.phone, o.city || "India"].filter(Boolean).join(" • ")}
                              </p>
                              {!o.clientId && (
                                <span className="text-[10px] text-amber-400">Not linked to a client</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-t-text">{o.screenSpec}</p>
                          <p className="text-[11px] text-t-muted">{o.branch}</p>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap">
                          <p className="font-bold">{INR(o.totalAmount)}</p>
                          <p className="text-[11px] text-emerald-400">Paid: {INR(o.paidAmount)}</p>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <select
                            value={o.stage}
                            onChange={(e) => handleOrderStage(o.id, e.target.value as OrderStage)}
                            className="rounded-lg border border-t-border bg-t-surface px-2.5 py-1.5 text-xs uppercase font-medium"
                          >
                            {ORDER_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st.replace("_", " ")}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                    {filteredOrders.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-xs text-t-muted">
                          No production orders yet. Click &quot;+ New Production Order&quot; to create one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {showOrderForm && (
                <div
                  onClick={() => setShowOrderForm(false)}
                  className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
                >
                  <form
                    onSubmit={handleCreateOrder}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md bg-t-card border-l border-t-border h-full overflow-y-auto p-6 space-y-4 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-t-border pb-4">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          <Truck className="h-4 w-4 text-t-accent" />
                          New Production Order
                        </h2>
                        <p className="text-[11px] text-t-muted">
                          Assign manufacturing &amp; delivery across branches
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowOrderForm(false)}
                        className="p-1.5 rounded-lg text-t-muted hover:text-t-text cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      {orderError && (
                        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-400">
                          {orderError}
                        </div>
                      )}
                      <ClientSelect
                        required
                        clients={clients}
                        value={orderForm.clientId}
                        onChange={(c) =>
                          setOrderForm({
                            ...orderForm,
                            clientId: c?.id ?? "",
                            city: c?.city || orderForm.city,
                            branch: c?.branch || orderForm.branch,
                          })
                        }
                        onCreateNew={(name) => openClientDrawer(undefined, "order", name)}
                      />
                      <input
                        required
                        placeholder="Screen Spec * (e.g. 20x10 ft P6)"
                        value={orderForm.screenSpec}
                        onChange={(e) => setOrderForm({ ...orderForm, screenSpec: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          placeholder="City"
                          value={orderForm.city}
                          onChange={(e) => setOrderForm({ ...orderForm, city: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        />
                        <select
                          value={orderForm.branch}
                          onChange={(e) => setOrderForm({ ...orderForm, branch: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        >
                          {BRANCH_LOCATIONS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="number"
                          placeholder="Total Amount (₹)"
                          value={orderForm.totalAmount}
                          onChange={(e) => setOrderForm({ ...orderForm, totalAmount: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5 font-mono"
                        />
                        <input
                          type="number"
                          placeholder="Advance Paid (₹)"
                          value={orderForm.paidAmount}
                          onChange={(e) => setOrderForm({ ...orderForm, paidAmount: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5 font-mono"
                        />
                      </div>
                      <label className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-t-border bg-t-surface px-3 py-3 text-xs text-t-muted hover:border-t-accent cursor-pointer">
                        <ImagePlus className="h-4 w-4" />
                        {uploading ? "Uploading..." : orderPhoto ? "Install Photo Uploaded ✓" : "Upload Site / Install Photo"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) uploadPhoto(f, "orders", setOrderPhoto);
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex gap-2 pt-3 border-t border-t-border">
                      <button
                        type="button"
                        onClick={() => setShowOrderForm(false)}
                        className="rounded-lg border border-t-border px-4 py-2.5 text-xs font-semibold hover:border-t-accent cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving || uploading}
                        className="flex-1 rounded-lg bg-t-accent py-2.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        {saving ? "Creating..." : "Create Order"}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* AMC & SERVICE TICKETS */}
          {tab === "tickets" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-t-muted">
                  {openTickets} open • {filteredTickets.length} total tickets
                </p>
                <button
                  onClick={() => {
                    setTicketError("");
                    setShowTicketForm(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-t-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Log Service Ticket
                </button>
              </div>

              <div className="rounded-2xl border border-t-border bg-t-card overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-t-border text-[10px] font-bold uppercase tracking-wider text-t-muted">
                      <th className="py-3.5 px-4">Ticket No.</th>
                      <th className="py-3.5 px-4">Client &amp; Site</th>
                      <th className="py-3.5 px-4">Issue &amp; Model</th>
                      <th className="py-3.5 px-4 text-center">Priority</th>
                      <th className="py-3.5 px-4">Engineer</th>
                      <th className="py-3.5 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-t-border/60">
                    {filteredTickets.map((t) => (
                      <tr key={t.id} className="hover:bg-t-surface/60 transition">
                        <td className="py-3.5 px-4 font-mono text-t-accent font-semibold whitespace-nowrap">
                          {t.ticketNumber}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            {t.photoUrl && (
                              <a
                                href={t.photoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="h-9 w-9 rounded-lg overflow-hidden border border-t-border shrink-0"
                              >
                                <img src={t.photoUrl} alt={t.clientName} className="h-full w-full object-cover" />
                              </a>
                            )}
                            <div>
                              <p className="font-bold text-t-text">{t.clientName}</p>
                              <p className="text-[11px] text-t-muted">
                                {[clientById.get(t.clientId)?.phone, t.siteLocation || "On-site"]
                                  .filter(Boolean)
                                  .join(" • ")}
                              </p>
                              {!t.clientId && (
                                <span className="text-[10px] text-amber-400">Not linked to a client</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-t-text">{t.issueType}</p>
                          <p className="text-[11px] text-t-muted">{t.screenModel || "LED Wall"}</p>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block rounded-full border border-t-border bg-t-surface px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                            {t.priority}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-t-muted">{t.assignedEngineer || "—"}</td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <select
                              value={t.status}
                              onChange={(e) => handleTicketStatus(t.id, e.target.value as TicketStatus)}
                              className="rounded-lg border border-t-border bg-t-surface px-2.5 py-1.5 text-xs uppercase font-medium"
                            >
                              <option value="open">open</option>
                              <option value="in_progress">in progress</option>
                              <option value="resolved">resolved</option>
                            </select>
                            {t.status === "resolved" && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredTickets.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-t-muted">
                          No service or AMC tickets logged. Click &quot;+ Log Service Ticket&quot; to add one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {showTicketForm && (
                <div
                  onClick={() => setShowTicketForm(false)}
                  className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
                >
                  <form
                    onSubmit={handleCreateTicket}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md bg-t-card border-l border-t-border h-full overflow-y-auto p-6 space-y-4 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-t-border pb-4">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          <Wrench className="h-4 w-4 text-t-accent" />
                          Log AMC / Service Ticket
                        </h2>
                        <p className="text-[11px] text-t-muted">
                          Track module repairs, Novastar calibration &amp; AMC visits
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowTicketForm(false)}
                        className="p-1.5 rounded-lg text-t-muted hover:text-t-text cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      {ticketError && (
                        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-400">
                          {ticketError}
                        </div>
                      )}
                      <ClientSelect
                        required
                        clients={clients}
                        value={ticketForm.clientId}
                        onChange={(c) =>
                          setTicketForm({
                            ...ticketForm,
                            clientId: c?.id ?? "",
                            siteLocation:
                              ticketForm.siteLocation ||
                              (c ? [c.address, c.city].filter(Boolean).join(", ") : ""),
                          })
                        }
                        onCreateNew={(name) => openClientDrawer(undefined, "ticket", name)}
                      />
                      <input
                        placeholder="Site Location"
                        value={ticketForm.siteLocation}
                        onChange={(e) => setTicketForm({ ...ticketForm, siteLocation: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <input
                        placeholder="Screen Model (e.g. P6 Outdoor 20x10)"
                        value={ticketForm.screenModel}
                        onChange={(e) => setTicketForm({ ...ticketForm, screenModel: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <select
                          value={ticketForm.issueType}
                          onChange={(e) =>
                            setTicketForm({
                              ...ticketForm,
                              issueType: e.target.value as CrmTicket["issueType"],
                            })
                          }
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        >
                          <option>AMC Visit</option>
                          <option>Module Repair</option>
                          <option>Power Supply</option>
                          <option>Controller / Novastar</option>
                        </select>
                        <select
                          value={ticketForm.priority}
                          onChange={(e) =>
                            setTicketForm({
                              ...ticketForm,
                              priority: e.target.value as CrmTicket["priority"],
                            })
                          }
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        >
                          <option value="low">Low Priority</option>
                          <option value="medium">Medium Priority</option>
                          <option value="high">High Priority</option>
                        </select>
                      </div>
                      <input
                        placeholder="Assigned Engineer"
                        value={ticketForm.assignedEngineer}
                        onChange={(e) =>
                          setTicketForm({ ...ticketForm, assignedEngineer: e.target.value })
                        }
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <label className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-t-border bg-t-surface px-3 py-3 text-xs text-t-muted hover:border-t-accent cursor-pointer">
                        <ImagePlus className="h-4 w-4" />
                        {uploading ? "Uploading..." : ticketPhoto ? "Issue Photo Uploaded ✓" : "Upload Issue Photo"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) uploadPhoto(f, "tickets", setTicketPhoto);
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex gap-2 pt-3 border-t border-t-border">
                      <button
                        type="button"
                        onClick={() => setShowTicketForm(false)}
                        className="rounded-lg border border-t-border px-4 py-2.5 text-xs font-semibold hover:border-t-accent cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving || uploading}
                        className="flex-1 rounded-lg bg-t-accent py-2.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        {saving ? "Logging..." : "Create Ticket"}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* LED PRODUCT CATALOG */}
          {tab === "catalog" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {["All", "Indoor", "Outdoor", "Creative", "Commercial", "All-in-One"].map((env) => (
                    <button
                      key={env}
                      onClick={() => setCatalogFilter(env)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                        catalogFilter === env
                          ? "bg-t-accent text-white border-t-accent"
                          : "border-t-border text-t-muted hover:text-t-text"
                      }`}
                    >
                      {env}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSharesDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-t-border bg-t-card px-3.5 py-2 text-xs font-semibold hover:border-t-accent cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5 text-t-accent" />
                    Shared Links ({catalogShares.length})
                  </button>
                  <button
                    onClick={() => openProductModal()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-t-accent px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Product
                  </button>
                </div>
              </div>

              {/* Multi-Select Share Action Bar */}
              {(selectedProductIds.length > 0 || shareNotice) && (
                <div className="rounded-2xl border border-t-accent/40 bg-t-card p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
                    <span className="rounded-full bg-t-accent/15 text-t-accent px-3 py-1 text-xs font-bold">
                      {selectedProductIds.length} Selected
                    </span>
                    <input
                      placeholder="Optional showcase title (e.g. Outdoor Hoarding Options)"
                      value={shareTitle}
                      onChange={(e) => setShareTitle(e.target.value)}
                      className="flex-1 min-w-[200px] rounded-lg border border-t-border bg-t-surface px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={saving || selectedProductIds.length === 0}
                      onClick={handleCreateOrReuseShare}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-t-accent px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      {saving ? "Generating..." : "Get Shareable Link"}
                    </button>
                    {selectedProductIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProductIds([]);
                          setShareNotice(null);
                        }}
                        className="rounded-lg border border-t-border px-3 py-2 text-xs text-t-muted hover:text-t-text cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  {shareNotice && (
                    <div className="w-full pt-2 border-t border-t-border/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-emerald-400 font-semibold">
                        {shareNotice.reused
                          ? "Exact combination already existed — existing link reused & copied!"
                          : "New shareable product link created & copied!"}
                      </span>
                      <a
                        href={shareNotice.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-t-accent hover:underline"
                      >
                        {shareNotice.url} →
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {catalog
                  .filter((c) => catalogFilter === "All" || c.environment === catalogFilter)
                  .map((c) => {
                    const isSelected = selectedProductIds.includes(c.id);
                    return (
                    <div
                      key={c.id}
                      onClick={() => openProductModal(c)}
                      className={`rounded-2xl border bg-t-card overflow-hidden flex flex-col cursor-pointer transition group ${
                        isSelected ? "border-t-accent ring-1 ring-t-accent" : "border-t-border hover:border-t-accent"
                      }`}
                    >
                      {c.photoUrl && (
                        <div className="relative h-40 w-full bg-black/40 border-b border-t-border overflow-hidden">
                          <img
                            src={c.photoUrl}
                            alt={c.name}
                            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            loading="lazy"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleProductSelect(c.id);
                            }}
                            className={`absolute top-2.5 left-2.5 h-6 w-6 rounded-md border flex items-center justify-center text-xs font-bold transition cursor-pointer ${
                              isSelected
                                ? "bg-t-accent border-t-accent text-white"
                                : "bg-black/60 border-white/40 text-white hover:bg-black/80"
                            }`}
                            title="Select for shareable link"
                          >
                            {isSelected ? "✓" : ""}
                          </button>
                          {c.photos && c.photos.length > 1 && (
                            <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-mono font-semibold text-white">
                              +{c.photos.length - 1} photos
                            </span>
                          )}
                        </div>
                      )}
                      <div className="p-4 space-y-2.5 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-t-accent">
                            {c.environment} • {c.series}
                          </span>
                          <h3 className="text-sm font-bold mt-0.5 group-hover:text-t-accent transition-colors">
                            {c.name}
                          </h3>
                        </div>
                        {editingRateId === c.id ? (
                          <div
                            className="flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="number"
                              value={editingRateVal}
                              onChange={(e) => setEditingRateVal(e.target.value)}
                              className="w-20 rounded-lg border border-t-accent bg-t-surface px-2 py-1 text-xs font-mono"
                              autoFocus
                            />
                            <button
                              onClick={() => handleSaveRate(c.id)}
                              className="rounded-lg bg-t-accent px-2 py-1 text-[10px] font-semibold text-white cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingRateId(c.id);
                              setEditingRateVal(String(c.ratePerSqFt));
                            }}
                            title="Click to edit rate"
                            className="font-mono text-xs font-bold bg-t-surface border border-t-border hover:border-t-accent px-2 py-1 rounded-lg cursor-pointer shrink-0"
                          >
                            {INR(c.ratePerSqFt)}/ft²
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-y-1 text-[11px] text-t-muted pt-2 border-t border-t-border/60">
                        <span>Pitch: <strong className="text-t-text">{c.pitchLabel}</strong></span>
                        <span>Lamp: <strong className="text-t-text">{c.lampBrand}</strong></span>
                        <span>Module: <strong className="text-t-text">{c.moduleSizeMm} mm</strong></span>
                        <span>Cabinet: <strong className="text-t-text">{c.cabinetSizeMm} mm</strong></span>
                        <span>Brightness: <strong className="text-t-text">{c.brightnessNits} Nits</strong></span>
                        <span>Refresh: <strong className="text-t-text">{c.refreshRateHz} Hz</strong></span>
                      </div>
                      </div>
                    </div>
                  );})}
              </div>

              {/* SAVED SHAREABLE PRODUCT LINKS DRAWER */}
              {sharesDrawerOpen && (
                <div
                  onClick={() => setSharesDrawerOpen(false)}
                  className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-xl bg-t-card border-l border-t-border h-full overflow-y-auto p-6 space-y-4 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-t-border pb-4">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          <Share2 className="h-4 w-4 text-t-accent" />
                          Saved Product Share Links ({catalogShares.length})
                        </h2>
                        <p className="text-[11px] text-t-muted">
                          Unique combinations are deduplicated automatically to keep your database clean
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSharesDrawerOpen(false)}
                        className="p-1.5 rounded-lg text-t-muted hover:text-t-text cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      {catalogShares.map((s) => {
                        const names = s.productIds
                          .map((pid) => catalog.find((c) => c.id === pid)?.name ?? pid)
                          .join(", ");
                        return (
                          <div
                            key={s.id}
                            className="rounded-xl border border-t-border bg-t-surface p-4 space-y-2.5 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-bold text-sm text-t-text">{s.title}</p>
                                <p className="text-[11px] text-t-muted mt-0.5 line-clamp-2">
                                  {names}
                                </p>
                              </div>
                              <span className="rounded-full bg-t-card border border-t-border px-2 py-0.5 text-[10px] font-mono shrink-0">
                                {s.productIds.length} models
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-t-border/60">
                              <span className="font-mono text-[11px] text-t-muted">
                                /catalog/{s.id}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => copyShareLink(s.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-t-border bg-t-card px-2.5 py-1 text-[11px] font-medium hover:border-t-accent cursor-pointer"
                                >
                                  {copiedShareId === s.id ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-400" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      Copy
                                    </>
                                  )}
                                </button>
                                <Link
                                  href={`/catalog/${s.id}`}
                                  target="_blank"
                                  className="inline-flex items-center gap-1 rounded-lg border border-t-border bg-t-card px-2.5 py-1 text-[11px] font-medium hover:border-t-accent"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  Open
                                </Link>
                                <a
                                  href={`https://wa.me/?text=${encodeURIComponent(
                                    `Check out Mahalaxmi LED Video Walls (${s.title}): ${typeof window !== "undefined" ? window.location.origin : ""}/catalog/${s.id}`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-600/30"
                                >
                                  WA
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteShare(s.id)}
                                  className="p-1.5 rounded-lg border border-t-border text-t-muted hover:text-red-400 hover:border-red-400/50 cursor-pointer"
                                  title="Delete share link"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {catalogShares.length === 0 && (
                        <div className="rounded-xl border border-dashed border-t-border py-10 text-center text-xs text-t-muted">
                          No shareable product links yet. Select products using the checkbox on any card and click &quot;Get Shareable Link&quot;.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* WEBSITE INQUIRIES & THEME */}
          {tab === "inquiries" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-t-border bg-t-card p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold">Website Theme Appearance</h2>
                  <p className="text-xs text-t-muted">
                    Switch the live color theme across the public Mahalaxmi website
                  </p>
                </div>
                <ThemeSwitcher />
              </div>

              <div className="rounded-2xl border border-t-border bg-t-card overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-t-border text-[10px] font-bold uppercase tracking-wider text-t-muted">
                      <th className="py-3.5 px-4">Name &amp; Contact</th>
                      <th className="py-3.5 px-4">Category &amp; Message</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-t-border/60">
                    {inquiries.map((inq) => (
                      <tr key={inq.id} className="hover:bg-t-surface/60 transition">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-t-text">{inq.name}</p>
                          <p className="text-[11px] text-t-muted font-mono">
                            {inq.phone} {inq.email ? `• ${inq.email}` : ""}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 max-w-md">
                          <span className="inline-block rounded-md bg-t-surface border border-t-border px-2 py-0.5 text-[10px] font-semibold mb-1">
                            {inq.category}
                          </span>
                          <p className="text-t-muted line-clamp-2">{inq.message || "—"}</p>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <select
                            value={inq.status}
                            onChange={(e) =>
                              handleInquiryStatus(inq.id, e.target.value as InquiryStatus)
                            }
                            className="rounded-lg border border-t-border bg-t-surface px-2.5 py-1.5 text-xs uppercase font-medium"
                          >
                            <option value="new">new</option>
                            <option value="contacted">contacted</option>
                            <option value="quoted">quoted</option>
                            <option value="closed">closed</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleConvertInquiryToLead(inq)}
                              className="rounded-lg border border-t-accent/40 bg-t-accent/10 px-2.5 py-1 text-[11px] font-semibold text-t-accent hover:bg-t-accent hover:text-white transition cursor-pointer"
                            >
                              Move to Leads →
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteInquiry(inq.id)}
                              className="p-1.5 rounded-lg border border-t-border text-t-muted hover:text-red-400 hover:border-red-400/50 cursor-pointer"
                              title="Delete inquiry"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {inquiries.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-xs text-t-muted">
                          No website inquiries yet. Contact Us form submissions will appear here.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TRELLO-STYLE LEAD DETAIL & COMMENTS MODAL */}
          {activeLead && (
            <div
              onClick={() => setActiveLead(null)}
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-[95vw] max-w-5xl rounded-2xl border border-t-border bg-t-card shadow-2xl overflow-hidden my-auto"
              >
                <div className="flex items-center justify-between border-b border-t-border px-6 py-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-t-accent">
                      {activeLead.branch} • {activeLead.city || "India"}
                    </p>
                    <h2 className="text-base font-bold">
                      {activeLead.clientName}
                      {activeLead.company ? ` — ${activeLead.company}` : ""}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveLead(null)}
                    className="p-2 rounded-lg text-t-muted hover:text-t-text hover:bg-t-surface cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-t-border max-h-[78vh] overflow-y-auto">
                  {/* Left: Lead Details & Actions */}
                  <div className="lg:col-span-7 p-6 space-y-4 text-xs">
                    {activeLead.photoUrl && (
                      <a
                        href={activeLead.photoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block h-48 w-full rounded-xl overflow-hidden border border-t-border bg-black/30"
                      >
                        <img
                          src={activeLead.photoUrl}
                          alt={activeLead.clientName}
                          className="h-full w-full object-cover"
                        />
                      </a>
                    )}

                    <div className="grid grid-cols-2 gap-3 rounded-xl border border-t-border bg-t-surface p-4">
                      <div>
                        <span className="text-[10px] uppercase text-t-muted block">Phone</span>
                        <span className="font-mono font-semibold">{activeLead.phone}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-t-muted block">Est. Value</span>
                        <span className="font-mono font-bold text-t-accent">
                          {INR(activeLead.estimatedValue)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-t-muted block">Follow-up Date</span>
                        <span className="font-mono">{activeLead.followUpDate || "Not set"}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-t-muted block mb-1">Move Stage</span>
                        <select
                          value={activeLead.stage}
                          onChange={(e) => {
                            const st = e.target.value as LeadStage;
                            handleLeadStage(activeLead.id, st);
                            setActiveLead({ ...activeLead, stage: st });
                          }}
                          className="w-full rounded-lg border border-t-border bg-t-card px-2.5 py-1 text-xs font-semibold uppercase"
                        >
                          {LEAD_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-t-muted mb-1">
                        Screen Requirement
                      </p>
                      <p className="rounded-xl border border-t-border bg-t-surface p-3.5 leading-relaxed">
                        {activeLead.requirement || "No requirement notes added yet."}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          handleDeleteLead(activeLead.id);
                          setActiveLead(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleConvertLeadToClient(activeLead)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                        >
                          <Building2 className="h-3.5 w-3.5" />
                          Convert to Client →
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleQuoteLead(activeLead)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-t-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                        >
                          <Calculator className="h-3.5 w-3.5" />
                          Create Quote →
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right: Comments & Activity Thread */}
                  <div className="lg:col-span-5 p-6 bg-t-surface/50 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-t-muted flex items-center gap-1.5">
                        <MessageSquare className="h-3.5 w-3.5 text-t-accent" />
                        Comments &amp; Activity ({leadComments.length})
                      </h3>

                      <form onSubmit={handlePostComment} className="space-y-2">
                        <textarea
                          rows={2}
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Write a comment or follow-up update..."
                          className="w-full rounded-xl border border-t-border bg-t-card px-3 py-2 text-xs focus:outline-none focus:border-t-accent"
                        />
                        <button
                          type="submit"
                          disabled={!commentText.trim()}
                          className="rounded-lg bg-t-accent px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        >
                          Post Comment
                        </button>
                      </form>

                      <div className="space-y-2.5 pt-2 max-h-64 overflow-y-auto">
                        {commentLoading ? (
                          <p className="text-xs text-t-muted">Loading comments...</p>
                        ) : leadComments.length === 0 ? (
                          <p className="text-xs text-t-muted">
                            No comments yet. Add the first update above.
                          </p>
                        ) : (
                          leadComments.map((c) => (
                            <div
                              key={c.id}
                              className="rounded-xl border border-t-border bg-t-card p-3 space-y-1 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-t-accent truncate">
                                  {c.authorEmail}
                                </span>
                                <span className="text-[10px] text-t-muted font-mono shrink-0">
                                  {new Date(c.createdAt).toLocaleDateString("en-IN", {
                                    day: "2-digit",
                                    month: "short",
                                  })}
                                </span>
                              </div>
                              <p className="text-t-text leading-relaxed">{c.body}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCT ADD / EDIT SLIDE-OVER DRAWER */}
          {productModalOpen && (
            <div
              onClick={() => setProductModalOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
            >
              <form
                onSubmit={handleSaveProductModal}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl bg-t-card border-l border-t-border h-full overflow-y-auto p-6 space-y-5 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-t-border pb-4">
                  <div>
                    <h2 className="text-base font-bold">
                      {editingProduct ? "Edit LED Product" : "Add New LED Product"}
                    </h2>
                    <p className="text-[11px] text-t-muted">
                      Upload multiple product photos, set cover image &amp; update technical specs
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProductModalOpen(false)}
                    className="p-1.5 rounded-lg text-t-muted hover:text-t-text cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Multi-Image Gallery & Upload */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-t-muted">
                      Product Photos ({(productDraft.photos ?? []).length})
                    </span>
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-t-accent/40 bg-t-accent/10 px-3 py-1.5 text-xs font-semibold text-t-accent hover:bg-t-accent hover:text-white transition cursor-pointer">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {uploading ? "Uploading..." : "Add Photos (Multiple)"}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            uploadMultipleCatalogPhotos(e.target.files);
                            e.target.value = "";
                          }
                        }}
                      />
                    </label>
                  </div>

                  {(productDraft.photos ?? []).length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                      {(productDraft.photos ?? []).map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className={`group relative h-24 rounded-xl overflow-hidden border ${
                            idx === 0 ? "border-t-accent ring-1 ring-t-accent" : "border-t-border"
                          } bg-black/40`}
                        >
                          <img
                            src={url}
                            alt={`Product ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          {idx === 0 ? (
                            <span className="absolute top-1.5 left-1.5 rounded bg-t-accent px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                              Cover
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setProductDraft((p) => {
                                  const arr = [...(p.photos ?? [])];
                                  const [picked] = arr.splice(idx, 1);
                                  const next = [picked, ...arr];
                                  return { ...p, photos: next, photoUrl: next[0] ?? "" };
                                })
                              }
                              className="absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                            >
                              Set Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setProductDraft((p) => {
                                const next = (p.photos ?? []).filter((_, i) => i !== idx);
                                return { ...p, photos: next, photoUrl: next[0] ?? "" };
                              })
                            }
                            className="absolute top-1.5 right-1.5 rounded-full bg-black/75 p-1 text-white opacity-0 group-hover:opacity-100 transition hover:bg-red-600 cursor-pointer"
                            title="Remove photo"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-t-border bg-t-surface py-6 text-center text-xs text-t-muted">
                      No photos yet. Click &quot;Add Photos (Multiple)&quot; to upload.
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Product Name *</label>
                    <input
                      required
                      value={productDraft.name}
                      onChange={(e) =>
                        setProductDraft((p) => ({ ...p, name: e.target.value }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Series</label>
                    <input
                      value={productDraft.series}
                      onChange={(e) =>
                        setProductDraft((p) => ({ ...p, series: e.target.value }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Environment</label>
                    <select
                      value={productDraft.environment}
                      onChange={(e) =>
                        setProductDraft((p) => ({
                          ...p,
                          environment: e.target.value as LedCatalogItem["environment"],
                        }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2"
                    >
                      <option value="Indoor">Indoor</option>
                      <option value="Outdoor">Outdoor</option>
                      <option value="Creative">Creative</option>
                      <option value="Commercial">Commercial</option>
                      <option value="All-in-One">All-in-One</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Rate per Sq.ft (₹)</label>
                    <input
                      type="number"
                      value={productDraft.ratePerSqFt}
                      onChange={(e) =>
                        setProductDraft((p) => ({
                          ...p,
                          ratePerSqFt: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Pitch Label</label>
                    <input
                      value={productDraft.pitchLabel}
                      onChange={(e) =>
                        setProductDraft((p) => ({ ...p, pitchLabel: e.target.value }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Lamp Brand</label>
                    <select
                      value={productDraft.lampBrand}
                      onChange={(e) =>
                        setProductDraft((p) => ({
                          ...p,
                          lampBrand: e.target.value as LedCatalogItem["lampBrand"],
                        }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2"
                    >
                      <option value="Kinglight">Kinglight</option>
                      <option value="Nationstar">Nationstar</option>
                      <option value="COB / MIP">COB / MIP</option>
                      <option value="SMD / DIP">SMD / DIP</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Module Size (mm)</label>
                    <input
                      value={productDraft.moduleSizeMm}
                      onChange={(e) =>
                        setProductDraft((p) => ({ ...p, moduleSizeMm: e.target.value }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Cabinet Size (mm)</label>
                    <input
                      value={productDraft.cabinetSizeMm}
                      onChange={(e) =>
                        setProductDraft((p) => ({ ...p, cabinetSizeMm: e.target.value }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">Brightness (Nits)</label>
                    <input
                      type="number"
                      value={productDraft.brightnessNits}
                      onChange={(e) =>
                        setProductDraft((p) => ({
                          ...p,
                          brightnessNits: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-t-muted mb-1">IP Rating</label>
                    <input
                      value={productDraft.ipRating}
                      onChange={(e) =>
                        setProductDraft((p) => ({ ...p, ipRating: e.target.value }))
                      }
                      className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-t-border">
                  <div className="flex items-center gap-2">
                    {editingProduct && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(editingProduct.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProductModalOpen(false);
                            selectTab("quotes");
                            setEditingQuoteId(null);
                            setQuoteItems([
                              {
                                productId: editingProduct.id,
                                widthFt: "20",
                                heightFt: "10",
                                qty: "1",
                              },
                            ]);
                            setQuoteDrawerOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-t-accent/40 bg-t-accent/10 px-3 py-2 text-xs font-semibold text-t-accent hover:bg-t-accent hover:text-white transition cursor-pointer"
                        >
                          <Calculator className="h-3.5 w-3.5" />
                          Use in Quotation →
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setProductModalOpen(false)}
                      className="rounded-lg border border-t-border px-4 py-2 text-xs font-medium hover:border-t-accent cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving || uploading}
                      className="rounded-lg bg-t-accent px-5 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* ADD / EDIT CLIENT DRAWER (shared: opened from Clients tab and from every Client select) */}
              {clientDrawerOpen && (
                <div
                  onClick={() => setClientDrawerOpen(false)}
                  className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex justify-end"
                >
                  <form
                    onSubmit={handleSaveClient}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md bg-t-card border-l border-t-border h-full overflow-y-auto p-6 space-y-4 shadow-2xl"
                  >
                    <div className="flex items-center justify-between border-b border-t-border pb-4">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-t-accent" />
                          {editingClientId ? "Edit Client" : "Add New Client"}
                        </h2>
                        <p className="text-[11px] text-t-muted">
                          Store billing details, GSTIN, site address &amp; notes
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setClientDrawerOpen(false)}
                        className="p-1.5 rounded-lg text-t-muted hover:text-t-text cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {clientFormError && (
                      <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-400">
                        {clientFormError}
                      </div>
                    )}

                    <div className="space-y-3 text-xs">
                      <input
                        required
                        placeholder="Client Name *"
                        value={clientForm.name}
                        onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <input
                        placeholder="Company / Organization"
                        value={clientForm.company}
                        onChange={(e) => setClientForm({ ...clientForm, company: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          required
                          placeholder="Phone *"
                          value={clientForm.phone}
                          onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        />
                        <input
                          type="email"
                          placeholder="Email"
                          value={clientForm.email}
                          onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          placeholder="City"
                          value={clientForm.city}
                          onChange={(e) => setClientForm({ ...clientForm, city: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        />
                        <select
                          value={clientForm.branch}
                          onChange={(e) => setClientForm({ ...clientForm, branch: e.target.value })}
                          className="rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                        >
                          {BRANCH_LOCATIONS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        placeholder="GSTIN (Optional)"
                        value={clientForm.gstin}
                        onChange={(e) => setClientForm({ ...clientForm, gstin: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5 font-mono uppercase"
                      />
                      <textarea
                        rows={2}
                        placeholder="Billing / Site Address"
                        value={clientForm.address}
                        onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                      <textarea
                        rows={2}
                        placeholder="Notes"
                        value={clientForm.notes}
                        onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })}
                        className="w-full rounded-lg border border-t-border bg-t-surface px-3 py-2.5"
                      />
                    </div>

                    <div className="flex gap-2 pt-3 border-t border-t-border">
                      <button
                        type="button"
                        onClick={() => setClientDrawerOpen(false)}
                        className="rounded-lg border border-t-border px-4 py-2.5 text-xs font-semibold hover:border-t-accent cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 rounded-lg bg-t-accent py-2.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        {saving ? "Saving..." : editingClientId ? "Update Client" : "Save Client"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* CLIENT HISTORY: everything sent to one client */}
              {historyClient && (() => {
                const h = clientHistory(historyClient.id);
                return (
                  <div
                    onClick={() => setHistoryClientId(null)}
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="w-full max-w-xl bg-t-card border-l border-t-border h-full overflow-y-auto p-6 space-y-5 shadow-2xl"
                    >
                      <div className="flex items-start justify-between border-b border-t-border pb-4">
                        <div>
                          <h2 className="text-base font-bold flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-t-accent" />
                            {historyClient.name}
                          </h2>
                          <p className="text-[11px] text-t-muted font-mono">
                            {historyClient.phone}
                            {historyClient.company ? ` • ${historyClient.company}` : ""}
                            {historyClient.city ? ` • ${historyClient.city}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setHistoryClientId(null)}
                          className="p-1.5 rounded-lg text-t-muted hover:text-t-text cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-t-muted">
                          Quotations ({h.quotations.length})
                        </p>
                        {h.quotations.map((x) => (
                          <div key={x.id} className="flex items-center justify-between gap-3 rounded-lg border border-t-border bg-t-surface px-3 py-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-mono font-semibold text-t-accent">{x.quoteNumber}</p>
                              <p className="text-[11px] text-t-muted truncate">
                                {x.productName} • {new Date(x.createdAt).toLocaleDateString("en-IN")}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-bold">{INR(x.totalAmount)}</span>
                              <span className="rounded-full border border-t-border px-2 py-0.5 text-[10px] uppercase">{x.status}</span>
                              <Link href={`/quote/${x.id}`} target="_blank" className="p-1 text-t-muted hover:text-t-accent" title="Open PDF">
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </div>
                        ))}
                        {h.quotations.length === 0 && <p className="text-[11px] text-t-muted">No quotations sent yet.</p>}
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-t-muted">
                          Production Orders ({h.orders.length})
                        </p>
                        {h.orders.map((x) => (
                          <div key={x.id} className="flex items-center justify-between gap-3 rounded-lg border border-t-border bg-t-surface px-3 py-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-mono font-semibold text-t-accent">{x.orderNumber}</p>
                              <p className="text-[11px] text-t-muted truncate">
                                {x.screenSpec} • {new Date(x.createdAt).toLocaleDateString("en-IN")}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono font-bold">{INR(x.totalAmount)}</p>
                              <p className="text-[10px] uppercase text-t-muted">{x.stage.replace("_", " ")}</p>
                            </div>
                          </div>
                        ))}
                        {h.orders.length === 0 && <p className="text-[11px] text-t-muted">No orders yet.</p>}
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-t-muted">
                          Service / AMC Tickets ({h.tickets.length})
                        </p>
                        {h.tickets.map((x) => (
                          <div key={x.id} className="flex items-center justify-between gap-3 rounded-lg border border-t-border bg-t-surface px-3 py-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-mono font-semibold text-t-accent">{x.ticketNumber}</p>
                              <p className="text-[11px] text-t-muted truncate">
                                {x.issueType} • {x.siteLocation || "On-site"} • {new Date(x.createdAt).toLocaleDateString("en-IN")}
                              </p>
                            </div>
                            <span className="rounded-full border border-t-border px-2 py-0.5 text-[10px] uppercase shrink-0">
                              {x.status.replace("_", " ")}
                            </span>
                          </div>
                        ))}
                        {h.tickets.length === 0 && <p className="text-[11px] text-t-muted">No tickets yet.</p>}
                      </div>
                    </div>
                  </div>
                );
              })()}
        </main>
      </div>
    </div>
  );
}
