const addBtn = document.getElementById("addProductBtn");
const modal = document.getElementById("productModal");
const closeModal = document.getElementById("closeModal");
const form = document.getElementById("productForm");
const modalTitle = document.getElementById("modalTitle");
const previewImage = document.getElementById("previewImage");
const previewContainer = document.getElementById("previewContainer");
const saveBtn = document.getElementById("saveBtn");
const productTableBody = document.getElementById("productTableBody");

let editMode = false;

addBtn.addEventListener("click", () => {
  editMode = false;
  modalTitle.textContent = "Add Product";
  form.reset();
  document.getElementById("product_id").value = "";
  previewImage.src = "";
  previewImage.hidden = true;
  modal.style.display = "block";
});

closeModal.addEventListener("click", () => {
  modal.style.display = "none";
});

window.addEventListener("click", (event) => {
  if (event.target === modal) modal.style.display = "none";
});

document.getElementById("image").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      previewImage.src = ev.target.result;
      previewImage.hidden = false;
    };
    reader.readAsDataURL(file);
  }
});

async function loadProducts() {
  try {
    const res = await fetch("/api/products");
    const data = await res.json();
    if (!data.success) throw new Error("Failed to load products");

    productTableBody.innerHTML = data.products
      .map(
        (p) => `
      <tr>
        <td>${p.id}</td>
        <td>${
          p.image_url
            ? `<img src="${p.image_url}" width="60" height="60" style="border-radius:10px;">`
            : "—"
        }</td>
        <td>${p.name}</td>
        <td>${p.description || "—"}</td>
        <td>${parseFloat(p.price).toFixed(2)}</td>
        <td>
          <button class="edit-btn"
            onclick="openEditModal(${p.id}, '${p.name.replaceAll(
          "'",
          "\\'"
        )}', '${(p.description || "").replaceAll("'", "\\'")}', ${p.price}, '${
          p.image_url || ""
        }')">
            <i class="fas fa-edit"></i>
          </button>
        </td>
      </tr>`
      )
      .join("");
  } catch (err) {
    console.error("Error loading products:", err);
  }
}

window.openEditModal = function (id, name, description, price, image_url) {
  editMode = true;
  modalTitle.textContent = "Edit Product";
  modal.style.display = "block";

  document.getElementById("product_id").value = id;
  document.getElementById("name").value = name;
  document.getElementById("description").value = description;
  document.getElementById("price").value = price;

  if (image_url) {
    previewImage.src = image_url;
    previewImage.hidden = false;
  } else {
    previewImage.hidden = true;
  }
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(form);
  const id = formData.get("product_id");
  const url = editMode ? `/api/products/${id}` : "/api/products";

  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  try {
    const res = await fetch(url, {
      method: "POST",
      body: formData,
    });
    const data = await res.json();

    alert(data.message);
    if (data.success) {
      modal.style.display = "none";
      await loadProducts();
    }
  } catch (err) {
    alert("Error saving product.");
    console.error(err);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save";
  }
});

document.addEventListener("DOMContentLoaded", loadProducts);
