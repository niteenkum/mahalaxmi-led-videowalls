import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  listCatalog,
  listCatalogShares,
  listClients,
  listLeads,
  listOrders,
  listQuotations,
  listTickets,
} from "@/lib/crmStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const [leads, clients, quotations, orders, tickets, catalog, catalogShares] = await Promise.all([
      listLeads(),
      listClients(),
      listQuotations(),
      listOrders(),
      listTickets(),
      listCatalog(),
      listCatalogShares(),
    ]);
    return NextResponse.json({
      leads,
      clients,
      quotations,
      orders,
      tickets,
      catalog,
      catalogShares,
    });
  } catch (err) {
    console.error("GET /api/crm/overview failed:", err);
    return NextResponse.json(
      { error: "Failed to load CRM data" },
      { status: 500 }
    );
  }
}
