document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.getElementById("logoutBtn");
  if (!logoutBtn) return;

  logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();

    try {
      localStorage.clear();
      sessionStorage.clear();

      const res = await fetch("/logout", { method: "GET", cache: "no-store" });

      if (res.redirected) {
        window.location.href = res.url;
      } else {
        window.location.href = "/";
      }
    } catch (err) {
      console.error("Logout failed:", err);
      window.location.href = "/";
    }
  });
});
