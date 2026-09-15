/**
 * Phase 2 — Query Practice
 * Topic: 02 — Comparison Operators
 *
 * Operators covered: $gt, $gte, $lt, $lte, $eq, $ne, $in, $nin, $regex
 *
 * Rules:
 * - Write every answer cold.
 * - Run with: npx tsx practice/phase2-queries/02-comparison-operators.ts
 */

import mongoose from "mongoose";
import Customer from "../../src/modules/customer/customer.model.js";
import Seller from "../../src/modules/seller/seller.model.js";
import Staff from "../../src/modules/staff/staff.model.js";
import Product from "../../src/modules/product/product.model.js";
import Order from "../../src/modules/order/order.model.js";
import Review from "../../src/modules/reviews/review.model.js";
import InventoryItem from "../../src/modules/inventory/inventory.model.js";

await mongoose.connect("mongodb://localhost:27017/backend-mastery-dev");
console.log("Connected\n");

// ─── Q1 ──────────────────────────────────────────────────────────────────────
// Find all products with startingPrice greater than ₹5,000.
// Return: name, startingPrice. Sort by startingPrice descending.
// Collections: products
// Operators: $gt

// YOUR ANSWER:
const fn1 = async () => {
  const data = await Product.find({
    startingPrice: { $gt: 5000 },
  })
    .select("name startingPrice")
    .sort("-startingPrice")
    .lean();
  console.log("data-->", data);
};

// ─── Q2 ──────────────────────────────────────────────────────────────────────
// Find all sellers with avgRating less than 3.5.
// Return: businessName, avgRating, status.
// Collections: sellers
// Operators: $lt

// YOUR ANSWER:
const fn2 = async () => {
  const data = await Seller.find({
    avgRating: { $lt: 3.5 },
  })
    .select("businessName avgRating status")
    .lean();
  console.log("data--->", data);
};

// ─── Q3 ──────────────────────────────────────────────────────────────────────
// Find all orders where totalAmount is between ₹500 and ₹5,000 (both inclusive).
// Return: customerName, totalAmount, status.
// Collections: orders
// Operators: $gte, $lte

// YOUR ANSWER:
const fn3 = async () => {
  const data = await Order.find({
    totalAmount: { $gt: 500, $lt: 5000 },
  })
    .select("customeName totalAmount status")
    .lean();
  console.log("data--->", data);
};

// ─── Q4 ──────────────────────────────────────────────────────────────────────
// Find all products whose status is NOT "banned".
// Return: name, status.
// Collections: products
// Operators: $ne

// YOUR ANSWER:
const fn4 = async () => {
  const data = await Product.find({
    status: { $ne: "banned" },
  })
    .select("name status")
    .lean();
  console.log("data--->", data);
};

// ─── Q5 ──────────────────────────────────────────────────────────────────────
// Find all customers with loyaltyPoints between 1,000 and 3,000 (inclusive).
// Return: name, tier, loyaltyPoints.
// Collections: customers
// Operators: $gte, $lte

// YOUR ANSWER:
const fn5 = async () => {
  const data = await Customer.find({
    loyaltyPoints: { $gte: 1000, $lte: 3000 },
  })
    .select("name tier loyaltyPoints")
    .lean();
  console.log("data--->", data);
};

// ─── Q6 ──────────────────────────────────────────────────────────────────────
// Find all reviews with rating 1 or 2 (negative reviews).
// Return: customerId, rating, title, isVerified.
// Sort by rating ascending.
// Collections: reviews
// Operators: $in

// YOUR ANSWER:
const fn6 = async () => {
  const data = await Review.find({
    rating: { $in: [1, 2] },
  })
    .select("customerId rating title isVerified")
    .sort("rating")
    .lean();
  console.log("data-->", data);
};

// ─── Q7 ──────────────────────────────────────────────────────────────────────
// Find all products whose name contains the word "Pro" (case-insensitive).
// Return: name, startingPrice.
// Collections: products
// Operators: $regex

// YOUR ANSWER:
const fn7 = async () => {
  const data = await Product.find({
    name: { $regex: /Pro/ },
  })
    .select("name startingPrice")
    .lean();
  console.log("data--->", data);
};

// ─── Q8 ──────────────────────────────────────────────────────────────────────
// Find all inventory items where quantityAvailable is exactly 0 (out of stock).
// Return: productVariantId, warehouseId, quantityAvailable, quantityReserved.
// Collections: inventoryitems
// Operators: $eq (or just direct match — think about which is cleaner)

// YOUR ANSWER:
const fn8 = async () => {
  const data = await InventoryItem.find({
    quantityAvailable: 0,
  }).select("productVariantId warehouseId quantityAvailable quantityReserved");
  console.log("data--->", data);
};

// ─── Q9 ──────────────────────────────────────────────────────────────────────
// Find all staff whose role is NOT "delivery_agent" and NOT "warehouse_staff".
// Return: name, role, department.
// Collections: staffs
// Operators: $nin

// YOUR ANSWER:
const fn9 = async () => {
  const data = await Staff.find({
    role: { $nin: ["delivery_agen", "warehouse_staff"] },
  })
    .select("name role department")
    .lean();
  console.log("data---->", data);
};

// ─── Q10 ─────────────────────────────────────────────────────────────────────
// Find all orders where totalAmount is NOT between ₹0 and ₹999.
// (i.e., orders of ₹1,000 and above)
// Return: customerName, totalAmount, status.
// Collections: orders
// Operators: $gte (think — is there a simpler way than $not here?)

// YOUR ANSWER:
const fn10 = async () => {
  const data = await Order.find({
    totalAmount: { $gte: 1000 },
  })
    .select("customerName totalAmount status")
    .lean();
  console.log("data--->", data);
};
await fn10();

await mongoose.disconnect();
console.log("\nDone.");
