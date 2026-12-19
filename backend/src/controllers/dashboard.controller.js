import prisma from "../config/db.js";

export const getDashboardStats = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    if (!organizationId) {
      return res.status(400).json({ success: false, message: "User organization was not found" });
    }

    const now = new Date();
    const rangeStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      totalSuppliers,
      totalPurchaseOrders,
      totalInvoices,
      matchedInvoices,
      mismatchedInvoices,
      pendingInvoices,
      invoiceValue,
      monthlyInvoices,
      monthlyPurchaseOrders,
      recentInvoices,
      recentPurchaseOrders,
      recentSuppliers,
    ] = await Promise.all([
      prisma.supplier.count({ where: { organizationId } }),
      prisma.purchaseOrder.count({ where: { organizationId } }),
      prisma.invoice.count({ where: { organizationId } }),
      prisma.invoice.count({ where: { organizationId, reconciliation: { is: { status: "MATCHED" } } } }),
      prisma.invoice.count({ where: { organizationId, reconciliation: { is: { status: "MISMATCH" } } } }),
      prisma.invoice.count({ where: { organizationId, reconciliation: { is: null } } }),
      prisma.invoice.aggregate({ where: { organizationId }, _sum: { totalAmount: true } }),
      prisma.invoice.findMany({ where: { organizationId, createdAt: { gte: rangeStart } }, select: { createdAt: true } }),
      prisma.purchaseOrder.findMany({ where: { organizationId, createdAt: { gte: rangeStart } }, select: { createdAt: true } }),
      prisma.invoice.findMany({
        where: { organizationId },
        include: { supplier: { select: { name: true } }, reconciliation: { select: { status: true } } },
        orderBy: { createdAt: "desc" }, take: 6,
      }),
      prisma.purchaseOrder.findMany({
        where: { organizationId }, include: { supplier: { select: { name: true } } },
        orderBy: { createdAt: "desc" }, take: 6,
      }),
      prisma.supplier.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 6 }),
    ]);

    const monthlyTrend = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const countInMonth = (rows) => rows.filter((row) => {
        const created = new Date(row.createdAt);
        return created.getFullYear() === date.getFullYear() && created.getMonth() === date.getMonth();
      }).length;
      return {
        month: date.toLocaleDateString("en-IN", { month: "short" }),
        purchaseOrders: countInMonth(monthlyPurchaseOrders),
        invoices: countInMonth(monthlyInvoices),
      };
    });

    const activities = [
      ...recentInvoices.map((invoice) => ({
        id: `invoice-${invoice.id}`, type: "invoice", title: "Invoice uploaded",
        description: `${invoice.invoiceNumber} · ${invoice.supplier?.name || "Supplier"}`,
        status: invoice.reconciliation?.status || invoice.status, createdAt: invoice.createdAt,
      })),
      ...recentPurchaseOrders.map((po) => ({
        id: `po-${po.id}`, type: "purchaseOrder", title: "Purchase order created",
        description: `${po.poNumber} · ${po.supplier?.name || "Supplier"}`,
        status: po.status, createdAt: po.createdAt,
      })),
      ...recentSuppliers.map((supplier) => ({
        id: `supplier-${supplier.id}`, type: "supplier", title: "Supplier added",
        description: supplier.name, status: "Added", createdAt: supplier.createdAt,
      })),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);

    const reconciliationRate = totalInvoices > 0
      ? Math.round((matchedInvoices / totalInvoices) * 100)
      : 0;

    return res.status(200).json({
      success: true,
      statistics: {
        totalSuppliers, totalPurchaseOrders, totalInvoices,
        matchedInvoices, mismatchedInvoices, pendingInvoices,
        reconciliationRate,
        totalInvoiceValue: Number(invoiceValue._sum.totalAmount || 0),
      },
      monthlyTrend,
      activities,
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch dashboard statistics" });
  }
};
