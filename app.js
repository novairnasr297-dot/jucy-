const products = [
  {
    id: 1,
    name: "أحمر شفاه جوسي مات",
    category: "makeup",
    categoryLabel: "المكياج",
    price: 220,
    emoji: "💄",
    desc: "ثبات يدوم 12 ساعة بترطيب غني ولون مخملي."
  },
  {
    id: 2,
    name: "سيروم فيتامين سي المشرق",
    category: "skincare",
    categoryLabel: "العناية بالبشرة",
    price: 340,
    emoji: "🧴",
    desc: "لتفتيح البشرة وتوحيد اللون وإزالة البهتان."
  },
  {
    id: 3,
    name: "عطر جوسي روز أو دو بارفان",
    category: "perfumes",
    categoryLabel: "العطور",
    price: 590,
    emoji: "🌸",
    desc: "مزيج فاخر من الورد الدمشقي والفانيليا الدافئة."
  },
  {
    id: 4,
    name: "ماسكارا تكثيف الرموش",
    category: "makeup",
    categoryLabel: "المكياج",
    price: 260,
    emoji: "👁️",
    desc: "تمنحكِ رموشاً كثيفة وطويلة بدون تكتل."
  },
  {
    id: 5,
    name: "كريم مرطب بحمض الهيالورونيك",
    category: "skincare",
    categoryLabel: "العناية بالبشرة",
    price: 290,
    emoji: "💧",
    desc: "ترطيب عميق يدوم 24 ساعة لجميع أنواع البشرة."
  },
  {
    id: 6,
    name: "سيروم الأرجان المغربي للشعر",
    category: "haircare",
    categoryLabel: "العناية بالشعر",
    price: 310,
    emoji: "💆‍♀️",
    desc: "يمنع الهيشان ويمنح الشعر لمعاناً صحياً."
  },
  {
    id: 7,
    name: "باليت آيشادو نود جلام",
    category: "makeup",
    categoryLabel: "المكياج",
    price: 420,
    emoji: "🎨",
    desc: "12 درجة دافئة ومات تناسب الإطلالات اليومية والسهرات."
  },
  {
    id: 8,
    name: "عطر فانيليا مسك",
    category: "perfumes",
    categoryLabel: "العطور",
    price: 520,
    emoji: "✨",
    desc: "عطر ناعم وثابت بلمسة أنثوية جذابة."
  }
];

let cart = JSON.parse(localStorage.getItem("juicy_cart") || "[]");
let activeCategory = "all";
let searchQuery = "";

const productsGrid = document.getElementById("productsGrid");
const productsCountLabel = document.getElementById("productsCountLabel");
const cartCount = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const toast = document.getElementById("toast");

function renderProducts() {
  const filtered = products.filter((p) => {
    const matchCat = activeCategory === "all" || p.category === activeCategory;
    const matchSearch =
      p.name.includes(searchQuery) ||
      p.desc.includes(searchQuery) ||
      p.categoryLabel.includes(searchQuery);
    return matchCat && matchSearch;
  });

  productsCountLabel.textContent = `عرض ${filtered.length} منتج`;

  if (filtered.length === 0) {
    productsGrid.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: #6d5560;">لا توجد منتجات مطابقة لبحثكِ.</p>`;
    return;
  }

  productsGrid.innerHTML = filtered
    .map(
      (p) => `
    <article class="product-card">
      <div>
        <div class="product-img">${p.emoji}</div>
        <div class="product-cat">${p.categoryLabel}</div>
        <h3 class="product-title">${p.name}</h3>
        <p class="product-desc">${p.desc}</p>
      </div>
      <div class="product-bottom">
        <span class="product-price">${p.price} ج.م</span>
        <button class="add-btn" onclick="addToCart(${p.id})">أضيفي للسلة +</button>
      </div>
    </article>
  `
    )
    .join("");
}

