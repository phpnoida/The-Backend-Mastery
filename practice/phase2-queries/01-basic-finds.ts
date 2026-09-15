/**
 * Phase 2 — Query Practice
 * Topic: 01 — Basic Finds
 *
 * Rules:
 * - Write every answer cold. No docs, no README, no schema-reference sheet.
 * - If stuck for 5 min: write what you want in plain English as a comment first, then attempt the syntax.
 * - Run with: npx tsx practice/phase2-queries/01-basic-finds.ts
 * - Comment out questions you haven't answered yet so the file still runs.
 */

import mongoose from "mongoose";
import Customer from "../../src/modules/customer/customer.model.js";
import Seller from "../../src/modules/seller/seller.model.js";
import Staff from "../../src/modules/staff/staff.model.js";
import Brand from "../../src/modules/brand/brand.model.js";
import Product from "../../src/modules/product/product.model.js";
import ProductVariant from "../../src/modules/product/variant.model.js";
import Warehouse from "../../src/modules/warehouse/warehouse.model.js";
import Order from "../../src/modules/order/order.model.js";

await mongoose.connect("mongodb://localhost:27017/backend-mastery-dev");
console.log("Connected\n");

// ─── Q1 ──────────────────────────────────────────────────────────────────────
// Find all active brands, sorted alphabetically by name (A → Z).
// Return: all fields.
// Collections: brands

// YOUR ANSWER:
const f1 = async () => {
  const data = await Brand.find({
    isActive: true,
  })
    .sort("name:1")
    .lean();
  console.log("data--->", data);
};

// ─── Q2 ──────────────────────────────────────────────────────────────────────
// Find all customers, return ONLY their name, email, and tier.
// Do NOT return _id.
// Collections: customers

// YOUR ANSWER:

const f2 = async () => {
  const data = await Customer.find({}).select("name email tier -_id").lean();
  console.log("customer", data);
};

// ─── Q3 ──────────────────────────────────────────────────────────────────────
// Find the single seller whose email is exactly "amit@example.com".
// (Use any email that exists in your seeded data — pick one from Compass.)
// Collections: sellers

// YOUR ANSWER:
const f3 = async () => {
  const data = await Seller.findOne({
    email: "meta68@yahoo.com",
  }).lean();
  console.log("data--->", data);
};

// ─── Q4 ──────────────────────────────────────────────────────────────────────
// Find all warehouses. Return only warehouseCode and name. No _id.
// Collections: warehouses

// YOUR ANSWER:
const fn4 = async () => {
  const data = await Warehouse.find({}).select("name -_id").lean();
  console.log("data-->", data);
};

// ─── Q5 ──────────────────────────────────────────────────────────────────────
// Find the 5 cheapest active products by startingPrice (ascending).
// Return: name and startingPrice only.
// Collections: products

// YOUR ANSWER:
const fn5 = async () => {
  const data = await Product.find().sort("startingPrice").limit(5).lean();
  console.log("data--->", data);
};

// ─── Q6 ──────────────────────────────────────────────────────────────────────
// Find all staff who are in the "tech" department AND are currently active.
// Return: name, email, department.
// Collections: staffs

// YOUR ANSWER:
const fn6 = async () => {
  const data = await Staff.find({
    department: "tech",
    isActive: true,
  }).lean();
  console.log("data--->", data);
};
// await fn6();

// ─── Q7 ──────────────────────────────────────────────────────────────────────
// Find all orders with status "delivered", sorted by createdAt descending (newest first).
// Return: customerId, customerName, totalAmount, status, createdAt.
// Collections: orders

// YOUR ANSWER:
const fn7 = async () => {
  const data = await Order.find({
    status: "delivered",
  })
    .sort("-createdAt")
    .select("customerId customerName totalAmount status createdAt")
    .lean();
  console.log("data--->", data);
};

// ─── Q8 ──────────────────────────────────────────────────────────────────────
// Find the top 10 customers sorted by loyaltyPoints descending.
// Return: name, email, tier, loyaltyPoints.
// Collections: customers

// YOUR ANSWER:
const fn8 = async () => {
  const data = await Customer.find()
    .sort("-loyaltyPoints")
    .limit(10)
    .select("name email tier loyaltyPoints")
    .lean();
  console.log("data---->", data);
};

// ─── Q9 ──────────────────────────────────────────────────────────────────────
// Find all sellers with status "suspended".
// Return: businessName, ownerName, email, status.
// Collections: sellers

// YOUR ANSWER:
const fn9 = async () => {
  const data = await Seller.find({
    status: "suspended",
  })
    .select("businessName ownerName email status")
    .lean();
  console.log("data--->", data);
};

// ─── Q10 ─────────────────────────────────────────────────────────────────────
// Find all products with status "active", sorted by avgRating descending.
// Paginate: skip first 10, return next 10.
// Return: name, avgRating, reviewCount, startingPrice.
// Collections: products

// YOUR ANSWER:
const fn10 = async () => {
  const data = await Product.find({
    status: "active",
  })
    .sort("-avgRating")
    .select("name avgRating reviewCount startingPrice")
    .skip(10)
    .limit(10)
    .lean();
  console.log("data--->", data);
};
await fn10();

await mongoose.disconnect();
console.log("\nDone.");
