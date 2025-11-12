document.addEventListener("DOMContentLoaded", () => {
  const addButtons = document.querySelectorAll(".add-btn");
  const billItemsContainer = document.querySelector(".bill-items");
  const emptyMessage = document.querySelector(".empty-message");
  const summary = document.querySelector(".bill-summary");
  const placeOrderBtn = document.querySelector(".place-order");

  function updateDateTime() {
    const now = new Date();
    const dateString = now.toLocaleDateString("en-PH", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const timeString = now.toLocaleTimeString("en-PH", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
    document.getElementById("todayDate").textContent = dateString;
    document.getElementById("currentTime").textContent = timeString;
  }
  updateDateTime();
  setInterval(updateDateTime, 1000);

  function checkCart() {
    const isEmpty = billItemsContainer.children.length === 0;
    emptyMessage.style.display = isEmpty ? "block" : "none";
    updatePlaceOrderButton();
  }

  addButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".product-card");
      const name = card.querySelector("h3").textContent;
      const price = parseFloat(
        card.querySelector(".price").textContent.replace("₱", "")
      );
      const img = card.querySelector("img").src;

      const existing = [...billItemsContainer.children].find(
        (item) => item.querySelector("h4")?.textContent === name
      );

      if (existing) {
        const qty = existing.querySelector(".quantity span");
        qty.textContent = parseInt(qty.textContent) + 1;
      } else {
        const row = document.createElement("div");
        row.classList.add("bill-row");
        row.innerHTML = `
          <img src="${img}" alt="${name}" />
          <div class="bill-info">
            <h4>${name}</h4>
            <p>₱${price.toFixed(2)}</p>
          </div>
          <div class="quantity">
            <button class="minus">-</button>
            <span>1</span>
            <button class="plus">+</button>
            <button class="delete">🗑️</button>
          </div>
        `;
        billItemsContainer.appendChild(row);
      }

      updateTotals();
      checkCart();
    });
  });

  function updateTotals() {
    const rows = billItemsContainer.querySelectorAll(".bill-row");
    let subtotal = 0;

    rows.forEach((row) => {
      const price = parseFloat(
        row.querySelector("p").textContent.replace("₱", "")
      );
      const qty = parseInt(row.querySelector(".quantity span").textContent);
      subtotal += price * qty;
    });

    const shipping = subtotal > 0 ? 25 : 0;
    const total = subtotal + shipping;

    summary.innerHTML = `
      <p>Subtotal: ₱${subtotal.toFixed(2)}</p>
      <p>Shipping Fee: ₱${shipping.toFixed(2)}</p>
      <h3>Total: ₱${total.toFixed(2)}</h3>
    `;
  }

  billItemsContainer.addEventListener("click", (e) => {
    if (e.target.classList.contains("plus")) {
      const qty = e.target.parentElement.querySelector("span");
      qty.textContent = parseInt(qty.textContent) + 1;
      updateTotals();
    }

    if (e.target.classList.contains("minus")) {
      const qty = e.target.parentElement.querySelector("span");
      const value = parseInt(qty.textContent);
      if (value > 1) {
        qty.textContent = value - 1;
      } else {
        e.target.closest(".bill-row").remove();
      }
      updateTotals();
      checkCart();
    }

    if (e.target.classList.contains("delete")) {
      e.target.closest(".bill-row").remove();
      updateTotals();
      checkCart();
    }
  });

  checkCart();

  function updatePlaceOrderButton() {
    const hasItems =
      billItemsContainer.querySelectorAll(".bill-row").length > 0;
    if (!hasItems) {
      placeOrderBtn.disabled = true;
      placeOrderBtn.style.opacity = "0.6";
      placeOrderBtn.style.cursor = "not-allowed";
    } else {
      placeOrderBtn.disabled = false;
      placeOrderBtn.style.opacity = "1";
      placeOrderBtn.style.cursor = "pointer";
    }
  }

  if (placeOrderBtn) {
    placeOrderBtn.addEventListener("click", () => {
      const billRows = document.querySelectorAll(".bill-row");

      if (billRows.length === 0) {
        alert("Your order is empty! Please add items before placing an order.");
        return;
      }

      const items = [];
      billRows.forEach((row) => {
        const name = row.querySelector("h4").textContent;
        const price = parseFloat(
          row.querySelector("p").textContent.replace("₱", "")
        );
        const qty = parseInt(row.querySelector(".quantity span").textContent);
        const img = row.querySelector("img").src;
        items.push({ name, price, qty, img });
      });

      let subtotal = 0;
      items.forEach((i) => (subtotal += i.price * i.qty));
      const shipping = subtotal > 0 ? 25 : 0;
      const total = subtotal + shipping;

      localStorage.setItem("orderItems", JSON.stringify(items));
      localStorage.setItem(
        "orderSummary",
        JSON.stringify({ subtotal, shipping, total })
      );

      setTimeout(() => {
        window.location.href = "/order-summary";
      }, 300);
    });
  }
});
