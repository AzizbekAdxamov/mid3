import prisma from '../config/db';

const unsafeKeywords = ['delete', 'drop', 'update', 'insert', 'alter', 'truncate', 'create'];

export async function getDataStats() {
  const [totalUsers, totalProducts, totalOrders, revenueAgg, statusCounts] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { totalAmount: true } }),
    prisma.order.groupBy({ by: ['status'], _count: { status: true } }),
  ]);

  const statusMap: Record<string, number> = {};
  statusCounts.forEach((row) => {
    statusMap[row.status] = row._count.status;
  });

  return {
    totalUsers,
    totalProducts,
    totalOrders,
    totalRevenue: Number(revenueAgg._sum.totalAmount ?? 0),
    statusCounts: statusMap,
  };
}

export async function getUsers() {
  return prisma.user.findMany({
    orderBy: { id: 'asc' },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      orders: {
        select: { id: true, totalAmount: true },
      },
    },
  });
}

export async function searchOrdersByDateRange(start: string, end: string) {
  const startDate = new Date(start);
  const endDate = new Date(end);

  const orders = await prisma.order.findMany({
    where: {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      user: true,
      items: {
        include: { product: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((acc, o) => acc + Number(o.totalAmount), 0);

  return { orders, totalOrders, totalRevenue };
}

export async function getProducts(filters: { category?: string | null; minPrice?: number | null; maxPrice?: number | null }) {
  const where: any = {};
  if (filters.category) where.category = filters.category;
  if (filters.minPrice != null || filters.maxPrice != null) {
    where.price = {};
    if (filters.minPrice != null) where.price.gte = filters.minPrice;
    if (filters.maxPrice != null) where.price.lte = filters.maxPrice;
  }
  return prisma.product.findMany({
    where,
    orderBy: { id: 'asc' },
  });
}

export async function getMonthlyOrderStats() {
  const rows = await prisma.$queryRaw<
    { month: string; orders: bigint; revenue: number }[]
  >`SELECT TO_CHAR("createdAt", 'YYYY-MM') AS month, COUNT(*)::bigint AS orders, COALESCE(SUM("totalAmount"),0) AS revenue FROM "Order" GROUP BY month ORDER BY month`;
  return rows.map((r) => ({
    month: r.month,
    orders: Number(r.orders),
    revenue: Number(r.revenue),
  }));
}

export async function getWeeklyOrderStats() {
  const rows = await prisma.$queryRaw<
    { week: string; orders: bigint; revenue: number }[]
  >`SELECT TO_CHAR(date_trunc('week', "createdAt"), 'IYYY-IW') AS week, COUNT(*)::bigint AS orders, COALESCE(SUM("totalAmount"),0) AS revenue FROM "Order" GROUP BY week ORDER BY week`;
  return rows.map((r) => ({
    week: r.week,
    orders: Number(r.orders),
    revenue: Number(r.revenue),
  }));
}

export async function getCategorySales() {
  const rows = await prisma.$queryRaw<
    { category: string; total: number }[]
  >`SELECT p."category" as category, COALESCE(SUM(oi."quantity" * oi."unitPrice"), 0) AS total FROM "OrderItem" oi JOIN "Product" p ON oi."productId" = p.id GROUP BY p."category" ORDER BY total DESC`;
  return rows.map((r) => ({ category: r.category, total: Number(r.total) }));
}

export async function getTopSellingProducts(limit = 10) {
  const rows = await prisma.$queryRaw<
    { name: string; category: string; sold: bigint; revenue: number }[]
  >`SELECT p."name" as name, p."category" as category, COALESCE(SUM(oi."quantity"),0)::bigint AS sold, COALESCE(SUM(oi."quantity" * oi."unitPrice"),0) AS revenue FROM "OrderItem" oi JOIN "Product" p ON oi."productId" = p.id GROUP BY p.id ORDER BY revenue DESC LIMIT ${limit}`;
  return rows.map((r) => ({ name: r.name, category: r.category, sold: Number(r.sold), revenue: Number(r.revenue) }));
}

export async function getTopCustomers(limit = 10) {
  const rows = await prisma.$queryRaw<
    { customerName: string; orders: bigint; totalRevenue: number }[]
  >`SELECT u."name" AS "customerName", COUNT(o.id)::bigint AS orders, COALESCE(SUM(o."totalAmount"),0) AS "totalRevenue" FROM "Order" o JOIN "User" u ON o."userId" = u.id GROUP BY u.id ORDER BY "totalRevenue" DESC LIMIT ${limit}`;
  return rows.map((r) => ({
    customerName: r.customerName,
    orders: Number(r.orders),
    totalRevenue: Number(r.totalRevenue),
  }));
}

export async function runRawSQL(sql: string) {
  const lowered = sql.toLowerCase();
  if (unsafeKeywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lowered))) {
    throw new Error('Unsafe SQL detected');
  }
  if (!lowered.trim().startsWith('select')) {
    throw new Error('Only SELECT queries are allowed');
  }
  return prisma.$queryRawUnsafe(sql);
}
