// Vercel Serverless Function: /api/orders
// Works with Upstash Redis REST API (UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN)
// Falls back to temporary in-memory store if env vars are not configured yet.

const STAFF_PIN = process.env.STAFF_PIN || "1234";
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const ORDERS_KEY = "juicy_orders";

let memoryOrders = [];

async function redisCommand(command, ...args) {
  const res = await fetch(`${REDIS_URL}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REDIS_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify([command, ...args])
  });
  if (!res.ok) {
    throw new Error(`Redis error: ${res.status}`);
  }
  const data = await res.json();
  return data.result;
}

async function getOrders() {
  if (REDIS_URL && REDIS_TOKEN) {
    const raw = await redisCommand("GET", ORDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  }
  return memoryOrders;
}

async function saveOrders(orders) {
  if (REDIS_URL && REDIS_TOKEN) {
    await redisCommand("SET", ORDERS_KEY, JSON.stringify(orders));
  } else {
    memoryOrders = orders;
  }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-staff-pin");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    // POST /api/orders -> Create a new order (public for customers)
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const { customerName, phone, address, paymentMethod, notes, items, total } = body || {};

      if (!customerName || !phone || !address || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "بيانات الطلب غير مكتملة" });
      }

      const orders = await getOrders();
      const newOrder = {
        id: `JCY-${1001 + orders.length}`,
        createdAt: new Date().toLocaleString("ar-EG", { timeZone: "Africa/Cairo" }),
        customerName,
        phone,
        address,
        paymentMethod: paymentMethod || "الدفع عند الاستلام",
        notes: notes || "",
        items,
        total,
        status: "جديد"
      };

      orders.unshift(newOrder);
      await saveOrders(orders);
      return res.status(201).json({ order: newOrder });
    }

    // Staff-only endpoints below
    const pin = req.headers["x-staff-pin"] || req.query.pin;
    if (pin !== STAFF_PIN) {
      return res.status(401).json({ error: "غير مصرح: رمز الموظف غير صحيح" });
    }

    // GET /api/orders -> List all orders
    if (req.method === "GET") {
      const orders = await getOrders();
      return res.status(200).json({ orders });
    }

    // PATCH /api/orders -> Update order status
    if (req.method === "PATCH") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      const { id, status } = body || {};
      const orders = await getOrders();
      const target = orders.find((o) => o.id === id);
      if (!target) {
        return res.status(404).json({ error: "الطلب غير موجود" });
      }
      target.status = status;
      await saveOrders(orders);
      return res.status(200).json({ order: target });
    }

    // DELETE /api/orders -> Delete an order
    if (req.method === "DELETE") {
      const id = req.query.id || (req.body && req.body.id);
      const orders = await getOrders();
      const filtered = orders.filter((o) => o.id !== id);
      await saveOrders(filtered);
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
