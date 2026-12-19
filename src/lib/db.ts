import crypto from "node:crypto";
import { MongoClient, type Db, type Sort } from "mongodb";
import { hashPassword } from "./auth";
import { SEED_ORDERS, SEED_PRODUCTS, SEED_REVIEWS } from "./seed-data";
import type { Order, OrderItem, OrderStatus, Product, Review, User } from "./types";

type UserDoc = User & { passwordHash: string };
type SubscriberDoc = { id: string; email: string; createdAt: string };

declare global {
  var __binapaniMongoPromise: Promise<MongoClient> | undefined;
  var __binapaniSeedPromise: Promise<void> | undefined;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function resolveDbName(uri: string): string {
  try {
    const normalized = uri.replace(/^mongodb(\+srv)?:\/\//, "https://");
    const pathname = new URL(normalized).pathname.replace(/^\//, "").split("/")[0];
    return pathname || "ecom";
  } catch {
    return "ecom";
  }
}

async function getClient(): Promise<{ client: MongoClient; dbName: string }> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI environment variable is not set. Configure it in .env.local or Vercel Environment Variables."
    );
  }
  const dbName = resolveDbName(uri);

  if (!globalThis.__binapaniMongoPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    globalThis.__binapaniMongoPromise = client.connect().catch((err) => {
      globalThis.__binapaniMongoPromise = undefined;
      throw err;
    });
  }

  const client = await globalThis.__binapaniMongoPromise;
  return { client, dbName };
}

async function ensureSeeded(db: Db): Promise<void> {
  if (!globalThis.__binapaniSeedPromise) {
    globalThis.__binapaniSeedPromise = (async () => {
      const usersCol = db.collection<UserDoc>("users");
      const productsCol = db.collection<Product>("products");
      const reviewsCol = db.collection<Review>("reviews");
      const ordersCol = db.collection<Order>("orders");
      const subscribersCol = db.collection<SubscriberDoc>("subscribers");

      await Promise.all([
        usersCol.createIndex({ id: 1 }, { unique: true }),
        usersCol.createIndex({ email: 1 }, { unique: true }),
        productsCol.createIndex({ id: 1 }, { unique: true }),
        productsCol.createIndex({ slug: 1 }, { unique: true }),
        reviewsCol.createIndex({ productId: 1, createdAt: -1 }),
        ordersCol.createIndex({ id: 1 }, { unique: true }),
        ordersCol.createIndex({ orderNumber: 1 }, { unique: true }),
        subscribersCol.createIndex({ email: 1 }, { unique: true }),
      ]);

      const count = await productsCol.countDocuments();
      if (count > 0) return;

      const now = new Date().toISOString();
      const existingUsers = await usersCol.countDocuments();
      if (existingUsers === 0) {
        await usersCol.insertMany([
          {
            id: "usr_admin_binapani",
            name: "Binapani Creative Director",
            email: "admin@binapani.com",
            passwordHash: hashPassword("admin123"),
            role: "admin",
            phone: "+91 98201 44100",
            address: "14 Kala Ghoda Heritage Lane",
            city: "Mumbai",
            postalCode: "400001",
            country: "India",
            createdAt: now,
          },
          {
            id: "usr_clara_demo",
            name: "Clara Sen",
            email: "clara@example.com",
            passwordHash: hashPassword("binapani123"),
            role: "customer",
            phone: "+91 98300 55219",
            address: "42 Park Street, Alipore",
            city: "Kolkata",
            postalCode: "700027",
            country: "India",
            createdAt: now,
          },
          {
            id: "usr_arjun_demo",
            name: "Arjun Mehta",
            email: "arjun@example.com",
            passwordHash: hashPassword("binapani123"),
            role: "customer",
            phone: "+1 415 555 0198",
            address: "780 Valencia Street, Apt 4B",
            city: "San Francisco",
            postalCode: "94110",
            country: "United States",
            createdAt: now,
          },
        ]);
      }

      await productsCol.insertMany(SEED_PRODUCTS);

      if ((await reviewsCol.countDocuments()) === 0) {
        await reviewsCol.insertMany(SEED_REVIEWS);
      }

      if ((await ordersCol.countDocuments()) === 0) {
        await ordersCol.insertMany(SEED_ORDERS);
      }
    })().catch((err) => {
      globalThis.__binapaniSeedPromise = undefined;
      throw err;
    });
  }

  await globalThis.__binapaniSeedPromise;
}

async function getDb(): Promise<Db> {
  const { client, dbName } = await getClient();
  const db = client.db(dbName);
  await ensureSeeded(db);
  return db;
}

function stripPassword(user: UserDoc): User {
  const { passwordHash: _ignored, ...rest } = user;
  void _ignored;
  return rest;
}

