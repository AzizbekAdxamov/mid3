import { PrismaClient, OrderStatus } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function main() {
  console.log('🔥 Starting BIG DATA seeding...');

  console.log('🧹 Clearing old data...');
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  const userCount = 1000;
  const productCount = 2000;
  const orderCount = 5000;
  const orderItemCount = 20000;

  console.log(`📌 Creating ${userCount} users...`);
  const users = await prisma.$transaction(
    Array.from({ length: userCount }).map(() =>
      prisma.user.create({
        data: {
          name: faker.person.fullName(),
          email: faker.internet.email().toLowerCase(),
        },
      })
    )
  );

  console.log(`📌 Creating ${productCount} products...`);
  const categories = ['Electronics', 'Clothing', 'Books', 'Home', 'Sports', 'Beauty', 'Toys'];
  const products = await prisma.$transaction(
    Array.from({ length: productCount }).map(() =>
      prisma.product.create({
        data: {
          name: faker.commerce.productName(),
          category: faker.helpers.arrayElement(categories),
          price: parseFloat(faker.commerce.price({ min: 5, max: 500 })),
        },
      })
    )
  );

  console.log(`📌 Creating ${orderCount} orders...`);
  const orders = await prisma.$transaction(
    Array.from({ length: orderCount }).map(() => {
      const randomUser = faker.helpers.arrayElement(users);
      const createdAt = faker.date.between({
        from: new Date('2024-01-01'),
        to: new Date('2025-12-31'),
      });
      const status = faker.helpers.arrayElement([
        OrderStatus.PENDING,
        OrderStatus.PAID,
        OrderStatus.CANCELLED,
      ]);

      return prisma.order.create({
        data: {
          userId: randomUser.id,
          createdAt,
          status,
          totalAmount: 0,
        },
      });
    })
  );

  console.log(`📌 Creating ${orderItemCount} order items...`);
  await prisma.$transaction(
    Array.from({ length: orderItemCount }).map(() => {
      const order = faker.helpers.arrayElement(orders);
      const product = faker.helpers.arrayElement(products);
      const quantity = faker.number.int({ min: 1, max: 5 });
      const unitPrice = product.price;

      return prisma.orderItem.create({
        data: {
          orderId: order.id,
          productId: product.id,
          quantity,
          unitPrice,
        },
      });
    })
  );

  console.log('📌 Updating order totals...');
  const batchSize = 500;
  for (let i = 0; i < orders.length; i += batchSize) {
    const batch = orders.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (order) => {
        const items = await prisma.orderItem.findMany({
          where: { orderId: order.id },
          select: { quantity: true, unitPrice: true },
        });
        const totalAmount = items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
        await prisma.order.update({
          where: { id: order.id },
          data: { totalAmount },
        });
      })
    );
  }

  console.log('🎉 BIG DATA SEED COMPLETED!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
