import crypto from "crypto";
import { neon } from "@neondatabase/serverless";
import { LED_CRM_CATALOG, type LedCatalogItem } from "@/data/crmCatalog";

export interface CrmClient {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  gstin: string;
  branch: string;
  sourceLeadId: string;
  notes: string;
  createdAt: string;
}

export interface CrmCatalogShare {
  id: string;
  title: string;
  productIds: string[];
  comboHash: string;
  createdAt: string;
}

export interface CrmComment {
  id: string;
  entityType: "lead" | "quote" | "order" | "ticket";
  entityId: string;
  authorEmail: string;
  body: string;
  createdAt: string;
}

export type MemberStatus = "pending" | "approved" | "rejected";

export interface CrmMember {
  id: string;
  name: string;
  email: string;
  status: MemberStatus;
  approvedBy: string;
  createdAt: string;
}

export type LeadStage = "new" | "survey" | "quoted" | "negotiation" | "won" | "lost";
export type OrderStage =
  | "advance_paid"
  | "fabrication"
  | "testing"
  | "dispatched"
  | "installed"
  | "completed";
export type TicketStatus = "open" | "in_progress" | "resolved";

export interface CrmLead {
  id: string;
  clientName: string;
  company: string;
  phone: string;
  email: string;
  city: string;
  branch: string;
  requirement: string;
  stage: LeadStage;
  estimatedValue: number;
  followUpDate: string;
  notes: string;
  photoUrl?: string;
  createdAt: string;
}

export interface QuotationLineItem {
  productId: string;
  productName: string;
  widthFt: number;
  heightFt: number;
  qty: number;
  areaSqFt: number;
  ratePerSqFt: number;
  amount: number;
}

export interface CrmQuotation {
  id: string;
  quoteNumber: string;
  leadId: string;
  /** FK -> crm_clients.id. Empty only for legacy rows that could not be matched. */
  clientId: string;
  clientName: string;
  company: string;
  phone: string;
  productId: string;
  productName: string;
  widthFt: number;
  heightFt: number;
  areaSqFt: number;
  ratePerSqFt: number;
  items: QuotationLineItem[];
  processorCost: number;
  structureCost: number;
  installationCost: number;
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  status: "draft" | "sent" | "approved" | "rejected";
  createdAt: string;
}

export interface CrmOrder {
  id: string;
  orderNumber: string;
  /** FK -> crm_clients.id. Empty only for legacy rows that could not be matched. */
  clientId: string;
  clientName: string;
  company: string;
  phone: string;
  city: string;
  branch: string;
  screenSpec: string;
  totalAmount: number;
  paidAmount: number;
  stage: OrderStage;
  deliveryDate: string;
  photoUrl?: string;
  createdAt: string;
}

export interface CrmTicket {
  id: string;
  ticketNumber: string;
  /** FK -> crm_clients.id. Empty only for legacy rows that could not be matched. */
  clientId: string;
  clientName: string;
  siteLocation: string;
  screenModel: string;
  issueType: "Module Repair" | "Power Supply" | "Controller / Novastar" | "AMC Visit";
  priority: "low" | "medium" | "high";
  status: TicketStatus;
  assignedEngineer: string;
  notes: string;
  photoUrl?: string;
  createdAt: string;
}

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured in environment variables.");
  }
  return neon(url);
}

let crmTablesPromise: Promise<void> | null = null;

/** Runs schema setup once per server instance, even when many requests arrive in parallel. */
export function ensureCrmTables(): Promise<void> {
  if (!crmTablesPromise) {
    crmTablesPromise = runCrmMigrations().catch((err) => {
      crmTablesPromise = null;
      throw err;
    });
  }
  return crmTablesPromise;
}

/** Last 10 digits of a phone number, so "+91 98765-43210" and "9876543210" match. */
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

