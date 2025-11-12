const locations = {
  "Metro Manila": [
    "Manila",
    "Quezon City",
    "Makati",
    "Pasig",
    "Taguig",
    "Caloocan",
    "Parañaque",
    "Las Piñas",
    "Mandaluyong",
    "Marikina",
    "Muntinlupa",
    "Valenzuela",
    "San Juan",
    "Navotas",
  ],
  Cavite: ["Bacoor", "Dasmariñas", "Imus", "General Trias", "Kawit"],
  Laguna: ["Calamba", "Santa Rosa", "San Pedro", "Biñan", "Los Baños"],
  Bulacan: ["Malolos", "Baliuag", "Meycauayan", "San Jose del Monte"],
  Batangas: ["Batangas City", "Lipa", "Tanauan", "Nasugbu", "Sto. Tomas"],
  Rizal: ["Antipolo", "Taytay", "Cainta", "Binangonan", "Angono"],
};

const provinceSelect = document.getElementById("province");
const citySelect = document.getElementById("city");

Object.keys(locations).forEach((province) => {
  const opt = document.createElement("option");
  opt.value = province;
  opt.textContent = province;
  provinceSelect.appendChild(opt);
});

provinceSelect.addEventListener("change", () => {
  const selectedProvince = provinceSelect.value;
  citySelect.innerHTML = '<option value="">Select City/Municipality</option>';
  if (selectedProvince && locations[selectedProvince]) {
    locations[selectedProvince].forEach((city) => {
      const opt = document.createElement("option");
      opt.value = city;
      opt.textContent = city;
      citySelect.appendChild(opt);
    });
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const confirmBtn = document.querySelector(".confirm-order");
  const paymentOptions = document.querySelectorAll("input[name='payment']");
  const shippingForm = document.querySelector(".shipping-form");

  const summarySubtotal = document.getElementById("summarySubtotal");
  const summaryShipping = document.getElementById("summaryShipping");
  const summaryTotal = document.getElementById("summaryTotal");
  const orderList = document.querySelector(".order-list");

  const orderItems = JSON.parse(localStorage.getItem("orderItems")) || [];
  const orderSummary = JSON.parse(localStorage.getItem("orderSummary")) || null;

  if (orderItems.length === 0 || !orderSummary) {
    alert("No active order found. Please create a new order first.");
    window.location.href = "/order";
    return;
  }

  orderList.innerHTML = orderItems
    .map(
      (item) => `
      <div class="order-item">
        <img src="${item.img}" alt="${item.name}" />
        <div>
          <h4>${item.name}</h4>
          <p>Qty: ${item.qty}</p>
          <p>₱${(item.price * item.qty).toFixed(2)}</p>
        </div>
      </div>
    `
    )
    .join("");

  summarySubtotal.textContent = `₱${orderSummary.subtotal.toFixed(2)}`;
  summaryShipping.textContent = `₱${orderSummary.shipping.toFixed(2)}`;
  summaryTotal.textContent = `₱${orderSummary.total.toFixed(2)}`;

  function validateForm() {
    const requiredFields = shippingForm.querySelectorAll("input[required]");
    let allFilled = true;
    requiredFields.forEach((field) => {
      if (field.value.trim() === "") allFilled = false;
    });
    const paymentSelected = Array.from(paymentOptions).some(
      (opt) => opt.checked
    );
    return allFilled && paymentSelected;
  }

  function updateConfirmButton() {
    if (validateForm()) {
      confirmBtn.disabled = false;
      confirmBtn.style.opacity = "1";
      confirmBtn.style.cursor = "pointer";
      confirmBtn.style.backgroundColor = "#004aad";
    } else {
      confirmBtn.disabled = true;
      confirmBtn.style.opacity = "0.6";
      confirmBtn.style.cursor = "not-allowed";
      confirmBtn.style.backgroundColor = "#7f9edc";
    }
  }

  shippingForm.addEventListener("input", updateConfirmButton);
  paymentOptions.forEach((opt) =>
    opt.addEventListener("change", updateConfirmButton)
  );
  updateConfirmButton();

  confirmBtn.addEventListener("click", async () => {
    if (!validateForm()) {
      alert("Please complete all required fields and choose a payment method!");
      return;
    }

    const selectedPayment = document.querySelector(
      "input[name='payment']:checked"
    ).value;
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) {
      alert("Please log in to place an order.");
      return;
    }

    const shippingData = {
      customer_name: shippingForm.querySelector("input[name='full_name']")
        .value,
      phone: shippingForm.querySelector("input[name='phone']").value,
      email: shippingForm.querySelector("input[name='email']").value,
      address: shippingForm.querySelector("input[name='address']").value,
      province: document.getElementById("province").value,
      city: document.getElementById("city").value,
      barangay: document.getElementById("barangay").value,
      zip_code: shippingForm.querySelector("input[name='zip']").value,
    };

    const formattedItems = orderItems.map((item) => ({
      product_name: item.name,
      quantity: item.qty,
      price: item.price,
      image_url: item.img,
    }));

    const payload = {
      user_id: user.id,
      payment_method: selectedPayment,
      items: formattedItems,
      subtotal: orderSummary.subtotal,
      shipping_fee: orderSummary.shipping,
      total: orderSummary.total,
      ...shippingData,
    };

    try {
      const response = await fetch("http://127.0.0.1:5000/place-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log("SERVER RESPONSE:", data);

      if (!data.success) {
        alert(data.message);
        return;
      }

      const successContainer = document.createElement("div");
      successContainer.classList.add("success-popup");

      const codNote =
        selectedPayment === "cod"
          ? `<p style="color:#004aad; margin-top:8px;">Please prepare payment upon delivery.</p>`
          : "";

      successContainer.innerHTML = `
        <div style="
          background:white;
          padding:35px;
          border-radius:12px;
          box-shadow:0 6px 18px rgba(0,0,0,0.15);
          max-width:420px;
          margin:auto;
          text-align:center;
          font-family:'Kanit',sans-serif;
        ">
          <div style="font-size:55px;color:#2ecc71;">✔️</div>
          <h2 style="color:#004aad;margin-bottom:10px;">Order Placed Successfully!</h2>
          <p style="color:#333;">Thank you for your order, <strong>${
            user.name
          }</strong>!</p>

          <div style="
            background:#eef4ff;
            padding:15px;
            border-radius:10px;
            margin-top:15px;
            margin-bottom:15px;
          ">
            <p><strong>Order Total:</strong> ₱${orderSummary.total.toFixed(
              2
            )}</p>
            <p><strong>Payment Method:</strong> ${
              selectedPayment.charAt(0).toUpperCase() + selectedPayment.slice(1)
            }</p>
            ${codNote}
          </div>

          <div style="margin-top:15px;">
            <div class="spinner" style="
              margin:auto;
              border:4px solid #f3f3f3;
              border-top:4px solid #004aad;
              border-radius:50%;
              width:35px;
              height:35px;
              animation: spin 1s linear infinite;
            "></div>
            <p class="redirect-msg" style="margin-top:10px;color:#666;">Saving your order...</p>
          </div>
        </div>

        <style>
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        </style>
      `;

      document.body.innerHTML = "";
      document.body.appendChild(successContainer);

      const redirectMsg = successContainer.querySelector(".redirect-msg");

      setTimeout(() => {
        redirectMsg.textContent = "Order saved successfully!";
      }, 2500);

      setTimeout(() => {
        redirectMsg.textContent = "Redirecting to order page...";
      }, 4500);

      setTimeout(() => {
        localStorage.removeItem("orderItems");
        localStorage.removeItem("orderSummary");
        window.location.href = "/order";
      }, 6500);
    } catch (err) {
      console.error("Error placing order:", err);
      alert("Server error. Please try again.");
    }
  });
});
