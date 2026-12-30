const STAFF_PIN = "1234";

const loginScreen = document.getElementById("loginScreen");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("loginForm");
const pinInput = document.getElementById("pinInput");
const loginError = document.getElementById("loginError");
const logoutBtn = document.getElementById("logoutBtn");

const ordersList = document.getElementById("ordersList");
const orderSearch = document.getElementById("orderSearch");

let activeStatus = "all";
let searchQuery = "";

function checkAuth() {
  if (sessionStorage.getItem("juicy_staff_auth") === "true") {
    loginScreen.classList.add("hidden");
    dashboard.classList.remove("hidden");
    renderDashboard();
  } else {
    loginScreen.classList.remove("hidden");
    dashboard.classList.add("hidden");
  }
}

function getStaffPin() {
  return sessionStorage.getItem("juicy_staff_pin") || STAFF_PIN;
}

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const enteredPin = pinInput.value.trim();
  if (enteredPin === STAFF_PIN) {
    sessionStorage.setItem("juicy_staff_auth", "true");
    sessionStorage.setItem("juicy_staff_pin", enteredPin);
    loginError.textContent = "";
    pinInput.value = "";
    checkAuth();
  } else {
    loginError.textContent = "رمز الدخول غير صحيح! جرب 1234";
  }
});

logoutBtn.addEventListener("click", () => {
  sessionStorage.removeItem("juicy_staff_auth");
  sessionStorage.removeItem("juicy_staff_pin");
  checkAuth();
});

async function fetchOrders() {
  try {
    const res = await fetch("/api/orders", {
      headers: { "x-staff-pin": getStaffPin() }
    });
    if (!res.ok) throw new Error("API unavailable");
    const data = await res.json();
    return data.orders || [];
  } catch {
    return JSON.parse(localStorage.getItem("juicy_orders") || "[]");
  }
}

async function renderDashboard() {
  const orders = await fetchOrders();

  // Stats
  document.getElementById("statTotal").textContent = orders.length;
  document.getElementById("statNew").textContent = orders.filter((o) => o.status === "جديد").length;
  document.getElementById("statProcessing").textContent = orders.filter((o) => o.status === "قيد التجهيز").length;
  const revenue = orders
    .filter((o) => o.status !== "ملغي")
    .reduce((sum, o) => sum + (o.total || 0), 0);
  document.getElementById("statRevenue").textContent = `${revenue} ج.م`;

  // Filter
  const filtered = orders.filter((o) => {
    const matchStatus = activeStatus === "all" || o.status === activeStatus;
    const matchSearch =
      !searchQuery ||
      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customerName.includes(searchQuery) ||
      o.phone.includes(searchQuery);
    return matchStatus && matchSearch;
  });

  if (filtered.length === 0) {
    ordersList.innerHTML = `<div class="order-card" style="text-align:center; color:#6c5862;">لا توجد طلبات حالياً 📦</div>`;
    return;
  }

  ordersList.innerHTML = filtered
    .map(
      (order) => `
    <article class="order-card">
      <div class="order-top">
        <div>
          <span class="order-id">${order.id}</span>
          <span class="order-date"> • ${order.createdAt}</span>
        </div>
        <span class="status-badge">${order.status}</span>
      </div>

      <div class="order-grid">
        <div class="order-info">
          <p><strong>👤 العميل:</strong> ${order.customerName}</p>
          <p><strong>📱 الموبايل:</strong> ${order.phone}</p>
          <p><strong>📍 العنوان:</strong> ${order.address}</p>
          <p><strong>💳 الدفع:</strong> ${order.paymentMethod}</p>
          ${order.notes ? `<p><strong>📝 ملاحظات:</strong> ${order.notes}</p>` : ""}
        </div>

        <div class="order-items">
          <h4>🛍️ المنتجات المطلوبة:</h4>
          <ul>
            ${order.items
              .map(
                (item) => `
              <li>
                <span>${item.name} (×${item.qty})</span>
                <strong>${item.price * item.qty} ج.م</strong>
              </li>
            `
              )
              .join("")}
          </ul>
        </div>
      </div>

      <div class="order-bottom">
        <span class="order-total">الإجمالي: ${order.total} ج.م</span>
        <div class="order-actions">
          <select class="status-select" onchange="updateOrderStatus('${order.id}', this.value)">
            <option value="جديد" ${order.status === "جديد" ? "selected" : ""}>جديد</option>
            <option value="قيد التجهيز" ${order.status === "قيد التجهيز" ? "selected" : ""}>قيد التجهيز</option>
            <option value="تم التوصيل" ${order.status === "تم التوصيل" ? "selected" : ""}>تم التوصيل</option>
            <option value="ملغي" ${order.status === "ملغي" ? "selected" : ""}>ملغي</option>
          </select>
          <button class="delete-btn" onclick="deleteOrder('${order.id}')">حذف</button>
        </div>
      </div>
    </article>
  `
    )
    .join("");
}

window.updateOrderStatus = async function (orderId, newStatus) {
  try {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-staff-pin": getStaffPin()
      },
      body: JSON.stringify({ id: orderId, status: newStatus })
    });
    if (!res.ok) throw new Error("API unavailable");
  } catch {
    const orders = JSON.parse(localStorage.getItem("juicy_orders") || "[]");
    const target = orders.find((o) => o.id === orderId);
    if (target) {
      target.status = newStatus;
      localStorage.setItem("juicy_orders", JSON.stringify(orders));
    }
  }
  renderDashboard();
};

window.deleteOrder = async function (orderId) {
  try {
    const res = await fetch(`/api/orders?id=${encodeURIComponent(orderId)}`, {
      method: "DELETE",
      headers: { "x-staff-pin": getStaffPin() }
    });
    if (!res.ok) throw new Error("API unavailable");
  } catch {
    const orders = JSON.parse(localStorage.getItem("juicy_orders") || "[]").filter(
      (o) => o.id !== orderId
    );
    localStorage.setItem("juicy_orders", JSON.stringify(orders));
  }
  renderDashboard();
};

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeStatus = btn.dataset.status;
    renderDashboard();
  });
});

orderSearch.addEventListener("input", (e) => {
  searchQuery = e.target.value.trim();
  renderDashboard();
});

// Live sync when customer places an order in another tab
window.addEventListener("storage", (e) => {
  if (e.key === "juicy_orders") {
    renderDashboard();
  }
});

checkAuth();
