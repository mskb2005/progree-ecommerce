let token = localStorage.getItem("token") || "";
let userEmail = localStorage.getItem("userEmail") || "";
let cart = JSON.parse(localStorage.getItem("cart") || "[]");

const userStatus = document.getElementById("userStatus");
const authSection = document.getElementById("authSection");
const logoutBtn = document.getElementById("logoutBtn");
const authMsg = document.getElementById("authMsg");
const productGrid = document.getElementById("productGrid");
const cartList = document.getElementById("cartList");
const cartTotal = document.getElementById("cartTotal");
const checkoutMsg = document.getElementById("checkoutMsg");

function updateAuthUI() {
  if (token) {
    userStatus.textContent = `Logged in as: ${userEmail}`;
    authSection.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
  } else {
    userStatus.textContent = "Not logged in";
    authSection.classList.remove("hidden");
    logoutBtn.classList.add("hidden");
  }
}

async function handleAuth(endpoint) {
  const email = document.getElementById("emailInput").value;
  const password = document.getElementById("passwordInput").value;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();

  if (!res.ok) {
    authMsg.textContent = data.error;
    return;
  }

  token = data.token;
  userEmail = data.email;
  localStorage.setItem("token", token);
  localStorage.setItem("userEmail", userEmail);
  authMsg.textContent = "";
  updateAuthUI();
}

document.getElementById("registerBtn").addEventListener("click", () => handleAuth("/api/auth/register"));
document.getElementById("loginBtn").addEventListener("click", () => handleAuth("/api/auth/login"));

logoutBtn.addEventListener("click", () => {
  token = "";
  userEmail = "";
  localStorage.removeItem("token");
  localStorage.removeItem("userEmail");
  updateAuthUI();
});

async function loadProducts() {
  const res = await fetch("/api/products");
  const products = await res.json();
  productGrid.innerHTML = "";

  products.forEach((product) => {
    const card = document.createElement("div");
    card.className = "product-card";
    card.innerHTML = `
      <h3>${product.name}</h3>
      <p>$${product.price.toFixed(2)}</p>
      <p>Stock: <strong>${product.stock}</strong></p>
      <button class="btn-primary" ${product.stock === 0 ? "disabled" : ""}>
        ${product.stock === 0 ? "Out of Stock" : "Add to Cart"}
      </button>
    `;

    card.querySelector("button").addEventListener("click", () => addToCart(product));
    productGrid.appendChild(card);
  });
}

function saveCart() {
  localStorage.setItem("cart", JSON.stringify(cart));
  renderCart();
}

function addToCart(product) {
  const existing = cart.find((item) => item.id === product.id);
  if (existing) {
    if (existing.quantity < product.stock) existing.quantity += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price, quantity: 1 });
  }
  saveCart();
}

function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  saveCart();
}

function renderCart() {
  cartList.innerHTML = "";
  let total = 0;

  if (cart.length === 0) {
    cartList.innerHTML = "<li>Your cart is empty.</li>";
  }

  cart.forEach((item) => {
    total += item.price * item.quantity;
    const li = document.createElement("li");
    li.className = "cart-item";
    li.innerHTML = `
      <span>${item.name} x ${item.quantity} ($${(item.price * item.quantity).toFixed(2)})</span>
      <button class="btn-danger">Remove</button>
    `;
    li.querySelector("button").addEventListener("click", () => removeFromCart(item.id));
    cartList.appendChild(li);
  });

  cartTotal.textContent = total.toFixed(2);
}

document.getElementById("checkoutBtn").addEventListener("click", async () => {
  const cardNumber = document.getElementById("cardInput").value;
  checkoutMsg.textContent = "Processing...";

  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ items: cart, cardNumber })
  });
  const data = await res.json();

  if (!res.ok) {
    checkoutMsg.textContent = data.error;
    return;
  }

  checkoutMsg.textContent = `${data.message} Order #${data.orderId} (${data.paymentId})`;
  cart = [];
  saveCart();
  loadProducts();
});

updateAuthUI();
renderCart();
loadProducts();