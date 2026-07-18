const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Serve existing static frontend
app.use(express.static(path.join(__dirname)));

// In-memory cart (for demo/testing)
// Structure: { items: [{name, price, qty}], totals: {count, total} }
const cart = {
  items: [],
};

function normalizePrice(price) {
  const n = Number(price);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100) / 100;
}

function computeTotals() {
  const count = cart.items.reduce((sum, it) => sum + it.qty, 0);
  const total = cart.items.reduce((sum, it) => sum + it.qty * it.price, 0);
  return { count, total };
}

app.get('/api/cart', (req, res) => {
  const totals = computeTotals();
  res.json({
    items: cart.items,
    ...totals,
  });
});

app.post('/api/cart/add', (req, res) => {
  const { name, price, qty } = req.body || {};

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Missing/invalid name' });
  }

  const p = normalizePrice(price);
  if (p <= 0) {
    return res.status(400).json({ error: 'Missing/invalid price' });
  }

  const q = Number(qty);
  const quantity = Number.isFinite(q) && q > 0 ? Math.floor(q) : 1;

  const cleanName = name.trim();
  const existing = cart.items.find((it) => it.name === cleanName);

  if (existing) {
    existing.qty += quantity;
  } else {
    cart.items.push({ name: cleanName, price: p, qty: quantity });
  }

  const totals = computeTotals();
  res.json({
    items: cart.items,
    ...totals,
  });
});

app.post('/api/cart/clear', (req, res) => {
  cart.items = [];
  res.json({ ...computeTotals(), items: cart.items });
});

app.listen(PORT, () => {
  console.log(`BabyBlome cart backend running at http://localhost:${PORT}`);
});