export async function listProducts(filters?: {
  category?: string;
  featured?: boolean;
  newArrival?: boolean;
  search?: string;
  sort?: string;
}): Promise<Product[]> {
  const db = await getDb();
  const query: Record<string, unknown> = {};

  if (filters?.category === "women" || filters?.category === "men") {
    query.category = filters.category;
  } else if (filters?.category === "new-arrivals" || filters?.newArrival) {
    query.isNewArrival = true;
  }

  if (filters?.featured) {
    query.isFeatured = true;
  }

  if (filters?.search && filters.search.trim()) {
    const pattern = new RegExp(escapeRegex(filters.search.trim()), "i");
    query.$or = [{ name: pattern }, { subtitle: pattern }, { description: pattern }];
  }

  let sort: Sort = { createdAt: -1 };
  if (filters?.sort === "price-asc") sort = { priceCents: 1 };
  else if (filters?.sort === "price-desc") sort = { priceCents: -1 };
  else if (filters?.sort === "rating") sort = { rating: -1, reviewCount: -1 };
  else if (filters?.sort === "featured") sort = { isFeatured: -1, createdAt: -1 };

  return db
    .collection<Product>("products")
    .find(query, { projection: { _id: 0 } })
    .sort(sort)
    .toArray();
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const db = await getDb();
  return db
    .collection<Product>("products")
    .findOne({ slug }, { projection: { _id: 0 } });
}

export async function getProductById(id: string): Promise<Product | null> {
  const db = await getDb();
  return db
    .collection<Product>("products")
    .findOne({ id }, { projection: { _id: 0 } });
}

export async function createProduct(input: {
  name: string;
  subtitle: string;
  description: string;
  fabricCare: string;
  category: "women" | "men";
  isNewArrival: boolean;
  isFeatured: boolean;
  priceCents: number;
  compareAtPriceCents?: number | null;
  images: string[];
  colors: { name: string; hex: string }[];
  sizes: string[];
  stock: number;
  sku: string;
}): Promise<Product> {
  const db = await getDb();
  const id = `prod_${crypto.randomBytes(5).toString("hex")}`;
  const baseSlug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const slug = `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`;
  const doc: Product = {
    id,
    slug,
    name: input.name,
    subtitle: input.subtitle,
    description: input.description,
    fabricCare: input.fabricCare,
    category: input.category,
    isNewArrival: input.isNewArrival,
    isFeatured: input.isFeatured,
    priceCents: input.priceCents,
    compareAtPriceCents: input.compareAtPriceCents ?? null,
    images: input.images,
    colors: input.colors,
    sizes: input.sizes,
    stock: input.stock,
    sku: input.sku,
    rating: 5.0,
    reviewCount: 0,
    createdAt: new Date().toISOString(),
  };

  await db.collection<Product>("products").insertOne({ ...doc });
  return doc;
}

export async function updateProduct(
  id: string,
  patch: Partial<{
    name: string;
    subtitle: string;
    priceCents: number;
    stock: number;
    isNewArrival: boolean;
    isFeatured: boolean;
    category: "women" | "men";
  }>
): Promise<Product | null> {
  const db = await getDb();
  const updateFields: Record<string, unknown> = {};
  if (patch.name !== undefined) updateFields.name = patch.name;
  if (patch.subtitle !== undefined) updateFields.subtitle = patch.subtitle;
  if (patch.priceCents !== undefined) updateFields.priceCents = patch.priceCents;
  if (patch.stock !== undefined) updateFields.stock = patch.stock;
  if (patch.isNewArrival !== undefined) updateFields.isNewArrival = patch.isNewArrival;
  if (patch.isFeatured !== undefined) updateFields.isFeatured = patch.isFeatured;
  if (patch.category !== undefined) updateFields.category = patch.category;

  if (Object.keys(updateFields).length > 0) {
    const res = await db
      .collection<Product>("products")
      .updateOne({ id }, { $set: updateFields });
    if (res.matchedCount === 0) return null;
  }

  return getProductById(id);
}

export async function deleteProduct(id: string): Promise<boolean> {
  const db = await getDb();
  const res = await db.collection<Product>("products").deleteOne({ id });
  return res.deletedCount > 0;
}

