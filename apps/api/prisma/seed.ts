import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Create demo business
  const business = await prisma.business.upsert({
    where: { email: "demo@stocksense.ai" },
    update: {},
    create: {
      name: "StockSense Demo Retail",
      email: "demo@stocksense.ai",
    },
  });

  // Create demo user
  const hashedPassword = await bcrypt.hash("DemoPassword123!", 10);
  const user = await prisma.user.upsert({
    where: { email: "demo@stocksense.ai" },
    update: {},
    create: {
      name: "Alex Rivera",
      email: "demo@stocksense.ai",
      password: hashedPassword,
      role: "OWNER",
      businessId: business.id,
    },
  });

  // Create products
  const products = await Promise.all([
    prisma.product.upsert({
      where: { businessId_sku: { businessId: business.id, sku: "SKU-001" } },
      update: {},
      create: {
        name: "Premium Coffee Beans",
        sku: "SKU-001",
        category: "Food & Beverage",
        currentStock: 250,
        lowStockThreshold: 50,
        unitPrice: 24.99,
        costPrice: 12.50,
        businessId: business.id,
      },
    }),
    prisma.product.upsert({
      where: { businessId_sku: { businessId: business.id, sku: "SKU-002" } },
      update: {},
      create: {
        name: "Organic Tea Boxes",
        sku: "SKU-002",
        category: "Food & Beverage",
        currentStock: 45,
        lowStockThreshold: 30,
        unitPrice: 18.99,
        costPrice: 9.75,
        businessId: business.id,
      },
    }),
    prisma.product.upsert({
      where: { businessId_sku: { businessId: business.id, sku: "SKU-003" } },
      update: {},
      create: {
        name: "Premium Chocolate Bars",
        sku: "SKU-003",
        category: "Confectionery",
        currentStock: 8,
        lowStockThreshold: 20,
        unitPrice: 8.99,
        costPrice: 4.25,
        businessId: business.id,
      },
    }),
    prisma.product.upsert({
      where: { businessId_sku: { businessId: business.id, sku: "SKU-004" } },
      update: {},
      create: {
        name: "Artisan Cookie Mix",
        sku: "SKU-004",
        category: "Confectionery",
        currentStock: 120,
        lowStockThreshold: 40,
        unitPrice: 12.99,
        costPrice: 6.00,
        businessId: business.id,
      },
    }),
    prisma.product.upsert({
      where: { businessId_sku: { businessId: business.id, sku: "SKU-005" } },
      update: {},
      create: {
        name: "Vintage Tea Set",
        sku: "SKU-005",
        category: "Decor",
        currentStock: 5,
        lowStockThreshold: 10,
        unitPrice: 89.99,
        costPrice: 45.00,
        businessId: business.id,
      },
    }),
  ]);

  const product1 = products[0]; // Premium Coffee Beans - primary product

  // Create 35 days of sales history
  const salesHistory = [];
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() - 34);

  for (let i = 0; i < 35; i++) {
    const saleDate = new Date(baseDate);
    saleDate.setDate(saleDate.getDate() + i);

    const dailySales = await prisma.sale.create({
      data: {
        businessId: business.id,
        userId: user.id,
        totalAmount: 0,
        createdAt: saleDate,
      },
    });

    // Generate varied sales for each day
    const quantities = [
      { productId: product1.id, quantity: Math.floor(Math.random() * 5) + 2 },
      { productId: products[1].id, quantity: Math.floor(Math.random() * 3) + 1 },
      { productId: products[2].id, quantity: Math.floor(Math.random() * 2) }, // Low volume
    ];

    for (const saleItem of quantities) {
      if (saleItem.quantity > 0) {
        const product = products.find((p) => p.id === saleItem.productId);
        if (product) {
          await prisma.saleItem.create({
            data: {
              saleId: dailySales.id,
              productId: saleItem.productId,
              quantity: saleItem.quantity,
              unitPrice: product.unitPrice,
            },
          });

          // Update product stock
          await prisma.product.update({
            where: { id: product.id },
            data: {
              currentStock: {
                decrement: saleItem.quantity,
              },
            },
          });
        }
      }
    }
  }

  // Update stock after sales
  await prisma.product.update({
    where: { id: product1.id },
    data: { currentStock: 180 },
  });
  await prisma.product.update({
    where: { id: products[1].id },
    data: { currentStock: 25 },
  });
  await prisma.product.update({
    where: { id: products[2].id },
    data: { currentStock: 2 },
  });

  // Create inventory logs
  await prisma.inventoryLog.createMany({
    data: [
      {
        productId: product1.id,
        type: "RESTOCK",
        quantity: 100,
        reason: "Monthly restock",
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
      {
        productId: products[1].id,
        type: "RESTOCK",
        quantity: 50,
        reason: "Restock",
        createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      },
      {
        productId: products[2].id,
        type: "ADJUSTMENT",
        quantity: -5,
        reason: "Damage",
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
      {
        productId: products[3].id,
        type: "RESTOCK",
        quantity: 80,
        reason: "Restock",
        createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
      },
    ],
  });

  // Create alerts
  await prisma.alert.createMany({
    data: [
      {
        businessId: business.id,
        type: "LOW_STOCK",
        severity: "CRITICAL",
        message: "Premium Chocolate Bars critically low (2 units)",
        productId: products[2].id,
        isRead: false,
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
      {
        businessId: business.id,
        type: "SLOW_MOVING",
        severity: "HIGH",
        message: "Vintage Tea Set has not sold in 30 days",
        productId: products[4].id,
        isRead: false,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        businessId: business.id,
        type: "RESTOCK_RECOMMENDATION",
        severity: "MEDIUM",
        message: "Organic Tea Boxes should be restocked",
        productId: products[1].id,
        isRead: false,
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
      {
        businessId: business.id,
        type: "LOW_STOCK",
        severity: "LOW",
        message: "Artisan Cookie Mix running low",
        productId: products[3].id,
        isRead: true,
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
    ],
  });

  // Create 7-day forecast for primary product
  const forecastDate = new Date();
  const forecasts = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(forecastDate);
    date.setDate(date.getDate() + i);
    forecasts.push({
      businessId: business.id,
      productId: product1.id,
      forecastDate: date,
      predictedDemand: 3.5 + Math.random() * 2,
      confidence: 0.85 + Math.random() * 0.1,
      createdAt: new Date(),
    });
  }

  await prisma.forecast.createMany({
    data: forecasts,
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

