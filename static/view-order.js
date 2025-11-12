document.addEventListener("DOMContentLoaded", async () => {
  const user = JSON.parse(localStorage.getItem("user"));

  if (!user) {
    alert("⚠️ Please log in to view your orders.");
    window.location.href = "/";
    return;
  }

  const userButton = document.getElementById("userButton");
  if (userButton) userButton.textContent = `Hi, ${user.name} 👋`;

  try {
    const res = await fetch(`/latest-order/${user.id}`);
    if (!res.ok) {
      alert("Server error fetching order.");
      return;
    }

    const data = await res.json();
    if (!data.success) {
      document.getElementById("orderItemsList").innerHTML =
        "<p>No current order found.</p>";
      return;
    }

    const order = data.order;
    const items = order.items || [];

    const orderItemsList = document.getElementById("orderItemsList");
    orderItemsList.innerHTML = items
      .map(
        (item) => `
        <div class="order-item">
          <img src="${item.image_url || ""}" alt="${item.product_name || ""}" />
          <div>
            <h4>${item.product_name || ""}</h4>
            <p>Qty: ${item.quantity || 0}</p>
            <p>₱${((item.price || 0) * (item.quantity || 0)).toFixed(2)}</p>
          </div>
        </div>
      `
      )
      .join("");

    document.getElementById("subtotal").textContent = `₱${(
      order.subtotal || 0
    ).toFixed(2)}`;
    document.getElementById("shipping").textContent = `₱${(
      order.shipping_fee || 0
    ).toFixed(2)}`;
    document.getElementById("total").textContent = `₱${(
      order.total || 0
    ).toFixed(2)}`;

    document.getElementById("customerName").textContent =
      order.customer_name || "";
    document.getElementById("address").textContent = order.address || "";
    document.getElementById("barangay").textContent = order.barangay || "";
    document.getElementById("city").textContent = order.city || "";
    document.getElementById("province").textContent = order.province || "";
    document.getElementById("zipCode").textContent = order.zip_code || "";
  } catch (err) {
    console.error("❌ Error fetching order:", err);
    alert("Server error fetching order.");
  }
});

const orderTabs = document.querySelectorAll(".order-tabs .tab");
const orderSection = document.querySelector(".order-details-section");
const orderHistorySection = document.querySelector(".order-history-list");

orderTabs.forEach((tab) => {
  tab.addEventListener("click", async () => {
    orderTabs.forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");

    if (tab.textContent.includes("History")) {
      orderSection.style.display = "none";
      orderHistorySection.style.display = "block";

      const container = document.getElementById("orderHistoryContainer");
      container.innerHTML = `<p>Loading order history...</p>`;

      try {
        const user = JSON.parse(localStorage.getItem("user"));
        const res = await fetch(`/order-history/${user.id}`);
        const data = await res.json();

        if (!data.success || !data.orders?.length) {
          container.innerHTML = `<p>No previous orders found.</p>`;
          return;
        }

        container.innerHTML = data.orders
          .map((order) => {
            const date = new Date(order.order_date).toLocaleDateString(
              "en-PH",
              { year: "numeric", month: "long", day: "numeric" }
            );
            return `
              <div class="order-history-card">
                <div class="order-left">
                  <img src="/static/images/CRAVIESLOGO.jpg" alt="Order Image">
                  <div>
                    <h3>#CRPH-${order.id}</h3>
                    <p>${date}</p>
                    <p>Status: <b>${order.status}</b></p>
                  </div>
                </div>
                <div class="order-right">
                  <p><b>₱${Number(order.total).toFixed(2)}</b></p>
                  <div class="actions">
                    <button class="view-details" data-id="${order.id}">
                      View Details
                    </button>
                    <button class="view-receipt" data-id="${order.id}">
                      View Receipt
                    </button>
                  </div>
                </div>
              </div>`;
          })
          .join("");
      } catch (err) {
        console.error("❌ Error loading order history:", err);
        container.innerHTML = `<p>Server error loading history.</p>`;
      }
    } else {
      orderHistorySection.style.display = "none";
      orderSection.style.display = "flex";
    }
  });
});