export async function getReviewsForProduct(productId: string): Promise<Review[]> {
  const db = await getDb();
  return db
    .collection<Review>("reviews")
    .find({ productId }, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function getRecentReviews(limit = 6): Promise<Review[]> {
  const db = await getDb();
  const reviews = await db
    .collection<Review>("reviews")
    .find({}, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();

  const productIds = Array.from(new Set(reviews.map((r) => r.productId)));
  if (productIds.length === 0) return reviews;

  const products = await db
    .collection<Product>("products")
    .find({ id: { $in: productIds } }, { projection: { _id: 0, id: 1, name: 1 } })
    .toArray();
  const nameMap = new Map(products.map((p) => [p.id, p.name]));

  return reviews.map((r) => ({
    ...r,
    productName: nameMap.get(r.productId) ?? r.productName,
  }));
}

export async function addReview(input: {
  productId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
}): Promise<Review> {
  const db = await getDb();
  const normalizedRating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const doc: Review = {
    id: `rev_${crypto.randomBytes(5).toString("hex")}`,
    productId: input.productId,
    authorName: input.authorName,
    rating: normalizedRating,
    title: input.title,
    comment: input.comment,
    verifiedPurchase: true,
    createdAt: new Date().toISOString(),
  };

  const reviewsCol = db.collection<Review>("reviews");
  await reviewsCol.insertOne({ ...doc });

  const productReviews = await reviewsCol
    .find({ productId: input.productId }, { projection: { _id: 0, rating: 1 } })
    .toArray();
  const count = productReviews.length;
  const avg =
    count > 0
      ? productReviews.reduce((sum, r) => sum + r.rating, 0) / count
      : 5;

  await db.collection<Product>("products").updateOne(
    { id: input.productId },
    {
      $set: {
        rating: Math.round(avg * 10) / 10,
        reviewCount: count,
      },
    }
  );

  return doc;
}

export async function findUserByEmail(
  email: string
): Promise<UserDoc | null> {
  const db = await getDb();
  const normalized = email.trim().toLowerCase();
  return db.collection<UserDoc>("users").findOne(
    { email: new RegExp(`^${escapeRegex(normalized)}$`, "i") },
    { projection: { _id: 0 } }
  );
}

export async function getUserById(id: string): Promise<User | null> {
  const db = await getDb();
  const doc = await db
    .collection<UserDoc>("users")
    .findOne({ id }, { projection: { _id: 0, passwordHash: 0 } });
  return doc ?? null;
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<User> {
  const db = await getDb();
  const doc: UserDoc = {
    id: `usr_${crypto.randomBytes(5).toString("hex")}`,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    passwordHash: hashPassword(input.password),
    role: "customer",
    phone: input.phone ?? "",
    address: "",
    city: "",
    postalCode: "",
    country: "India",
    createdAt: new Date().toISOString(),
  };
  await db.collection<UserDoc>("users").insertOne({ ...doc });
  return stripPassword(doc);
}

export async function upsertOAuthUser(input: {
  name: string;
  email: string;
}): Promise<User> {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    return stripPassword(existing);
  }
  const randomPassword = crypto.randomBytes(24).toString("hex");
  return createUser({
    name: input.name || input.email.split("@")[0] || "BINAPANI Client",
    email: input.email,
    password: randomPassword,
  });
}

export async function updateUserProfile(
  id: string,
  patch: Partial<{
    name: string;
    phone: string;
    address: string;
    city: string;
    postalCode: string;
    country: string;
  }>
): Promise<User | null> {
  const db = await getDb();
  const updateFields: Record<string, string> = {};
  if (patch.name !== undefined) updateFields.name = patch.name;
  if (patch.phone !== undefined) updateFields.phone = patch.phone;
  if (patch.address !== undefined) updateFields.address = patch.address;
  if (patch.city !== undefined) updateFields.city = patch.city;
  if (patch.postalCode !== undefined) updateFields.postalCode = patch.postalCode;
  if (patch.country !== undefined) updateFields.country = patch.country;

  if (Object.keys(updateFields).length > 0) {
    const res = await db
      .collection<UserDoc>("users")
      .updateOne({ id }, { $set: updateFields });
    if (res.matchedCount === 0) return null;
  }

  return getUserById(id);
}

export async function createOrder(input: {
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  shippingMethod: "standard" | "express";
  paymentMethod: "card" | "upi" | "cod";
  paymentStatus: "Paid" | "Pending";
  paymentIntentId: string;
  promoCode: string | null;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  items: Array<{
    productId: string;
    productSlug: string;
    productName: string;
    image: string;
    color: string;
    size: string;
    quantity: number;
    unitPriceCents: number;
  }>;
}): Promise<Order> {
  const db = await getDb();
  const id = `ord_${crypto.randomBytes(6).toString("hex")}`;
  const orderNumber = `BNP-${Math.floor(105000 + Math.random() * 890000)}`;
  const trackingCode = `BD-${Math.floor(10000000 + Math.random() * 89999999)}-IN`;
  const carrier =
    input.shippingMethod === "express"
      ? "BlueDart Atelier Express"
      : "Delhivery Priority Ground";
  const now = new Date().toISOString();

  const orderItems: OrderItem[] = input.items.map((item) => ({
    id: `oi_${crypto.randomBytes(5).toString("hex")}`,
    orderId: id,
    productId: item.productId,
    productSlug: item.productSlug,
    productName: item.productName,
    image: item.image,
    color: item.color,
    size: item.size,
    quantity: item.quantity,
    unitPriceCents: item.unitPriceCents,
  }));

  const doc: Order = {
    id,
    orderNumber,
    userId: input.userId,
    customerName: input.customerName,
    customerEmail: input.customerEmail.toLowerCase(),
    customerPhone: input.customerPhone,
    shippingAddress: input.shippingAddress,
    shippingCity: input.shippingCity,
    shippingPostalCode: input.shippingPostalCode,
    shippingCountry: input.shippingCountry,
    shippingMethod: input.shippingMethod,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    paymentIntentId: input.paymentIntentId,
    promoCode: input.promoCode,
    subtotalCents: input.subtotalCents,
    discountCents: input.discountCents,
    shippingCents: input.shippingCents,
    taxCents: input.taxCents,
    totalCents: input.totalCents,
    status: "Placed",
    carrier,
    trackingCode,
    createdAt: now,
    updatedAt: now,
    items: orderItems,
  };

  await db.collection<Order>("orders").insertOne({ ...doc });

  const productsCol = db.collection<Product>("products");
  await Promise.all(
    input.items.map((item) =>
      productsCol.updateOne({ id: item.productId }, [
        {
          $set: {
            stock: { $max: [0, { $subtract: ["$stock", item.quantity] }] },
          },
        },
      ])
    )
  );

  return doc;
}

export async function getOrderByNumber(
  orderNumber: string,
  email?: string
): Promise<Order | null> {
  const db = await getDb();
  const filter: Record<string, unknown> = {
    orderNumber: new RegExp(`^${escapeRegex(orderNumber.trim())}$`, "i"),
  };
  if (email) {
    filter.customerEmail = new RegExp(`^${escapeRegex(email.trim())}$`, "i");
  }
  return db
    .collection<Order>("orders")
    .findOne(filter, { projection: { _id: 0 } });
}

export async function listOrdersForUser(
  userId: string,
  email: string
): Promise<Order[]> {
  const db = await getDb();
  return db
    .collection<Order>("orders")
    .find(
      {
        $or: [
          { userId },
          { customerEmail: new RegExp(`^${escapeRegex(email.trim())}$`, "i") },
        ],
      },
      { projection: { _id: 0 } }
    )
    .sort({ createdAt: -1 })
    .toArray();
}

export async function listAllOrders(): Promise<Order[]> {
  const db = await getDb();
  return db
    .collection<Order>("orders")
    .find({}, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
  trackingCode?: string
): Promise<Order | null> {
  const db = await getDb();
  const updateFields: Record<string, unknown> = {
    status,
    updatedAt: new Date().toISOString(),
  };
  if (trackingCode) {
    updateFields.trackingCode = trackingCode;
  }

  const res = await db
    .collection<Order>("orders")
    .updateOne({ id }, { $set: updateFields });
  if (res.matchedCount === 0) return null;

  return db
    .collection<Order>("orders")
    .findOne({ id }, { projection: { _id: 0 } });
}

export async function addSubscriber(
  email: string
): Promise<{ created: boolean }> {
  const db = await getDb();
  const normalized = email.trim().toLowerCase();
  const subscribersCol = db.collection<SubscriberDoc>("subscribers");
  const existing = await subscribersCol.findOne(
    { email: new RegExp(`^${escapeRegex(normalized)}$`, "i") },
    { projection: { _id: 1 } }
  );
  if (existing) return { created: false };

  await subscribersCol.insertOne({
    id: `sub_${crypto.randomBytes(5).toString("hex")}`,
    email: normalized,
    createdAt: new Date().toISOString(),
  });
  return { created: true };
}

export async function getAdminMetrics() {
  const db = await getDb();
  const [orders, products, usersCount, reviewsCount] = await Promise.all([
    listAllOrders(),
    listProducts(),
    db.collection<UserDoc>("users").countDocuments(),
    db.collection<Review>("reviews").countDocuments(),
  ]);

  const nonCancelled = orders.filter((o) => o.status !== "Cancelled");
  const totalRevenueCents = nonCancelled.reduce(
    (sum, o) => sum + o.totalCents,
    0
  );
  const avgOrderValueCents =
    nonCancelled.length > 0
      ? Math.round(totalRevenueCents / nonCancelled.length)
      : 0;
  const lowStockProducts = products.filter((p) => p.stock <= 15);

  const categorySales: Record<string, number> = { women: 0, men: 0 };
  for (const ord of nonCancelled) {
    for (const item of ord.items ?? []) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod) {
        categorySales[prod.category] =
          (categorySales[prod.category] ?? 0) +
          item.unitPriceCents * item.quantity;
      }
    }
  }

  return {
    totalRevenueCents,
    ordersCount: orders.length,
    avgOrderValueCents,
    productsCount: products.length,
    usersCount,
    reviewsCount,
    lowStockProducts,
    categorySales,
    recentOrders: orders.slice(0, 12),
  };
}
