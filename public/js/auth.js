function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute("data-theme");
  const targetTheme = currentTheme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", targetTheme);
  localStorage.setItem("dulles_theme", targetTheme);
}

document.addEventListener("DOMContentLoaded", () => {
  const savedTheme = localStorage.getItem("dulles_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  const toggle = document.getElementById("theme-toggle");
  if (toggle) toggle.checked = (savedTheme === "dark");

  updateNavAuth();
});

function checkAdmin() {
  return localStorage.getItem("dulles_admin_logged_in") === "true";
}

function loginAdmin(password) {
  if (password === "viking123") {
    localStorage.setItem("dulles_admin_logged_in", "true");
    localStorage.setItem("lastActivityTime", Date.now().toString());
    return true;
  }
  return false;
}

function logoutAdmin() {
  localStorage.removeItem("dulles_admin_logged_in");
  localStorage.removeItem("lastActivityTime");
  window.location.reload();
}

function updateNavAuth() {
  const container = document.getElementById("auth-nav-container");
  if (!container) return;

  if (checkAdmin()) {
    container.innerHTML = `
      <span style="color:white; margin-right:5px; font-size:0.85rem;">Admin</span>
      <button class="btn btn-secondary" onclick="logoutAdmin()">Logout</button>
    `;
  } else {
    container.innerHTML = `<a href="login.html" class="btn btn-login">Login</a>`;
  }
}

const INACTIVITY_LIMIT_MS = 30 * 60 * 1000; // 30 minutes
let inactivityTimer;

function isLoggedIn() {
  return localStorage.getItem("dulles_admin_logged_in") === "true" || !!localStorage.getItem("currentUser");
}

function saveUnsavedClubDraft() {
  const editForm = document.getElementById("edit-club-form");
  if (!editForm) return;

  const urlParams = new URLSearchParams(window.location.search);
  const clubId = urlParams.get("id");
  if (!clubId) return;

  const checkedCats = Array.from(editForm.querySelectorAll('input[name="admin-category"]:checked'))
    .map(cb => cb.value);

  const draftData = {
    clubId,
    categories: checkedCats,
    fields: {},
    timestamp: Date.now()
  };

  const inputs = editForm.querySelectorAll("input, textarea, select");
  inputs.forEach(el => {
    if (el.name === "admin-category") return;
    const key = el.id || el.name;
    if (!key) return;
    draftData.fields[key] = (el.type === "checkbox" || el.type === "radio") ? el.checked : el.value;
  });

  localStorage.setItem("dulles_edit_draft", JSON.stringify(draftData));
}

function handleSessionTimeout() {
  if (!isLoggedIn()) return;

  saveUnsavedClubDraft();

  localStorage.removeItem("dulles_admin_logged_in");
  localStorage.removeItem("currentUser");
  localStorage.removeItem("lastActivityTime");

  sessionStorage.setItem("dulles_redirect_after_login", window.location.href);
  window.location.href = "login.html?reason=timeout";
}

function resetInactivityTimer() {
  if (!isLoggedIn()) return;

  const now = Date.now();
  const lastActivity = parseInt(localStorage.getItem("lastActivityTime") || now, 10);

  if (now - lastActivity > INACTIVITY_LIMIT_MS) {
    handleSessionTimeout();
    return;
  }

  localStorage.setItem("lastActivityTime", now.toString());
  clearTimeout(inactivityTimer);
  inactivityTimer = setTimeout(handleSessionTimeout, INACTIVITY_LIMIT_MS);
}

document.addEventListener("DOMContentLoaded", () => {
  if (isLoggedIn()) {
    resetInactivityTimer();
    ["mousemove", "mousedown", "keydown", "scroll", "touchstart"].forEach(evt => {
      document.addEventListener(evt, resetInactivityTimer, { passive: true });
    });
  }

  // Display timeout banner on login.html if redirected due to inactivity
  const params = new URLSearchParams(window.location.search);
  if (params.get("reason") === "timeout") {
    const hasDraft = !!localStorage.getItem("dulles_edit_draft");
    const banner = document.createElement("div");
    banner.style.cssText = "background:#fff3cd; color:#856404; border:1px solid #ffeeba; padding:0.85rem 1rem; border-radius:6px; margin-bottom:1rem; font-size:0.92rem;";
    banner.innerHTML = hasDraft
      ? "<strong>Session Expired:</strong> You were logged out after 30 minutes of inactivity. Log back in to restore your unsaved club edits."
      : "<strong>Session Expired:</strong> You were logged out after 30 minutes of inactivity. Please log back in to continue.";

    const loginForm = document.querySelector("form");
    if (loginForm) {
      loginForm.parentNode.insertBefore(banner, loginForm);
    }
  }
});