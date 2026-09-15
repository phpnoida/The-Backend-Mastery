/**
 * Phase 2 — Query Practice
 * Topic: 06 — $lookup Joins
 *
 * Operators covered: $lookup (simple + pipeline form), $unwind, $match after $lookup
 *
 * MongoDB has no foreign-key enforcement — $lookup is how you join collections.

 * Note: In MongoDB, Left Outer Joins are used about 90% of the time. Since MongoDB uses a document-based structure, you rarely need full outer joins or complex right joins. If you want an Inner Join, you simply follow the $lookup stage with a $match stage to filter out empty results.
 * 
 * 
 * Examples
 * const posts = await Post.aggregate([
  {
    $lookup: {
      from: "users",          // Target collection (always lowercase plural in MongoDB)
      localField: "authorId",  // Field in the Post collection
      foreignField: "_id",     // Field in the User collection
      as: "authorDetails"      // Output array field name
    }
  }
]);

 Left Outer Join + Flattening (Simulating a 1:1 Join)
const orders = await Order.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  // Flatten the array into an object
  { $unwind: "$user" } 
]);

How to Turn a Left Join into an Inner Join
const activeOrders = await Order.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" },
  // This turns it into an Inner Join by filtering out missing users
  { $match: { "user": { $ne: null } } } 
]);


 *
 * Rules:
 * - Write every answer cold.
 * - Run with: npx tsx practice/phase2-queries/06-lookup-joins.ts
 */

import mongoose from "mongoose";
import Order from "../../src/modules/order/order.model.js";
import Product from "../../src/modules/product/product.model.js";
import Review from "../../src/modules/reviews/review.model.js";
import InventoryItem from "../../src/modules/inventory/inventory.model.js";
import Customer from "../../src/modules/customer/customer.model.js";
import ProductVariant from "../../src/modules/product/variant.model.js";
import Category from "../../src/modules/category/category.model.js";
import Supplier from "../../src/modules/supplier/supplier.model.js";

await mongoose.connect("mongodb://localhost:27017/backend-mastery-dev");
console.log("Connected\n");

// ─── Q1 ──────────────────────────────────────────────────────────────────────
// Get all orders with the customer's full document joined in.
// Start from orders, join → customers on customerId.
// Return: customerName (snapshot), customer.tier, customer.loyaltyPoints, totalAmount, status.
// Limit to 5 results.
// Collections: orders → customers
// Stages: $lookup, $unwind (to flatten the joined array), $project, $limit

// YOUR ANSWER:
const fn1 = async () => {
  const data = await Order.aggregate([
    {
      $lookup: {
        from: "customers",
        localField: "customerId",
        foreignField: "_id",
        as: "customers",
      },
    },
    {
      $unwind: "$customers",
    },
    {
      $project: {
        customerName: "$customers.name",
        tier: "$customer.tier",
        loyaltyPoints: "$csutomer.loyaltyPoints",
        status: "$status",
        totalAmount: "$totalAmount",
      },
    },
    {
      $limit: 5,
    },
  ]);
  console.log("data--->", JSON.stringify(data, null, 2));
};
// await fn1();

// ─── Q2 ──────────────────────────────────────────────────────────────────────
// Get all products with their brand name joined in.
// Start from products, join → brands on brand field.
// Return: product name, startingPrice, status, brand.name, brand.countryOfOrigin.
// Only active products.
// Collections: products → brands
// Stages: $match, $lookup, $unwind, $project

// YOUR ANSWER:
const fn2 = async () => {
  const data = await Product.aggregate([
    {
      $lookup: {
        from: "brands",
        localField: "brand",
        foreignField: "_id",
        as: "brands",
      },
    },
    {
      $unwind: "$brands",
    },
    // product name, startingPrice, status, brand.name, brand.countryOfOrigin.
    {
      $project: {
        productName: "$name",
        startingPrice: "$startingPrice",
        status: 1,
        brandName: "$brands.name",
        countryOfOrigin: "$brands.countryOfOrigin",
      },
    },
    {
      $limit: 5,
    },
  ]);
  console.log("data--->", JSON.stringify(data, null, 2));
};
// await fn2();

// ─── Q3 ──────────────────────────────────────────────────────────────────────
// Get all reviews with the reviewer's name and the variant's skuCode joined in.
// Start from reviews.
// Return: rating, title, customer.name, variant.skuCode, variant.attributes.
// Collections: reviews → customers, reviews → productvariants
// Stages: two $lookups, two $unwinds, $project

// YOUR ANSWER:
const fn3 = async () => {
  const data = await Review.aggregate([
    {
      $lookup: {
        from: "customers",
        localField: "customerId",
        foreignField: "_id",
        as: "customers",
      },
    },
    {
      $unwind: "$customers",
    },
    {
      $lookup: {
        from: "productvariants",
        localField: "variantId",
        foreignField: "_id",
        as: "productVariant",
      },
    },
    {
      $unwind: "$productVariant",
    },

    {
      $limit: 1,
    },
  ]);
  console.log("data--->", JSON.stringify(data, null, 2));
};
// await fn3();

