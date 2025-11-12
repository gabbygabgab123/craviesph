document.addEventListener("DOMContentLoaded", () => {
  if (!window.location.pathname.includes("admin-useraccount")) return;

  const searchInput = document.getElementById("searchInput");
  const filterButtons = document.querySelectorAll(".filter-btn");
  const tableBody = document.querySelector("tbody");

  let currentRole = "user";

  async function fetchUsers(role = "", search = "") {
    try {
      const res = await fetch(
        `/api/search_user?q=${encodeURIComponent(search)}&role=${role}`
      );
      if (!res.ok) throw new Error("❌ Failed to fetch users");
      const users = await res.json();

      tableBody.innerHTML = "";

      if (!users.length) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="5" style="padding:30px; color:#888">
              (No matching users)
            </td>
          </tr>`;
        return;
      }

      users.forEach((user) => {
        tableBody.innerHTML += `
          <tr>
            <td>${user.id}</td>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.password}</td>
            <td>${user.role}</td>
          </tr>`;
      });
    } catch (err) {
      console.error("⚠️ Error fetching users:", err);
    }
  }

  fetchUsers(currentRole);

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentRole = btn.getAttribute("data-role");
      fetchUsers(currentRole, searchInput.value.trim());
    });
  });

  if (searchInput) {
    searchInput.addEventListener("keyup", () => {
      fetchUsers(currentRole, searchInput.value.trim());
    });
  }
});
