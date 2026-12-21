### 2. `seed_and_queries.mongosh.js`

```javascript
// BDMA Assignment 1 — NCR Food Delivery Operations (SYNTHETIC DATA)
// Run with: mongosh < seed_and_queries.mongosh.js

use("ncr_deliveries");

// 1. Create collections with schema validation (orders_clean)
db.createCollection("customers");
db.createCollection("restaurants");
db.createCollection("orders_raw");

db.createCollection("orders_clean", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["_id", "customerId", "restaurantId", "status", "orderedAt", "pricing", "delivery"],
      properties: {
        status: { enum: ["placed", "preparing", "out_for_delivery", "delivered", "cancelled"] },
        "pricing.totalInr": { bsonType: ["double", "int", "long"], minimum: 0 },
        "delivery.isSynthetic": { bsonType: "bool" }
      }
    }
  }
});

// 2. Seed reference & order data
db.customers.insertMany([
  { _id: "CUST-101", name: "Rohan Verma", city: "Gurugram", membershipTier: "one_plus" },
  { _id: "CUST-102", name: "Meera Nair", city: "New Delhi", membershipTier: "standard" }
]);

db.restaurants.insertMany([
  { _id: "REST-201", name: "Tandoor & Dough Kitchen", zone: "NCR-South", cuisineTags: ["North Indian", "Pizza"], rating: 4.4 },
  { _id: "REST-202", name: "Burger & Roll Co.", zone: "NCR-West", cuisineTags: ["Burgers", "Snacks"], rating: 4.1 }
]);

db.orders_clean.insertMany([
  {
    _id: "ORD-9001",
    customerId: "CUST-101",
    restaurantId: "REST-201",
    status: "delivered",
    orderedAt: ISODate("2026-12-18T14:20:00Z"),
    items: [{ sku: "SKU-PIZ-01", name: "Farmhouse Pizza", qty: 1, unitPriceInr: 420 }],
    pricing: { subtotalInr: 420, deliveryFeeInr: 35, discountInr: 50, totalInr: 405 },
    delivery: { city: "Gurugram", etaMinutes: 32, isSynthetic: true }
  },
  {
    _id: "ORD-9002",
    customerId: "CUST-102",
    restaurantId: "REST-202",
    status: "delivered",
    orderedAt: ISODate("2026-12-19T13:30:00Z"),
    items: [{ sku: "SKU-BRG-02", name: "Crispy Paneer Burger", qty: 2, unitPriceInr: 180 }],
    pricing: { subtotalInr: 360, deliveryFeeInr: 25, discountInr: 0, totalInr: 385 },
    delivery: { city: "New Delhi", etaMinutes: 28, isSynthetic: true }
  }
]);

// 3. Filter, projection, sorting, and count
print("--- Filtered Orders (Gurugram, >= 350 INR) ---");
printjson(
  db.orders_clean.find(
    { "delivery.city": "Gurugram", "pricing.totalInr": { $gte: 350 } },
    { _id: 1, customerId: 1, "pricing.totalInr": 1, orderedAt: 1 }
  ).sort({ orderedAt: -1 }).toArray()
);

print("--- Delivered Synthetic Order Count ---");
print(db.orders_clean.countDocuments({ status: "delivered", "delivery.isSynthetic": true }));

// 4. Relationship-aware query (join orders_clean -> customers & restaurants)
print("--- Relationship-Aware Invoice View ---");
printjson(
  db.orders_clean.aggregate([
    { $match: { status: "delivered" } },
    { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "customer" } },
    { $lookup: { from: "restaurants", localField: "restaurantId", foreignField: "_id", as: "restaurant" } },
    { $unwind: "$customer" },
    { $unwind: "$restaurant" },
    {
      $project: {
        _id: 0,
        orderId: "$_id",
        customerName: "$customer.name",
        tier: "$customer.membershipTier",
        restaurantName: "$restaurant.name",
        totalInr: "$pricing.totalInr"
      }
    },
    { $sort: { totalInr: -1 } }
  ]).toArray()
);
