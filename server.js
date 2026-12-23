const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();
const PORT = 4000;
const JWT_SECRET = "progree_super_secret_key_2026";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const db = new sqlite3.Database("./store.db", (err) => {
  if (err) console.error("Database error:", err.message);
  else console.log("Connected to local SQLite store database.");
});

// Create tables and starter products
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total REAL NOT NULL,
      payment_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.get("SELECT COUNT(*) AS count FROM products", (err, row) => {
    if (!err && row.count === 0) {
      const stmt = db.prepare("INSERT INTO products (name, price, stock) VALUES (?, ?, ?)");
      stmt.run("Wireless Mouse", 25.00, 10);
      stmt.run("Mechanical Keyboard", 65.00, 6);
      stmt.run("USB-C Hub", 30.00, 8);
      stmt.run("Laptop Stand", 40.00, 5);
      stmt.finalize();
    }
  });
});

// Middleware to check JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Please log in first." });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Session expired. Please log in again." });
    req.user = user;
    next();
  });
}

// Register a new user with hashed password
app.post("/api/auth/register", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || password.length < 4) {
    return res.status(400).json({ error: "Enter a valid email and a password (at least 4 characters)." });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  db.run("INSERT INTO users (email, password) VALUES (?, ?)", [email.trim(), hashedPassword], function (err) {
    if (err) return res.status(400).json({ error: "This email is already registered." });
    const token = jwt.sign({ id: this.lastID, email: email.trim() }, JWT_SECRET, { expiresIn: "2h" });
    res.status(201).json({ token, email: email.trim() });
  });
});

// Log in existing user
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
    if (err || !user) return res.status(401).json({ error: "Invalid email or password." });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Invalid email or password." });

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "2h" });
    res.json({ token, email: user.email });
  });
});

// Get all products with live stock
app.get("/api/products", (req, res) => {
  db.all("SELECT * FROM products", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Sandbox checkout and inventory update
app.post("/api/checkout", authenticateToken, (req, res) => {
  const { items, cardNumber } = req.body;
  if (!items || items.length === 0) {
    return res.status(400).json({ error: "Your cart is empty." });
  }
  if (!cardNumber || cardNumber.replace(/\s+/g, "").length < 12) {
    return res.status(400).json({ error: "Enter a valid test card number (e.g. 4242 4242 4242 4242)." });
  }

  db.all("SELECT * FROM products", [], (err, products) => {
    if (err) return res.status(500).json({ error: err.message });

    let total = 0;
    for (const item of items) {
      const product = products.find((p) => p.id === item.id);
      if (!product) return res.status(404).json({ error: `Product ID ${item.id} not found.` });
      if (product.stock < item.quantity) {
        return res.status(400).json({ error: `Not enough stock for ${product.name}. Only ${product.stock} left.` });
      }
      total += product.price * item.quantity;
    }

    // Deduct stock for each purchased item
    const updateStmt = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?");
    items.forEach((item) => {
      updateStmt.run(item.quantity, item.id);
    });
    updateStmt.finalize();

    // Generate sandbox payment ID and save order
    const paymentId = "pi_sandbox_" + Date.now();
    db.run(
      "INSERT INTO orders (user_id, total, payment_id) VALUES (?, ?, ?)",
      [req.user.id, total, paymentId],
      function (orderErr) {
        if (orderErr) return res.status(500).json({ error: orderErr.message });
        res.json({
          message: "Payment successful! Inventory updated.",
          orderId: this.lastID,
          paymentId,
          total: total.toFixed(2)
        });
      }
    );
  });
});

app.listen(PORT, () => {
  console.log(`E-Commerce server running at http://localhost:${PORT}`);
});