document.getElementById("searchOrder").addEventListener("input", async (e) => {
  const searchQuery = e.target.value.trim();

  if (!searchQuery) {
    document.getElementById("orderHistoryContainer").innerHTML =
      "<p>Start typing to search orders...</p>";
    return;
  }

  try {
    const user = JSON.parse(localStorage.getItem("user"));
    const res = await fetch(
      `/search-orders?search=${searchQuery}&userId=${user.id}`
    );
    if (!res.ok) {
      alert("Error fetching orders.");
      return;
    }

    const data = await res.json();
    if (!data.success || !data.orders?.length) {
      document.getElementById("orderHistoryContainer").innerHTML =
        "<p>No orders found.</p>";
      return;
    }

    const container = document.getElementById("orderHistoryContainer");
    container.innerHTML = data.orders
      .map((order) => {
        const date = new Date(order.order_date).toLocaleDateString("en-PH", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
        return `
          <div class="order-history-card">
            <div class="order-left">
              <img src="/static/images/CRAVIESLOGO.jpg" alt="Order Image">
              <div>
                <h3>#CRPH-${order.id}</h3>
                <p>${date}</p>
                <p>Status: <b>${order.status}</b></p>
              </div>
            </div>
            <div class="order-right">
              <p><b>₱${Number(order.total).toFixed(2)}</b></p>
              <div class="actions">
                <button class="view-details" data-id="${
                  order.id
                }">View Details</button>
                <button class="view-receipt" data-id="${
                  order.id
                }">View Receipt</button>
              </div>
            </div>
          </div>`;
      })
      .join("");
  } catch (err) {
    console.error("Error fetching order data:", err);
    alert("Error fetching orders.");
  }
});

document.addEventListener("click", async (e) => {
  if (e.target.classList.contains("view-details")) {
    const orderId = e.target.dataset.id;

    document
      .querySelectorAll(".tab")
      .forEach((t) => t.classList.remove("active"));
    document
      .querySelector(".order-tabs .tab:first-child")
      .classList.add("active");

    orderHistorySection.style.display = "none";
    orderSection.style.display = "flex";

    try {
      const res = await fetch(`/get-order/${orderId}`);
      const data = await res.json();

      if (!data.success) {
        alert(data.message);
        return;
      }

      const order = data.order;

      const orderDetailsHTML = order.items
        .map(
          (it) => `
          <div class="order-item">
            <img src="${it.image_url}" alt="${it.product_name}">
            <div>
              <h4>${it.product_name}</h4>
              <p>Qty: ${it.quantity}</p>
              <p>₱${it.price.toFixed(2)}</p>
            </div>
          </div>`
        )
        .join("");

      document.querySelector(".order-details-card").innerHTML = `
        <h3>Order Details</h3>
        ${orderDetailsHTML}
        <hr>
        <h4>Total: ₱${order.total.toFixed(2)}</h4>
      `;

      const shippingBox =
        document.querySelector(".shipping-info-card") ||
        document.querySelector(".shipping-info-box");

      if (shippingBox) {
        shippingBox.innerHTML = `
          <h3>Shipping Information</h3>
          <p>${order.customer_name || ""}</p>
          <p>${order.address || ""}</p>
          <p>${order.barangay || ""}</p>
          <p>${order.city || ""}</p>
          <p>${order.province || ""}</p>
          <p>${order.zip_code || ""}</p>
        `;
      }
    } catch (err) {
      console.error("❌ Error fetching order:", err);
      alert("Server error fetching order.");
    }
  }

  if (e.target.classList.contains("view-receipt")) {
    const orderId = e.target.dataset.id;
    window.open(`/receipt/${orderId}`, "_blank");
  }
});
