
const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const loginMessage = document.getElementById("loginMessage");

const galleryNames = {
  "home-hero": "Homepage – hero",
  "home-philosophy": "Homepage – philosophy",
  "summer-feature": "Homepage – summer feature",
  "international-english": "International – English",
  "international-math": "International – Math & Science",
  "international-islamic": "International – Islamic Education",
  "national-arabic": "National – Arabic",
  "national-math": "National – Math & Science",
  "national-islamic": "National – Islamic Education",
  "summer-camp": "Summer Camp"
};

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options
  });

  let data = {};

  try {
    data = await response.json();
  } catch {}

  if (!response.ok) {
    throw new Error(data.error || "Something went wrong");
  }

  return data;
}

async function checkSession() {
  try {
    await api("/api/admin/me");
    showDashboard();
  } catch {
    showLogin();
  }
}

function showLogin() {
  loginPanel.hidden = false;
  dashboard.hidden = true;
}

function showDashboard() {
  loginPanel.hidden = true;
  dashboard.hidden = false;
  loadMedia();
}

// LOGIN
const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const form = loginForm;
  const formData = new FormData(form);

  loginMessage.textContent = "Signing in…";

  try {
    await api("/api/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(Object.fromEntries(formData))
    });

    loginMessage.textContent = "";
    showDashboard();

  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

// LOGOUT
document.getElementById("logoutButton").addEventListener("click", async function() {
  try {
    await api("/api/admin/logout", {
      method: "POST"
    });
  } catch (error) {
    console.error("Logout error:", error);
  }

  showLogin();
});

// UPLOAD
const uploadForm = document.getElementById("uploadForm");

uploadForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const form = uploadForm;
  const message = document.getElementById("uploadMessage");
  const formData = new FormData(form);

  message.textContent = "Uploading…";

  try {
    const result = await api("/api/admin/upload", {
      method: "POST",
      body: formData
    });

    message.textContent = `Uploaded ${result.uploaded} file(s).`;

    form.reset();

    await loadMedia();

  } catch (error) {
    message.textContent = error.message;
  }
});

// GALLERY FILTER
document.getElementById("galleryFilter").addEventListener("change", loadMedia);

// LOAD MEDIA
async function loadMedia() {
  const list = document.getElementById("mediaList");
  const filter = document.getElementById("galleryFilter").value;

  list.innerHTML = "<p>Loading…</p>";

  try {
    const items = await api("/api/media");

    const select = document.getElementById("galleryFilter");

    if (select.options.length === 1) {
      Object.entries(galleryNames).forEach(([value, name]) => {
        select.add(new Option(name, value));
      });
    }

    const shown = items.filter(item =>
      !filter || item.gallery === filter
    );

    if (!shown.length) {
      list.innerHTML = "<p>No media uploaded for this section yet.</p>";
      return;
    }

    list.innerHTML = shown.map(item => `
      <div class="admin-media-item">
        <div>
          ${
            item.type === "video"
              ? `<video src="${item.url}" controls></video>`
              : `<img src="${item.url}" alt="">`
          }
        </div>

        <div>
          <b>${escapeHtml(item.caption || item.filename)}</b>
          <small>
            ${escapeHtml(galleryNames[item.gallery] || item.gallery)}
            · ${new Date(item.createdAt).toLocaleDateString()}
          </small>
        </div>

        <button type="button" data-delete="${escapeHtml(item.id)}">
          Delete
        </button>
      </div>
    `).join("");

  } catch (error) {
    list.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
  }
}

// DELETE MEDIA
document.getElementById("mediaList").addEventListener("click", async function(event) {
  const button = event.target.closest("[data-delete]");

  if (!button) return;

  if (!confirm("Delete this media item from the website?")) {
    return;
  }

  try {
    await api(
      "/api/admin/media/" + encodeURIComponent(button.dataset.delete),
      { method: "DELETE" }
    );

    await loadMedia();

  } catch (error) {
    alert(error.message);
  }
});

// HTML SAFETY
function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

// START
checkSession();