// ─── Q4 ──────────────────────────────────────────────────────────────────────
// Get all products with their category name AND the parent category name.
// (Category has a self-reference: parentCategory → Category)
// This needs two $lookups: one for the category, one for the parent category.
// Return: product name, category.name, parentCategory.name.
// Collections: products → categories → categories (self-join)
// Stages: $lookup (products→categories), $unwind, $lookup (categories→categories), $unwind, $project

// YOUR ANSWER:
const fn4 = async () => {
  const data = await Product.aggregate([
    {
      $lookup: {
        from: "categories",
        localField: "category",
        foreignField: "_id",
        as: "category",
      },
    },
    {
      $unwind: {
        path: "$category",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $lookup: {
        from: "categories",
        localField: "category.parentCategory",
        foreignField: "_id",
        as: "parentCategory",
      },
    },
    {
      $unwind: {
        path: "$parentCategory",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $limit: 1,
    },
  ]);
  console.log("data---->", JSON.stringify(data, null, 2));
};
// await fn4();

// ─── Q5 ──────────────────────────────────────────────────────────────────────
// Low stock report with full context:
// Get all inventory items where quantityAvailable < reorderLevel,
// joined with warehouse name and variant skuCode.
// Return: variant.skuCode, warehouse.name, quantityAvailable, reorderLevel.
// Collections: inventoryitems → warehouses, inventoryitems → productvariants
// Stages: $match ($expr), $lookup (×2), $unwind (×2), $project

// YOUR ANSWER:
const fn5 = async () => {
  const data = await InventoryItem.aggregate([
    {
      $match: {
        $expr: { $gt: ["$reorderLevel", "$quantityAvailable"] },
      },
    },
    {
      $lookup: {
        from: "warehouses",
        localField: "warehouseId",
        foreignField: "_id",
        as: "warehouses",
      },
    },
    {
      $unwind: {
        path: "$warehouses",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $lookup: {
        from: "productvariants",
        localField: "productVariantId",
        foreignField: "_id",
        as: "variants",
      },
    },
    {
      $unwind: {
        path: "$variants",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $limit: 1,
    },
  ]);
  console.log("data--->", JSON.stringify(data, null, 2));
};
// await fn5();

// ─── Q6 ──────────────────────────────────────────────────────────────────────
// Find all orders placed by "gold" or "platinum" customers.
// Start from orders, join → customers, filter after join on customer.tier.
// Return: customerName, customer.tier, totalAmount, status.
// Collections: orders → customers
// Stages: $lookup, $unwind, $match (AFTER $lookup on joined field), $project

// YOUR ANSWER:
const fn6 = async () => {
  const data = await Order.aggregate([
    {
      $lookup: {
        from: "customers",
        localField: "customerId",
        foreignField: "_id",
        as: "customer",
      },
    },
    {
      $unwind: {
        path: "$customer",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $match: {
        "customer.tier": { $in: ["gold", "platinum"] },
      },
    },
    {
      $limit: 1,
    },
  ]);
  console.log("data---->", JSON.stringify(data, null, 2));
};
// await fn6();

// ─── Q7 ──────────────────────────────────────────────────────────────────────
// Get each product variant with its parent product's name and seller's businessName.
// Start from productvariants.
// Return: variant name, skuCode, attributes, mrp, product.name, seller.businessName.
// Collections: productvariants → products → sellers
// Stages: $lookup (variants→products), $unwind, $lookup (products→sellers), $unwind, $project

// YOUR ANSWER:
const fn7 = async () => {
  const data = await ProductVariant.aggregate([
    {
      $lookup: {
        from: "products",
        localField: "productId",
        foreignField: "_id",
        as: "product",
      },
    },

    {
      $unwind: {
        path: "$product",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $lookup: {
        from: "sellers",
        localField: "product.seller",
        foreignField: "_id",
        as: "seller",
      },
    },
    {
      $unwind: {
        path: "$seller",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $limit: 1,
    },
  ]);
  console.log("data---->", JSON.stringify(data, null, 2));
};
await fn7();

// ─── Q8 ──────────────────────────────────────────────────────────────────────
// Get each supplier with the full details of every variant they supply.
// Use the pipeline form of $lookup (because Supplier.products is an array of IDs).
// Return: supplier companyName, and an array of { skuCode, mrp, sellingPrice } for each variant.
// Collections: suppliers → productvariants
// Stages: $lookup (pipeline form with $in), $project
// Hint: pipeline form — { from: "productvariants", let: { variantIds: "$products" },
//         pipeline: [{ $match: { $expr: { $in: ["$_id", "$$variantIds"] } } }], as: "variantDetails" }

// YOUR ANSWER:

await mongoose.disconnect();
console.log("\nDone.");
