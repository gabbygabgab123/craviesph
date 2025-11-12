document.addEventListener("DOMContentLoaded", () => {
  const loginModal = document.getElementById("loginModal");
  const createModal = document.getElementById("createModal");
  const forgotModal = document.getElementById("forgotModal");
  const userButton = document.getElementById("userButton");
  const userDropdown = document.getElementById("userDropdown");
  const dropdownMenu = document.getElementById("dropdownMenu");
  const logoutBtn = document.getElementById("logoutBtn");
  const mainOrderBtn = document.getElementById("mainOrderBtn");
  const navOrderBtn = document.getElementById("navOrderBtn");

  const closeLogin = document.querySelector(".close-btn");
  const closeCreate = document.querySelector(".close-create");
  const closeForgot = document.querySelector(".close-forgot");

  const openCreateLink = document.getElementById("openCreate");
  const forgotLink = document.querySelector(".form-options a");

  const passwordField = document.getElementById("password");
  const createPass = document.getElementById("createPass");
  const confirmPass = document.getElementById("confirmPass");
  const newPass = document.getElementById("newPass");
  const confirmNewPass = document.getElementById("confirmNewPass");

  const showPassword = document.getElementById("showPassword");
  const showCreatePass = document.getElementById("showCreatePass");
  const showForgotPass = document.getElementById("showForgotPass");

  const sendOtp = document.getElementById("sendOtp");
  const sendOtpForgot = document.getElementById("sendOtpForgot");

  function setUserLoggedIn(name) {
    if (userButton) {
      userButton.textContent = `Hi, ${name} 👋`;
      userButton.classList.add("logged-in");
    }
    if (dropdownMenu) dropdownMenu.style.display = "block";
  }

  function setUserLoggedOut() {
    if (userButton) {
      userButton.textContent = "Log In";
      userButton.classList.remove("logged-in");
    }
    if (dropdownMenu) dropdownMenu.classList.remove("show");
  }

  function updateUserButton() {
    const userData = JSON.parse(localStorage.getItem("user"));
    if (userData && userData.name) {
      setUserLoggedIn(userData.name);
    } else {
      setUserLoggedOut();
      if (userButton) userButton.textContent = "Log In";
      if (navOrderBtn) navOrderBtn.style.display = "none";
    }
  }

  function updateOrderButtons() {
    const userData = JSON.parse(localStorage.getItem("user"));
    const isLoggedIn = userData && userData.name;

    if (isLoggedIn) {
      if (navOrderBtn) navOrderBtn.style.display = "inline-block";
      if (mainOrderBtn) {
        mainOrderBtn.textContent = "Order Now";
        mainOrderBtn.onclick = () =>
          (window.location.href = "http://127.0.0.1:5000/order");
      }
    } else {
      if (navOrderBtn) navOrderBtn.style.display = "none";
      if (mainOrderBtn) {
        mainOrderBtn.textContent = "Sign in to Order";
        mainOrderBtn.onclick = () => {
          if (loginModal) {
            loginModal.style.display = "flex";
            loginModal.classList.add("fade-in");
          }
        };
      }
    }
  }

  updateUserButton();
  updateOrderButtons();

  if (userButton) {
    userButton.addEventListener("click", (e) => {
      e.stopPropagation();
      const isLoggedIn = userButton.classList.contains("logged-in");
      if (isLoggedIn) {
        dropdownMenu.classList.toggle("show");
      } else {
        if (loginModal) loginModal.style.display = "flex";
      }
    });
  }

  window.addEventListener("click", (e) => {
    if (!e.target.closest(".user-dropdown")) {
      dropdownMenu.classList.remove("show");
    }
  });

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        localStorage.clear();
        sessionStorage.clear();
        setUserLoggedOut();
        updateOrderButtons();
        dropdownMenu.classList.remove("show");

        const res = await fetch("/logout", { method: "GET" });
        if (res.redirected) {
          window.location.href = res.url;
        } else {
          window.location.href = "/";
        }
      } catch (err) {
        console.error("Logout error:", err);
        alert("Something went wrong while logging out.");
      }
    });
  }

  if (closeLogin)
    closeLogin.addEventListener("click", () => {
      loginModal.style.display = "none";
    });

  if (closeCreate)
    closeCreate.addEventListener("click", () => {
      createModal.style.display = "none";
      loginModal.style.display = "flex";
    });

  if (closeForgot)
    closeForgot.addEventListener("click", () => {
      forgotModal.style.display = "none";
      loginModal.style.display = "flex";
    });

  if (openCreateLink)
    openCreateLink.addEventListener("click", (e) => {
      e.preventDefault();
      loginModal.style.display = "none";
      createModal.style.display = "flex";
    });

  if (forgotLink)
    forgotLink.addEventListener("click", (e) => {
      e.preventDefault();
      loginModal.style.display = "none";
      forgotModal.style.display = "flex";
    });

  window.addEventListener("click", (e) => {
    if (e.target === loginModal) loginModal.style.display = "none";
    if (e.target === createModal) createModal.style.display = "none";
    if (e.target === forgotModal) forgotModal.style.display = "none";
  });

  if (showPassword)
    showPassword.addEventListener("change", () => {
      passwordField.type = showPassword.checked ? "text" : "password";
    });

  if (showCreatePass)
    showCreatePass.addEventListener("change", () => {
      const type = showCreatePass.checked ? "text" : "password";
      createPass.type = type;
      confirmPass.type = type;
    });

  if (showForgotPass)
    showForgotPass.addEventListener("change", () => {
      const type = showForgotPass.checked ? "text" : "password";
      newPass.type = type;
      confirmNewPass.type = type;
    });

  async function handleOtpSend(emailInputId, buttonElement, otpFieldId) {
    const email = document.getElementById(emailInputId).value.trim();
    if (!email) {
      alert("Please enter your email first!");
      return;
    }

    const emailInput = document.getElementById(emailInputId);
    emailInput.disabled = true;
    buttonElement.disabled = true;
    buttonElement.textContent = "Sending...";

    try {
      const res = await fetch("http://127.0.0.1:5000/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.success) {
        alert("OTP was successfully sent to your email!");
        if (otpFieldId) document.getElementById(otpFieldId).focus();
      } else {
        alert(data.message || "Failed to send OTP. Try again.");
      }
    } catch (error) {
      console.error("OTP Send Error:", error);
      alert("Error sending OTP. Please try again later.");
    }

    let timer = 30;
    const originalText = "Send OTP";
    const countdown = setInterval(() => {
      buttonElement.textContent = `Wait ${timer}s`;
      timer--;
      if (timer < 0) {
        clearInterval(countdown);
        buttonElement.textContent = originalText;
        buttonElement.disabled = false;
        emailInput.disabled = false;
      }
    }, 1000);
  }

  if (sendOtp)
    sendOtp.addEventListener("click", () => {
      handleOtpSend("email", sendOtp, "otp");
    });

  if (sendOtpForgot)
    sendOtpForgot.addEventListener("click", () => {
      handleOtpSend("forgotEmail", sendOtpForgot, "otpForgot");
    });

  const resetPassBtn = document.querySelector("#forgotModal .btn-login-modal");
  if (resetPassBtn) {
    resetPassBtn.addEventListener("click", async () => {
      const email = document.getElementById("forgotEmail").value.trim();
      const otp = document.getElementById("otpForgot").value.trim();
      const newPass = document.getElementById("newPass").value.trim();
      const confirmNewPass = document
        .getElementById("confirmNewPass")
        .value.trim();

      if (!email || !otp || !newPass || !confirmNewPass) {
        alert("Please fill in all fields.");
        return;
      }

      if (newPass !== confirmNewPass) {
        alert("Passwords do not match. Please confirm your new password.");
        return;
      }

      try {
        const res = await fetch("http://127.0.0.1:5000/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, otp, new_password: newPass }),
        });

        const data = await res.json();
        alert(data.message);

        if (data.success) {
          forgotModal.style.display = "none";
          if (loginModal) {
            document.getElementById("username").value = email;
            loginModal.style.display = "flex";
          }
        }
      } catch (error) {
        console.error("Reset password error:", error);
        alert("Failed to reset password.");
      }
    });
  }

  const createAccountBtn = document.querySelector(
    "#createModal .btn-login-modal"
  );
  if (createAccountBtn) {
    createAccountBtn.addEventListener("click", async () => {
      const name = document.getElementById("name").value.trim();
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("createPass").value.trim();
      const confirmPassword = document
        .getElementById("confirmPass")
        .value.trim();
      const otp = document.getElementById("otp").value.trim();

      if (!name || !email || !password || !confirmPassword || !otp) {
        alert("Please fill in all fields, including OTP!");
        return;
      }

      if (password !== confirmPassword) {
        alert("Passwords do not match. Please confirm your password.");
        return;
      }

      try {
        const res = await fetch("/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, otp }),
        });

        const data = await res.json();
        if (data && data.success) {
          alert(data.message || "Account created!");
          createModal.style.display = "none";
          if (loginModal) {
            document.getElementById("username").value = email;
            loginModal.style.display = "flex";
          }
        } else {
          alert(data.message || "Failed to create account.");
        }
      } catch (error) {
        console.error("Error:", error);
        alert("Something went wrong while creating your account.");
      }
    });
  }

  const loginSubmitBtn = document.querySelector("#loginModal .btn-login-modal");
  if (loginSubmitBtn) {
    loginSubmitBtn.addEventListener("click", async () => {
      const email = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value.trim();

      if (!email || !password) {
        alert("Please enter your email and password.");
        return;
      }

      try {
        const res = await fetch("http://127.0.0.1:5000/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (data.success) {
          alert("Login successful!");
          loginModal.style.display = "none";
          localStorage.setItem("user", JSON.stringify(data.user));
          setUserLoggedIn(data.user.name);
          updateOrderButtons();

          if (data.redirect) {
            window.location.href = data.redirect;
          }
        } else {
          alert(data.message || "Invalid email or password!");
        }
      } catch (error) {
        console.error("Error:", error);
        alert("Something went wrong while logging in.");
      }
    });
  }
});
