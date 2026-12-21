# dbms Assignment 1 — MongoDB Basics & Data Preparation

## Domain: NCR Food Delivery Operations (`ncr_deliveries`)

* **What one document represents:** In the primary `orders` collection, one document represents a single food delivery order placed through a dispatch platform across the Delhi–NCR corridor (Delhi, Gurugram, Faridabad, Bhiwani).
* **How the dataset was created:** A synthetic dataset of 12 raw order records (plus supporting `customers` and `restaurants` collections) was generated in `mongosh`/JSON for this assignment, explicitly labeled as **SYNTHETIC DATA**.
* **Generation rules:**
  * Order IDs follow `ORD-XXXX`; timestamps use ISO-8601 UTC (`ISODate`).
  * Totals are computed as `subtotal + deliveryFee - discount`, with `currency: "INR"`.
  * Statuses are drawn from `["placed", "preparing", "out_for_delivery", "delivered", "cancelled"]`.
  * Deliberate data-quality defects were injected into the raw staging batch (`orders_raw`) to demonstrate cleaning and validation before/after.

---

## 1. Relationships & Schema Design

* **Embedded vs. Referenced Rationale:**
  * **Referenced (`customerId`, `restaurantId`):** Customers and restaurants update independently and are queried on their own; referencing prevents write amplification and avoids duplicating profile data across every order.
  * **Embedded (`items[]`, `pricing`, `delivery`):** Line-item names/prices at checkout time are immutable historical snapshots (so menu price edits don't rewrite past invoices), and they are always read together with the order in a single document fetch.

```text
customers (_id)  <----[customerId (ref)]----+
                                            |
                                        orders (_id)
                                          ├── items[]      (embedded)
                                          ├── pricing      (embedded)
                                          └── delivery     (embedded)
                                            |
restaurants (_id) <---[restaurantId (ref)]--+