function addToCart(id) {
  const product = products.find((p) => p.id === id);
  if (!product) return;
  const existing = cart.find((item) => item.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  saveAndRenderCart();
  showToast(`تمت إضافة "${product.name}" للسلة ✨`);
}

function addOfferBox() {
  const offerId = 999;
  const existing = cart.find((item) => item.id === offerId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: offerId,
      name: "بوكس العناية المتكامل من جوسي",
      price: 650,
      qty: 1
    });
  }
  saveAndRenderCart();
  showToast("تمت إضافة بوكس العناية للسلة 🎁");
}

function updateQty(id, delta) {
  const item = cart.find((i) => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter((i) => i.id !== id);
  }
  saveAndRenderCart();
}

function saveAndRenderCart() {
  localStorage.setItem("juicy_cart", JSON.stringify(cart));
  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  cartCount.textContent = totalQty;
  cartTotal.textContent = `${totalPrice} ج.م`;

  if (cart.length === 0) {
    cartItems.innerHTML = `<p style="text-align:center; color:#6d5560; margin-top:40px;">السلة فارغة حالياً 🛍️</p>`;
    return;
  }

  cartItems.innerHTML = cart
    .map(
      (item) => `
    <div class="cart-item">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <span>${item.price * item.qty} ج.م</span>
      </div>
      <div class="cart-qty">
        <button class="qty-btn" onclick="updateQty(${item.id}, -1)">-</button>
        <span>${item.qty}</span>
        <button class="qty-btn" onclick="updateQty(${item.id}, 1)">+</button>
      </div>
    </div>
  `
    )
    .join("");
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

// Event Listeners
document.querySelectorAll(".cat-card").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".cat-card").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeCategory = btn.dataset.category;
    renderProducts();
  });
});

document.getElementById("searchInput").addEventListener("input", (e) => {
  searchQuery = e.target.value.trim();
  renderProducts();
});

document.getElementById("openCartBtn").addEventListener("click", () => {
  cartDrawer.classList.add("open");
  cartOverlay.classList.add("open");
});

function closeCart() {
  cartDrawer.classList.remove("open");
  cartOverlay.classList.remove("open");
}

document.getElementById("closeCartBtn").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

const checkoutModal = document.getElementById("checkoutModal");
const checkoutForm = document.getElementById("checkoutForm");
const checkoutTotal = document.getElementById("checkoutTotal");

document.getElementById("openCheckoutBtn").addEventListener("click", () => {
  if (cart.length === 0) {
    showToast("أضيفي منتجات للسلة أولاً 🛍️");
    return;
  }
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  checkoutTotal.textContent = `${total} ج.م`;
  closeCart();
  checkoutModal.classList.add("open");
});

document.getElementById("closeCheckoutBtn").addEventListener("click", () => {
  checkoutModal.classList.remove("open");
});

checkoutForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const payload = {
    customerName: document.getElementById("custName").value.trim(),
    phone: document.getElementById("custPhone").value.trim(),
    address: document.getElementById("custAddress").value.trim(),
    paymentMethod: document.getElementById("custPayment").value,
    notes: document.getElementById("custNotes").value.trim(),
    items: cart.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
    total
  };

  let createdOrderId = "";

  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("API unavailable");
    const data = await res.json();
    createdOrderId = data.order.id;
  } catch {
    // Fallback to localStorage when running locally without Vercel server
    const orders = JSON.parse(localStorage.getItem("juicy_orders") || "[]");
    const newOrder = {
      id: `JCY-${1001 + orders.length}`,
      createdAt: new Date().toLocaleString("ar-EG"),
      ...payload,
      status: "جديد"
    };
    orders.unshift(newOrder);
    localStorage.setItem("juicy_orders", JSON.stringify(orders));
    createdOrderId = newOrder.id;
  }

  cart = [];
  saveAndRenderCart();
  checkoutForm.reset();
  checkoutModal.classList.remove("open");
  showToast(`تم استلام طلبك رقم ${createdOrderId} بنجاح! 🎉`);
});

// Initialize
renderProducts();
saveAndRenderCart();
