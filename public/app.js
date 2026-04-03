const output = document.getElementById("output");
const usersBox = document.getElementById("usersBox");
const recordsBox = document.getElementById("recordsBox");
const summaryBox = document.getElementById("summaryBox");
const authInfo = document.getElementById("authInfo");
const pageInfo = document.getElementById("pageInfo");

let token = localStorage.getItem("token") || "";
let page = 1;
let totalPages = 1;

const setAuthInfo = (user) => {
  if (!user) {
    authInfo.textContent = "Not logged in";
    return;
  }
  authInfo.textContent = `Logged in: ${user.email} (${user.role}, ${user.status})`;
};

const request = async (url, options = {}) => {
  const headers = options.headers || {};
  if (!headers["Content-Type"] && options.body) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  output.textContent = JSON.stringify(data, null, 2);

  if (!res.ok) {
    throw new Error(data.message || "request failed");
  }
  return data;
};

const signup = async () => {
  try {
    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const role = document.getElementById("signupRole").value;
    const data = await request("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password, role }),
    });
    token = data.token;
    localStorage.setItem("token", token);
    setAuthInfo(data.user);
  } catch (error) {}
};

const login = async () => {
  try {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const data = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    token = data.token;
    localStorage.setItem("token", token);
    setAuthInfo(data.user);
  } catch (error) {}
};

const loadMe = async () => {
  if (!token) {
    setAuthInfo(null);
    return;
  }
  try {
    const data = await request("/auth/me");
    setAuthInfo(data.user);
  } catch (error) {
    token = "";
    localStorage.removeItem("token");
    setAuthInfo(null);
  }
};

const logout = async () => {
  try {
    if (token) {
      await request("/auth/logout", { method: "POST" });
    }
  } catch (error) {}
  token = "";
  localStorage.removeItem("token");
  setAuthInfo(null);
};

const loadUsers = async () => {
  try {
    const data = await request("/users");
    usersBox.textContent = JSON.stringify(data, null, 2);
  } catch (error) {}
};

const getRecordsUrl = () => {
  const type = document.getElementById("filterType").value.trim();
  const category = document.getElementById("filterCategory").value.trim();
  const search = document.getElementById("filterSearch").value.trim();
  const from = document.getElementById("filterFrom").value;
  const to = document.getElementById("filterTo").value;
  const limit = document.getElementById("filterLimit").value;
  const includeDeleted = document.getElementById("includeDeleted").checked;

  const query = new URLSearchParams();
  if (type) query.set("type", type);
  if (category) query.set("category", category);
  if (search) query.set("search", search);
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  if (includeDeleted) query.set("includeDeleted", "true");
  query.set("page", String(page));
  query.set("limit", String(limit || 5));

  return `/records?${query.toString()}`;
};

const loadRecords = async () => {
  try {
    const data = await request(getRecordsUrl());
    totalPages = data.totalPages || 1;
    pageInfo.textContent = `Page ${data.page} of ${data.totalPages} | Total: ${data.total}`;
    renderRecords(data.list || []);
  } catch (error) {}
};

const renderRecords = (list) => {
  recordsBox.innerHTML = "";
  if (!list.length) {
    recordsBox.textContent = "No records found";
    return;
  }

  list.forEach((record) => {
    const div = document.createElement("div");
    div.className = "record";
    div.innerHTML = `
      <div><strong>ID:</strong> ${record._id}</div>
      <div><strong>Amount:</strong> ${record.amount}</div>
      <div><strong>Type:</strong> ${record.type}</div>
      <div><strong>Category:</strong> ${record.category}</div>
      <div><strong>Date:</strong> ${record.date ? new Date(record.date).toLocaleDateString() : ""}</div>
      <div><strong>Note:</strong> ${record.note || ""}</div>
      <div><strong>Deleted:</strong> ${record.isDeleted ? "yes" : "no"}</div>
      <div class="actions">
        <button data-action="update">Update amount +100</button>
        <button data-action="delete">Soft Delete</button>
        <button data-action="restore">Restore</button>
      </div>
    `;

    const buttons = div.querySelectorAll("button");
    buttons.forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          if (btn.dataset.action === "delete") {
            await request(`/records/${record._id}`, { method: "DELETE" });
          }
          if (btn.dataset.action === "restore") {
            await request(`/records/${record._id}/restore`, { method: "PUT" });
          }
          if (btn.dataset.action === "update") {
            await request(`/records/${record._id}`, {
              method: "PUT",
              body: JSON.stringify({
                amount: Number(record.amount || 0) + 100,
                note: "updated from frontend",
              }),
            });
          }
          loadRecords();
        } catch (error) {}
      });
    });

    recordsBox.appendChild(div);
  });
};

const loadSummary = async () => {
  try {
    const data = await request("/summary");
    summaryBox.textContent = JSON.stringify(data, null, 2);
  } catch (error) {}
};

document.getElementById("signupBtn").addEventListener("click", signup);
document.getElementById("loginBtn").addEventListener("click", login);
document.getElementById("logoutBtn").addEventListener("click", logout);

document.getElementById("createUserBtn").addEventListener("click", async () => {
  try {
    const data = {
      name: document.getElementById("userName").value.trim(),
      email: document.getElementById("userEmail").value.trim(),
      role: document.getElementById("userRole").value,
      status: document.getElementById("userStatus").value,
      password: document.getElementById("userPassword").value,
    };
    await request("/users", { method: "POST", body: JSON.stringify(data) });
    loadUsers();
  } catch (error) {}
});

document.getElementById("loadUsersBtn").addEventListener("click", loadUsers);

document.getElementById("createRecordBtn").addEventListener("click", async () => {
  try {
    const data = {
      amount: Number(document.getElementById("recordAmount").value),
      type: document.getElementById("recordType").value,
      category: document.getElementById("recordCategory").value.trim(),
      date: document.getElementById("recordDate").value,
      note: document.getElementById("recordNote").value.trim(),
    };
    await request("/records", { method: "POST", body: JSON.stringify(data) });
    loadRecords();
  } catch (error) {}
});

document.getElementById("loadRecordsBtn").addEventListener("click", () => {
  page = Number(document.getElementById("filterPage").value || 1);
  loadRecords();
});
document.getElementById("prevPageBtn").addEventListener("click", () => {
  page = Math.max(1, page - 1);
  document.getElementById("filterPage").value = page;
  loadRecords();
});
document.getElementById("nextPageBtn").addEventListener("click", () => {
  page = Math.min(totalPages, page + 1);
  document.getElementById("filterPage").value = page;
  loadRecords();
});
document.getElementById("loadSummaryBtn").addEventListener("click", loadSummary);

loadMe();