async function runCrmMigrations(): Promise<void> {
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS crm_leads (
      id TEXT PRIMARY KEY,
      client_name TEXT NOT NULL,
      company TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      branch TEXT NOT NULL DEFAULT 'Nagpur Head Office',
      requirement TEXT NOT NULL DEFAULT '',
      stage TEXT NOT NULL DEFAULT 'new',
      estimated_value NUMERIC NOT NULL DEFAULT 0,
      follow_up_date TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE crm_leads ADD COLUMN IF NOT EXISTS photo_url TEXT NOT NULL DEFAULT ''`;

  await sql`
    CREATE TABLE IF NOT EXISTS crm_quotations (
      id TEXT PRIMARY KEY,
      quote_number TEXT NOT NULL,
      lead_id TEXT NOT NULL DEFAULT '',
      client_name TEXT NOT NULL,
      company TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      width_ft NUMERIC NOT NULL,
      height_ft NUMERIC NOT NULL,
      area_sqft NUMERIC NOT NULL,
      rate_per_sqft NUMERIC NOT NULL,
      processor_cost NUMERIC NOT NULL DEFAULT 0,
      structure_cost NUMERIC NOT NULL DEFAULT 0,
      installation_cost NUMERIC NOT NULL DEFAULT 0,
      subtotal NUMERIC NOT NULL,
      gst_amount NUMERIC NOT NULL,
      total_amount NUMERIC NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      items_json TEXT NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE crm_quotations ADD COLUMN IF NOT EXISTS items_json TEXT NOT NULL DEFAULT '[]'`;

  await sql`
    CREATE TABLE IF NOT EXISTS crm_orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL,
      client_name TEXT NOT NULL,
      company TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      branch TEXT NOT NULL DEFAULT 'Nagpur Head Office',
      screen_spec TEXT NOT NULL,
      total_amount NUMERIC NOT NULL DEFAULT 0,
      paid_amount NUMERIC NOT NULL DEFAULT 0,
      stage TEXT NOT NULL DEFAULT 'advance_paid',
      delivery_date TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE crm_orders ADD COLUMN IF NOT EXISTS photo_url TEXT NOT NULL DEFAULT ''`;

  await sql`
    CREATE TABLE IF NOT EXISTS crm_tickets (
      id TEXT PRIMARY KEY,
      ticket_number TEXT NOT NULL,
      client_name TEXT NOT NULL,
      site_location TEXT NOT NULL DEFAULT '',
      screen_model TEXT NOT NULL DEFAULT '',
      issue_type TEXT NOT NULL DEFAULT 'AMC Visit',
      priority TEXT NOT NULL DEFAULT 'medium',
      status TEXT NOT NULL DEFAULT 'open',
      assigned_engineer TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE crm_tickets ADD COLUMN IF NOT EXISTS photo_url TEXT NOT NULL DEFAULT ''`;

  await sql`
    CREATE TABLE IF NOT EXISTS crm_catalog (
      id TEXT PRIMARY KEY,
      series TEXT NOT NULL,
      name TEXT NOT NULL,
      environment TEXT NOT NULL,
      pitch_mm NUMERIC NOT NULL,
      pitch_label TEXT NOT NULL,
      module_size_mm TEXT NOT NULL,
      cabinet_size_mm TEXT NOT NULL,
      lamp_brand TEXT NOT NULL,
      brightness_nits INTEGER NOT NULL,
      refresh_rate_hz INTEGER NOT NULL,
      max_power_w_per_sqm INTEGER NOT NULL,
      avg_power_w_per_sqm INTEGER NOT NULL,
      weight_kg_per_sqm INTEGER NOT NULL,
      rate_per_sqft NUMERIC NOT NULL,
      ip_rating TEXT NOT NULL,
      photo_url TEXT NOT NULL DEFAULT '',
      photos_json TEXT NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE crm_catalog ADD COLUMN IF NOT EXISTS photos_json TEXT NOT NULL DEFAULT '[]'`;

  const r2Public = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/+$/, "");

  for (const item of LED_CRM_CATALOG) {
    const defaultPhoto = r2Public
      ? `${r2Public}/crm/catalog/${item.id}.jpg`
      : `/images/catalog/${item.id}.jpg`;
    await sql`
      INSERT INTO crm_catalog (
        id, series, name, environment, pitch_mm, pitch_label, module_size_mm, cabinet_size_mm,
        lamp_brand, brightness_nits, refresh_rate_hz, max_power_w_per_sqm, avg_power_w_per_sqm,
        weight_kg_per_sqm, rate_per_sqft, ip_rating, photo_url
      ) VALUES (
        ${item.id}, ${item.series}, ${item.name}, ${item.environment}, ${item.pitchMm},
        ${item.pitchLabel}, ${item.moduleSizeMm}, ${item.cabinetSizeMm}, ${item.lampBrand},
        ${item.brightnessNits}, ${item.refreshRateHz}, ${item.maxPowerWPerSqm},
        ${item.avgPowerWPerSqm}, ${item.weightKgPerSqm}, ${item.ratePerSqFt}, ${item.ipRating},
        ${item.photoUrl || defaultPhoto}
      )
      ON CONFLICT (id) DO UPDATE SET
        photo_url = CASE
          WHEN crm_catalog.photo_url = '' OR crm_catalog.photo_url LIKE '/images/catalog/%'
          THEN EXCLUDED.photo_url
          ELSE crm_catalog.photo_url
        END
    `;
  }

  await sql`
    CREATE TABLE IF NOT EXISTS crm_members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      approved_by TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS crm_comments (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      author_email TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS crm_catalog_shares (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      product_ids_json TEXT NOT NULL,
      combo_hash TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS crm_clients (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      company TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      gstin TEXT NOT NULL DEFAULT '',
      branch TEXT NOT NULL DEFAULT 'Nagpur Head Office',
      source_lead_id TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Client relation: every quotation / order / ticket points at a client record.
  // ON DELETE RESTRICT so a client with history can never be silently removed.
  await sql`ALTER TABLE crm_quotations ADD COLUMN IF NOT EXISTS client_id TEXT REFERENCES crm_clients(id) ON DELETE RESTRICT`;
  await sql`ALTER TABLE crm_orders ADD COLUMN IF NOT EXISTS client_id TEXT REFERENCES crm_clients(id) ON DELETE RESTRICT`;
  await sql`ALTER TABLE crm_tickets ADD COLUMN IF NOT EXISTS client_id TEXT REFERENCES crm_clients(id) ON DELETE RESTRICT`;
  await sql`CREATE INDEX IF NOT EXISTS crm_quotations_client_id_idx ON crm_quotations (client_id)`;
  await sql`CREATE INDEX IF NOT EXISTS crm_orders_client_id_idx ON crm_orders (client_id)`;
  await sql`CREATE INDEX IF NOT EXISTS crm_tickets_client_id_idx ON crm_tickets (client_id)`;

  // Backfill legacy rows (saved before the relation existed). Only link when the
  // match is unambiguous: exactly one client for that lead / phone / name.
  await sql`
    UPDATE crm_quotations q SET client_id = c.id
    FROM crm_clients c
    WHERE q.client_id IS NULL AND q.lead_id <> '' AND c.source_lead_id = q.lead_id
      AND (SELECT COUNT(*) FROM crm_clients c2 WHERE c2.source_lead_id = q.lead_id) = 1
  `;
  await sql`
    UPDATE crm_quotations q SET client_id = c.id
    FROM crm_clients c
    WHERE q.client_id IS NULL
      AND length(regexp_replace(q.phone, '[^0-9]', '', 'g')) >= 10
      AND right(regexp_replace(c.phone, '[^0-9]', '', 'g'), 10) = right(regexp_replace(q.phone, '[^0-9]', '', 'g'), 10)
      AND (SELECT COUNT(*) FROM crm_clients c2
           WHERE right(regexp_replace(c2.phone, '[^0-9]', '', 'g'), 10) = right(regexp_replace(q.phone, '[^0-9]', '', 'g'), 10)) = 1
  `;
  await sql`
    UPDATE crm_orders o SET client_id = c.id
    FROM crm_clients c
    WHERE o.client_id IS NULL
      AND length(regexp_replace(o.phone, '[^0-9]', '', 'g')) >= 10
      AND right(regexp_replace(c.phone, '[^0-9]', '', 'g'), 10) = right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 10)
      AND (SELECT COUNT(*) FROM crm_clients c2
           WHERE right(regexp_replace(c2.phone, '[^0-9]', '', 'g'), 10) = right(regexp_replace(o.phone, '[^0-9]', '', 'g'), 10)) = 1
  `;
  await sql`
    UPDATE crm_tickets t SET client_id = c.id
    FROM crm_clients c
    WHERE t.client_id IS NULL
      AND lower(trim(c.name)) = lower(trim(t.client_name))
      AND (SELECT COUNT(*) FROM crm_clients c2 WHERE lower(trim(c2.name)) = lower(trim(t.client_name))) = 1
  `;
}

/* ---------- LEADS ---------- */
export async function listLeads(): Promise<CrmLead[]> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_leads ORDER BY created_at DESC`;
  return rows.map((r) => ({
    id: String(r.id),
    clientName: String(r.client_name),
    company: String(r.company ?? ""),
    phone: String(r.phone),
    email: String(r.email ?? ""),
    city: String(r.city ?? ""),
    branch: String(r.branch ?? "Nagpur Head Office"),
    requirement: String(r.requirement ?? ""),
    stage: (r.stage as LeadStage) ?? "new",
    estimatedValue: Number(r.estimated_value ?? 0),
    followUpDate: String(r.follow_up_date ?? ""),
    notes: String(r.notes ?? ""),
    photoUrl: String(r.photo_url ?? ""),
    createdAt: new Date(String(r.created_at)).toISOString(),
  }));
}

export async function createLead(input: Omit<CrmLead, "id" | "createdAt">): Promise<CrmLead> {
  await ensureCrmTables();
  const sql = getSql();
  const id = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const rows = await sql`
    INSERT INTO crm_leads (
      id, client_name, company, phone, email, city, branch, requirement, stage, estimated_value, follow_up_date, notes, photo_url
    ) VALUES (
      ${id}, ${input.clientName.trim()}, ${input.company.trim()}, ${input.phone.trim()},
      ${input.email.trim()}, ${input.city.trim()}, ${input.branch}, ${input.requirement.trim()},
      ${input.stage}, ${input.estimatedValue}, ${input.followUpDate}, ${input.notes.trim()}, ${input.photoUrl ?? ""}
    )
    RETURNING *
  `;
  const r = rows[0];
  return {
    id: String(r.id),
    clientName: String(r.client_name),
    company: String(r.company ?? ""),
    phone: String(r.phone),
    email: String(r.email ?? ""),
    city: String(r.city ?? ""),
    branch: String(r.branch ?? "Nagpur Head Office"),
    requirement: String(r.requirement ?? ""),
    stage: (r.stage as LeadStage) ?? "new",
    estimatedValue: Number(r.estimated_value ?? 0),
    followUpDate: String(r.follow_up_date ?? ""),
    notes: String(r.notes ?? ""),
    photoUrl: String(r.photo_url ?? ""),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function updateLeadStage(id: string, stage: LeadStage): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`UPDATE crm_leads SET stage = ${stage} WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function deleteLead(id: string): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`DELETE FROM crm_leads WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ---------- QUOTATIONS ---------- */
function mapQuotationRow(r: Record<string, unknown>): CrmQuotation {
  let items: QuotationLineItem[] = [];
  try {
    const parsed = JSON.parse(String(r.items_json ?? "[]"));
    if (Array.isArray(parsed)) items = parsed;
  } catch {
    items = [];
  }
  if (items.length === 0 && r.product_id) {
    const area = Number(r.area_sqft ?? 0);
    const rate = Number(r.rate_per_sqft ?? 0);
    items = [
      {
        productId: String(r.product_id),
        productName: String(r.product_name ?? ""),
        widthFt: Number(r.width_ft ?? 0),
        heightFt: Number(r.height_ft ?? 0),
        qty: 1,
        areaSqFt: area,
        ratePerSqFt: rate,
        amount: Math.round(area * rate),
      },
    ];
  }
  return {
    id: String(r.id),
    quoteNumber: String(r.quote_number),
    leadId: String(r.lead_id ?? ""),
    clientId: String(r.client_id ?? ""),
    clientName: String(r.client_name),
    company: String(r.company ?? ""),
    phone: String(r.phone ?? ""),
    productId: String(r.product_id),
    productName: String(r.product_name),
    widthFt: Number(r.width_ft),
    heightFt: Number(r.height_ft),
    areaSqFt: Number(r.area_sqft),
    ratePerSqFt: Number(r.rate_per_sqft),
    items,
    processorCost: Number(r.processor_cost ?? 0),
    structureCost: Number(r.structure_cost ?? 0),
    installationCost: Number(r.installation_cost ?? 0),
    subtotal: Number(r.subtotal),
    gstAmount: Number(r.gst_amount),
    totalAmount: Number(r.total_amount),
    status: (r.status as CrmQuotation["status"]) ?? "draft",
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function listQuotations(): Promise<CrmQuotation[]> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_quotations ORDER BY created_at DESC`;
  return rows.map((r) => mapQuotationRow(r as Record<string, unknown>));
}

export async function createQuotation(
  input: Omit<CrmQuotation, "id" | "quoteNumber" | "createdAt">
): Promise<CrmQuotation> {
  await ensureCrmTables();
  const sql = getSql();
  const id = `qt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const quoteNumber = `MV-QT-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
  const itemsJson = JSON.stringify(input.items ?? []);
  const rows = await sql`
    INSERT INTO crm_quotations (
      id, quote_number, lead_id, client_id, client_name, company, phone, product_id, product_name,
      width_ft, height_ft, area_sqft, rate_per_sqft, processor_cost, structure_cost,
      installation_cost, subtotal, gst_amount, total_amount, status, items_json
    ) VALUES (
      ${id}, ${quoteNumber}, ${input.leadId}, ${input.clientId || null}, ${input.clientName.trim()}, ${input.company.trim()},
      ${input.phone.trim()}, ${input.productId}, ${input.productName},
      ${input.widthFt}, ${input.heightFt}, ${input.areaSqFt}, ${input.ratePerSqFt},
      ${input.processorCost}, ${input.structureCost}, ${input.installationCost},
      ${input.subtotal}, ${input.gstAmount}, ${input.totalAmount}, ${input.status}, ${itemsJson}
    )
    RETURNING *
  `;
  return mapQuotationRow(rows[0] as Record<string, unknown>);
}

export async function updateQuotation(
  id: string,
  input: Omit<CrmQuotation, "id" | "quoteNumber" | "createdAt">
): Promise<CrmQuotation | null> {
  await ensureCrmTables();
  const sql = getSql();
  const itemsJson = JSON.stringify(input.items ?? []);
  const rows = await sql`
    UPDATE crm_quotations SET
      client_id = ${input.clientId || null},
      client_name = ${input.clientName.trim()},
      company = ${input.company.trim()},
      phone = ${input.phone.trim()},
      product_id = ${input.productId},
      product_name = ${input.productName},
      width_ft = ${input.widthFt},
      height_ft = ${input.heightFt},
      area_sqft = ${input.areaSqFt},
      rate_per_sqft = ${input.ratePerSqFt},
      processor_cost = ${input.processorCost},
      structure_cost = ${input.structureCost},
      installation_cost = ${input.installationCost},
      subtotal = ${input.subtotal},
      gst_amount = ${input.gstAmount},
      total_amount = ${input.totalAmount},
      status = ${input.status},
      items_json = ${itemsJson}
    WHERE id = ${id}
    RETURNING *
  `;
  if (rows.length === 0) return null;
  return mapQuotationRow(rows[0] as Record<string, unknown>);
}

export async function updateQuotationStatus(
  id: string,
  status: CrmQuotation["status"]
): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`UPDATE crm_quotations SET status = ${status} WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function deleteQuotation(id: string): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`DELETE FROM crm_quotations WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function getQuotationById(id: string): Promise<CrmQuotation | null> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_quotations WHERE id = ${id} LIMIT 1`;
  if (rows.length === 0) return null;
  return mapQuotationRow(rows[0] as Record<string, unknown>);
}

/* ---------- ORDERS ---------- */
export async function listOrders(): Promise<CrmOrder[]> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_orders ORDER BY created_at DESC`;
  return rows.map((r) => mapOrderRow(r as Record<string, unknown>));
}

function mapOrderRow(r: Record<string, unknown>): CrmOrder {
  return {
    id: String(r.id),
    orderNumber: String(r.order_number),
    clientId: String(r.client_id ?? ""),
    clientName: String(r.client_name),
    company: String(r.company ?? ""),
    phone: String(r.phone ?? ""),
    city: String(r.city ?? ""),
    branch: String(r.branch ?? "Nagpur Head Office"),
    screenSpec: String(r.screen_spec),
    totalAmount: Number(r.total_amount ?? 0),
    paidAmount: Number(r.paid_amount ?? 0),
    stage: (r.stage as OrderStage) ?? "advance_paid",
    deliveryDate: String(r.delivery_date ?? ""),
    photoUrl: String(r.photo_url ?? ""),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function createOrder(
  input: Omit<CrmOrder, "id" | "orderNumber" | "createdAt">
): Promise<CrmOrder> {
  await ensureCrmTables();
  const sql = getSql();
  const id = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const orderNumber = `MV-ORD-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
  const rows = await sql`
    INSERT INTO crm_orders (
      id, order_number, client_id, client_name, company, phone, city, branch, screen_spec,
      total_amount, paid_amount, stage, delivery_date, photo_url
    ) VALUES (
      ${id}, ${orderNumber}, ${input.clientId || null}, ${input.clientName.trim()}, ${input.company.trim()},
      ${input.phone.trim()}, ${input.city.trim()}, ${input.branch}, ${input.screenSpec.trim()},
      ${input.totalAmount}, ${input.paidAmount}, ${input.stage}, ${input.deliveryDate}, ${input.photoUrl ?? ""}
    )
    RETURNING *
  `;
  return mapOrderRow(rows[0] as Record<string, unknown>);
}

export async function updateOrder(
  id: string,
  patch: { stage?: OrderStage; paidAmount?: number }
): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  if (patch.stage !== undefined && patch.paidAmount !== undefined) {
    const rows = await sql`
      UPDATE crm_orders SET stage = ${patch.stage}, paid_amount = ${patch.paidAmount} WHERE id = ${id} RETURNING id
    `;
    return rows.length > 0;
  }
  if (patch.stage !== undefined) {
    const rows = await sql`UPDATE crm_orders SET stage = ${patch.stage} WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  }
  if (patch.paidAmount !== undefined) {
    const rows = await sql`UPDATE crm_orders SET paid_amount = ${patch.paidAmount} WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  }
  return false;
}

/* ---------- TICKETS / AMC ---------- */
export async function listTickets(): Promise<CrmTicket[]> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_tickets ORDER BY created_at DESC`;
  return rows.map((r) => mapTicketRow(r as Record<string, unknown>));
}

function mapTicketRow(r: Record<string, unknown>): CrmTicket {
  return {
    id: String(r.id),
    ticketNumber: String(r.ticket_number),
    clientId: String(r.client_id ?? ""),
    clientName: String(r.client_name),
    siteLocation: String(r.site_location ?? ""),
    screenModel: String(r.screen_model ?? ""),
    issueType: (r.issue_type as CrmTicket["issueType"]) ?? "AMC Visit",
    priority: (r.priority as CrmTicket["priority"]) ?? "medium",
    status: (r.status as TicketStatus) ?? "open",
    assignedEngineer: String(r.assigned_engineer ?? ""),
    notes: String(r.notes ?? ""),
    photoUrl: String(r.photo_url ?? ""),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function createTicket(
  input: Omit<CrmTicket, "id" | "ticketNumber" | "createdAt">
): Promise<CrmTicket> {
  await ensureCrmTables();
  const sql = getSql();
  const id = `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const ticketNumber = `MV-AMC-${String(Date.now()).slice(-4)}`;
  const rows = await sql`
    INSERT INTO crm_tickets (
      id, ticket_number, client_id, client_name, site_location, screen_model, issue_type,
      priority, status, assigned_engineer, notes, photo_url
    ) VALUES (
      ${id}, ${ticketNumber}, ${input.clientId || null}, ${input.clientName.trim()}, ${input.siteLocation.trim()},
      ${input.screenModel.trim()}, ${input.issueType}, ${input.priority},
      ${input.status}, ${input.assignedEngineer.trim()}, ${input.notes.trim()}, ${input.photoUrl ?? ""}
    )
    RETURNING *
  `;
  return mapTicketRow(rows[0] as Record<string, unknown>);
}

export async function updateTicketStatus(id: string, status: TicketStatus): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`UPDATE crm_tickets SET status = ${status} WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ---------- CATALOG ---------- */
function mapCatalogRow(r: Record<string, unknown>): LedCatalogItem {
  const primary = String(r.photo_url ?? "");
  let photos: string[] = [];
  try {
    const parsed = JSON.parse(String(r.photos_json ?? "[]"));
    if (Array.isArray(parsed)) photos = parsed.filter((x) => typeof x === "string" && x);
  } catch {
    photos = [];
  }
  if (photos.length === 0 && primary) {
    photos = [primary];
  }
  return {
    id: String(r.id),
    series: String(r.series),
    name: String(r.name),
    environment: (r.environment as LedCatalogItem["environment"]) ?? "Indoor",
    pitchMm: Number(r.pitch_mm),
    pitchLabel: String(r.pitch_label),
    moduleSizeMm: String(r.module_size_mm),
    cabinetSizeMm: String(r.cabinet_size_mm),
    lampBrand: (r.lamp_brand as LedCatalogItem["lampBrand"]) ?? "Kinglight",
    brightnessNits: Number(r.brightness_nits),
    refreshRateHz: Number(r.refresh_rate_hz),
    maxPowerWPerSqm: Number(r.max_power_w_per_sqm),
    avgPowerWPerSqm: Number(r.avg_power_w_per_sqm),
    weightKgPerSqm: Number(r.weight_kg_per_sqm),
    ratePerSqFt: Number(r.rate_per_sqft),
    ipRating: String(r.ip_rating),
    photoUrl: photos[0] ?? primary,
    photos,
  };
}

export async function listCatalog(): Promise<LedCatalogItem[]> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_catalog ORDER BY environment ASC, pitch_mm ASC`;
  return rows.map((r) => mapCatalogRow(r as Record<string, unknown>));
}

export async function createCatalogItem(
  input: Omit<LedCatalogItem, "id">
): Promise<LedCatalogItem> {
  await ensureCrmTables();
  const sql = getSql();
  const id = `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const photos = (input.photos && input.photos.length > 0 ? input.photos : input.photoUrl ? [input.photoUrl] : []).filter(Boolean);
  const primary = photos[0] ?? "";
  const rows = await sql`
    INSERT INTO crm_catalog (
      id, series, name, environment, pitch_mm, pitch_label, module_size_mm, cabinet_size_mm,
      lamp_brand, brightness_nits, refresh_rate_hz, max_power_w_per_sqm, avg_power_w_per_sqm,
      weight_kg_per_sqm, rate_per_sqft, ip_rating, photo_url, photos_json
    ) VALUES (
      ${id}, ${input.series.trim()}, ${input.name.trim()}, ${input.environment}, ${input.pitchMm},
      ${input.pitchLabel.trim()}, ${input.moduleSizeMm.trim()}, ${input.cabinetSizeMm.trim()},
      ${input.lampBrand}, ${input.brightnessNits}, ${input.refreshRateHz},
      ${input.maxPowerWPerSqm}, ${input.avgPowerWPerSqm}, ${input.weightKgPerSqm},
      ${input.ratePerSqFt}, ${input.ipRating.trim()}, ${primary}, ${JSON.stringify(photos)}
    )
    RETURNING *
  `;
  return mapCatalogRow(rows[0] as Record<string, unknown>);
}

export async function updateCatalogRate(id: string, ratePerSqFt: number): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`
    UPDATE crm_catalog SET rate_per_sqft = ${ratePerSqFt} WHERE id = ${id} RETURNING id
  `;
  return rows.length > 0;
}

export async function updateCatalogItem(
  id: string,
  input: Partial<Omit<LedCatalogItem, "id">>
): Promise<LedCatalogItem | null> {
  await ensureCrmTables();
  const sql = getSql();
  const existingRows = await sql`SELECT * FROM crm_catalog WHERE id = ${id} LIMIT 1`;
  if (existingRows.length === 0) return null;
  const cur = mapCatalogRow(existingRows[0] as Record<string, unknown>);
  const nextPhotos = input.photos !== undefined
    ? input.photos.filter(Boolean)
    : cur.photos ?? (cur.photoUrl ? [cur.photoUrl] : []);
  const nextPrimary = nextPhotos[0] ?? input.photoUrl ?? cur.photoUrl ?? "";
  const next = {
    series: (input.series ?? cur.series).trim(),
    name: (input.name ?? cur.name).trim(),
    environment: input.environment ?? cur.environment,
    pitchMm: input.pitchMm ?? cur.pitchMm,
    pitchLabel: (input.pitchLabel ?? cur.pitchLabel).trim(),
    moduleSizeMm: (input.moduleSizeMm ?? cur.moduleSizeMm).trim(),
    cabinetSizeMm: (input.cabinetSizeMm ?? cur.cabinetSizeMm).trim(),
    lampBrand: input.lampBrand ?? cur.lampBrand,
    brightnessNits: input.brightnessNits ?? cur.brightnessNits,
    refreshRateHz: input.refreshRateHz ?? cur.refreshRateHz,
    maxPowerWPerSqm: input.maxPowerWPerSqm ?? cur.maxPowerWPerSqm,
    avgPowerWPerSqm: input.avgPowerWPerSqm ?? cur.avgPowerWPerSqm,
    weightKgPerSqm: input.weightKgPerSqm ?? cur.weightKgPerSqm,
    ratePerSqFt: input.ratePerSqFt ?? cur.ratePerSqFt,
    ipRating: (input.ipRating ?? cur.ipRating).trim(),
    photoUrl: nextPrimary,
    photosJson: JSON.stringify(nextPhotos),
  };
  const rows = await sql`
    UPDATE crm_catalog SET
      series = ${next.series},
      name = ${next.name},
      environment = ${next.environment},
      pitch_mm = ${next.pitchMm},
      pitch_label = ${next.pitchLabel},
      module_size_mm = ${next.moduleSizeMm},
      cabinet_size_mm = ${next.cabinetSizeMm},
      lamp_brand = ${next.lampBrand},
      brightness_nits = ${next.brightnessNits},
      refresh_rate_hz = ${next.refreshRateHz},
      max_power_w_per_sqm = ${next.maxPowerWPerSqm},
      avg_power_w_per_sqm = ${next.avgPowerWPerSqm},
      weight_kg_per_sqm = ${next.weightKgPerSqm},
      rate_per_sqft = ${next.ratePerSqFt},
      ip_rating = ${next.ipRating},
      photo_url = ${next.photoUrl},
      photos_json = ${next.photosJson}
    WHERE id = ${id}
    RETURNING *
  `;
  return mapCatalogRow(rows[0] as Record<string, unknown>);
}

export async function deleteCatalogItem(id: string): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`DELETE FROM crm_catalog WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ---------- TEAM MEMBERS & JOIN REQUESTS ---------- */
function hashMemberPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyMemberPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function mapMemberRow(r: Record<string, unknown>): CrmMember {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    status: (r.status as MemberStatus) ?? "pending",
    approvedBy: String(r.approved_by ?? ""),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function listMembers(): Promise<CrmMember[]> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, email, status, approved_by, created_at
    FROM crm_members
    ORDER BY created_at DESC
  `;
  return rows.map((r) => mapMemberRow(r as Record<string, unknown>));
}

export async function createJoinRequest(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ ok: true; member: CrmMember } | { ok: false; reason: "exists" | "pending" }> {
  await ensureCrmTables();
  const sql = getSql();
  const email = input.email.trim().toLowerCase();
  const existing = await sql`SELECT id, status FROM crm_members WHERE email = ${email} LIMIT 1`;
  if (existing.length > 0) {
    const st = String(existing[0].status);
    if (st === "approved") return { ok: false, reason: "exists" };
    if (st === "pending") return { ok: false, reason: "pending" };
    // If previously rejected, allow re-requesting
    const pwHash = hashMemberPassword(input.password);
    const updated = await sql`
      UPDATE crm_members
      SET name = ${input.name.trim()}, password_hash = ${pwHash}, status = 'pending', approved_by = '', created_at = NOW()
      WHERE email = ${email}
      RETURNING id, name, email, status, approved_by, created_at
    `;
    return { ok: true, member: mapMemberRow(updated[0] as Record<string, unknown>) };
  }

  const id = `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const pwHash = hashMemberPassword(input.password);
  const rows = await sql`
    INSERT INTO crm_members (id, name, email, password_hash, status)
    VALUES (${id}, ${input.name.trim()}, ${email}, ${pwHash}, 'pending')
    RETURNING id, name, email, status, approved_by, created_at
  `;
  return { ok: true, member: mapMemberRow(rows[0] as Record<string, unknown>) };
}

export async function updateMemberStatus(
  id: string,
  status: MemberStatus,
  approvedBy: string
): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`
    UPDATE crm_members
    SET status = ${status}, approved_by = ${approvedBy}
    WHERE id = ${id}
    RETURNING id
  `;
  return rows.length > 0;
}

export async function deleteMember(id: string): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`DELETE FROM crm_members WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

export async function verifyApprovedMember(
  email: string,
  password: string
): Promise<CrmMember | null> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, email, password_hash, status, approved_by, created_at
    FROM crm_members
    WHERE email = ${email.trim().toLowerCase()} AND status = 'approved'
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  const r = rows[0] as Record<string, unknown>;
  if (!verifyMemberPassword(password, String(r.password_hash ?? ""))) {
    return null;
  }
  return mapMemberRow(r);
}

/* ---------- COMMENTS / ACTIVITY ---------- */
export async function listComments(
  entityType: CrmComment["entityType"],
  entityId: string
): Promise<CrmComment[]> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM crm_comments
    WHERE entity_type = ${entityType} AND entity_id = ${entityId}
    ORDER BY created_at DESC
  `;
  return rows.map((r) => ({
    id: String(r.id),
    entityType: r.entity_type as CrmComment["entityType"],
    entityId: String(r.entity_id),
    authorEmail: String(r.author_email),
    body: String(r.body),
    createdAt: new Date(String(r.created_at)).toISOString(),
  }));
}

export async function createComment(input: {
  entityType: CrmComment["entityType"];
  entityId: string;
  authorEmail: string;
  body: string;
}): Promise<CrmComment> {
  await ensureCrmTables();
  const sql = getSql();
  const id = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const rows = await sql`
    INSERT INTO crm_comments (id, entity_type, entity_id, author_email, body)
    VALUES (${id}, ${input.entityType}, ${input.entityId}, ${input.authorEmail}, ${input.body.trim()})
    RETURNING *
  `;
  const r = rows[0];
  return {
    id: String(r.id),
    entityType: r.entity_type as CrmComment["entityType"],
    entityId: String(r.entity_id),
    authorEmail: String(r.author_email),
    body: String(r.body),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

/* ---------- SHAREABLE PRODUCT CATALOG LINKS (DEDUPED BY COMBO) ---------- */
function mapShareRow(r: Record<string, unknown>): CrmCatalogShare {
  let productIds: string[] = [];
  try {
    const parsed = JSON.parse(String(r.product_ids_json ?? "[]"));
    if (Array.isArray(parsed)) productIds = parsed.map(String);
  } catch {
    productIds = [];
  }
  return {
    id: String(r.id),
    title: String(r.title ?? ""),
    productIds,
    comboHash: String(r.combo_hash),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function listCatalogShares(): Promise<CrmCatalogShare[]> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_catalog_shares ORDER BY created_at DESC`;
  return rows.map((r) => mapShareRow(r as Record<string, unknown>));
}

export async function getCatalogShareById(id: string): Promise<CrmCatalogShare | null> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_catalog_shares WHERE id = ${id} LIMIT 1`;
  if (rows.length === 0) return null;
  return mapShareRow(rows[0] as Record<string, unknown>);
}

export async function createOrReuseCatalogShare(input: {
  productIds: string[];
  title?: string;
}): Promise<{ share: CrmCatalogShare; reused: boolean }> {
  await ensureCrmTables();
  const sql = getSql();
  const uniqueSorted = Array.from(new Set(input.productIds.map((x) => x.trim()).filter(Boolean))).sort();
  const comboHash = crypto
    .createHash("sha256")
    .update(uniqueSorted.join("|"))
    .digest("hex")
    .slice(0, 24);

  const existing = await sql`
    SELECT * FROM crm_catalog_shares WHERE combo_hash = ${comboHash} LIMIT 1
  `;
  if (existing.length > 0) {
    return {
      share: mapShareRow(existing[0] as Record<string, unknown>),
      reused: true,
    };
  }

  const id = `cat_${Math.random().toString(36).slice(2, 8)}${String(Date.now()).slice(-4)}`;
  const title = (input.title ?? "").trim() || `LED Showcase (${uniqueSorted.length} Models)`;
  const rows = await sql`
    INSERT INTO crm_catalog_shares (id, title, product_ids_json, combo_hash)
    VALUES (${id}, ${title}, ${JSON.stringify(uniqueSorted)}, ${comboHash})
    RETURNING *
  `;
  return {
    share: mapShareRow(rows[0] as Record<string, unknown>),
    reused: false,
  };
}

export async function deleteCatalogShare(id: string): Promise<boolean> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`DELETE FROM crm_catalog_shares WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}

/* ---------- CLIENTS & LEAD CONVERSION ---------- */
function mapClientRow(r: Record<string, unknown>): CrmClient {
  return {
    id: String(r.id),
    name: String(r.name),
    company: String(r.company ?? ""),
    phone: String(r.phone),
    email: String(r.email ?? ""),
    city: String(r.city ?? ""),
    address: String(r.address ?? ""),
    gstin: String(r.gstin ?? ""),
    branch: String(r.branch ?? "Nagpur Head Office"),
    sourceLeadId: String(r.source_lead_id ?? ""),
    notes: String(r.notes ?? ""),
    createdAt: new Date(String(r.created_at)).toISOString(),
  };
}

export async function listClients(): Promise<CrmClient[]> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_clients ORDER BY created_at DESC`;
  return rows.map((r) => mapClientRow(r as Record<string, unknown>));
}

export async function getClientById(id: string): Promise<CrmClient | null> {
  if (!id) return null;
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`SELECT * FROM crm_clients WHERE id = ${id} LIMIT 1`;
  if (rows.length === 0) return null;
  return mapClientRow(rows[0] as Record<string, unknown>);
}

/** Another client already using this phone number (last 10 digits), if any. */
export async function findClientByPhone(
  phone: string,
  excludeId = ""
): Promise<CrmClient | null> {
  const key = normalizePhone(phone);
  if (key.length < 10) return null;
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM crm_clients
    WHERE right(regexp_replace(phone, '[^0-9]', '', 'g'), 10) = ${key} AND id <> ${excludeId}
    ORDER BY created_at ASC
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  return mapClientRow(rows[0] as Record<string, unknown>);
}

export class DuplicateClientPhoneError extends Error {
  constructor(public existing: CrmClient) {
    super(
      `Phone ${existing.phone} is already saved for client "${existing.name}"${
        existing.company ? ` (${existing.company})` : ""
      }`
    );
    this.name = "DuplicateClientPhoneError";
  }
}

export async function createClient(
  input: Omit<CrmClient, "id" | "createdAt">
): Promise<CrmClient> {
  await ensureCrmTables();
  const sql = getSql();
  const duplicate = await findClientByPhone(input.phone);
  if (duplicate) throw new DuplicateClientPhoneError(duplicate);
  const id = `cli_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const rows = await sql`
    INSERT INTO crm_clients (
      id, name, company, phone, email, city, address, gstin, branch, source_lead_id, notes
    ) VALUES (
      ${id}, ${input.name.trim()}, ${input.company.trim()}, ${input.phone.trim()},
      ${input.email.trim()}, ${input.city.trim()}, ${input.address.trim()},
      ${input.gstin.trim().toUpperCase()}, ${input.branch}, ${input.sourceLeadId}, ${input.notes.trim()}
    )
    RETURNING *
  `;
  return mapClientRow(rows[0] as Record<string, unknown>);
}

export async function updateClient(
  id: string,
  input: Partial<Omit<CrmClient, "id" | "createdAt">>
): Promise<CrmClient | null> {
  await ensureCrmTables();
  const sql = getSql();
  const existing = await sql`SELECT * FROM crm_clients WHERE id = ${id} LIMIT 1`;
  if (existing.length === 0) return null;
  const cur = mapClientRow(existing[0] as Record<string, unknown>);
  const nextPhone = (input.phone ?? cur.phone).trim();
  const duplicate = await findClientByPhone(nextPhone, id);
  if (duplicate) throw new DuplicateClientPhoneError(duplicate);
  const rows = await sql`
    UPDATE crm_clients SET
      name = ${(input.name ?? cur.name).trim()},
      company = ${(input.company ?? cur.company).trim()},
      phone = ${nextPhone},
      email = ${(input.email ?? cur.email).trim()},
      city = ${(input.city ?? cur.city).trim()},
      address = ${(input.address ?? cur.address).trim()},
      gstin = ${(input.gstin ?? cur.gstin).trim().toUpperCase()},
      branch = ${input.branch ?? cur.branch},
      notes = ${(input.notes ?? cur.notes).trim()}
    WHERE id = ${id}
    RETURNING *
  `;
  return mapClientRow(rows[0] as Record<string, unknown>);
}

export interface ClientLinkCounts {
  quotations: number;
  orders: number;
  tickets: number;
}

export async function countClientLinks(id: string): Promise<ClientLinkCounts> {
  await ensureCrmTables();
  const sql = getSql();
  const rows = await sql`
    SELECT
      (SELECT COUNT(*) FROM crm_quotations WHERE client_id = ${id}) AS quotations,
      (SELECT COUNT(*) FROM crm_orders WHERE client_id = ${id}) AS orders,
      (SELECT COUNT(*) FROM crm_tickets WHERE client_id = ${id}) AS tickets
  `;
  const r = rows[0] ?? {};
  return {
    quotations: Number(r.quotations ?? 0),
    orders: Number(r.orders ?? 0),
    tickets: Number(r.tickets ?? 0),
  };
}

/**
 * Deletes a client only when nothing is linked to it, so the record of what was
 * sent to whom is never lost.
 */
export async function deleteClient(
  id: string
): Promise<{ ok: true } | { ok: false; reason: "not_found" } | { ok: false; reason: "linked"; links: ClientLinkCounts }> {
  await ensureCrmTables();
  const sql = getSql();
  const links = await countClientLinks(id);
  if (links.quotations + links.orders + links.tickets > 0) {
    return { ok: false, reason: "linked", links };
  }
  const rows = await sql`DELETE FROM crm_clients WHERE id = ${id} RETURNING id`;
  return rows.length > 0 ? { ok: true } : { ok: false, reason: "not_found" };
}

/**
 * Returns the client record for a lead, creating it if needed. Reuses an existing
 * client already converted from this lead, or one with the same phone number.
 * Does not change the lead's stage.
 */
export async function findOrCreateClientForLead(leadId: string): Promise<CrmClient | null> {
  await ensureCrmTables();
  const sql = getSql();
  const existing = await sql`
    SELECT * FROM crm_clients WHERE source_lead_id = ${leadId} ORDER BY created_at ASC LIMIT 1
  `;
  if (existing.length > 0) {
    return mapClientRow(existing[0] as Record<string, unknown>);
  }
  const leadRows = await sql`SELECT * FROM crm_leads WHERE id = ${leadId} LIMIT 1`;
  if (leadRows.length === 0) return null;
  const l = leadRows[0];
  const samePhone = await findClientByPhone(String(l.phone ?? ""));
  if (samePhone) return samePhone;
  return createClient({
    name: String(l.client_name),
    company: String(l.company ?? ""),
    phone: String(l.phone ?? ""),
    email: String(l.email ?? ""),
    city: String(l.city ?? ""),
    address: "",
    gstin: "",
    branch: String(l.branch ?? "Nagpur Head Office"),
    sourceLeadId: leadId,
    notes: String(l.requirement || l.notes || ""),
  });
}

export async function convertLeadToClient(leadId: string): Promise<CrmClient | null> {
  const client = await findOrCreateClientForLead(leadId);
  if (!client) return null;
  const sql = getSql();
  await sql`UPDATE crm_leads SET stage = 'won' WHERE id = ${leadId}`;
  return client;
}
