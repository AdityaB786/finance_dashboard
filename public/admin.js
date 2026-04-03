const output = document.getElementById("output");
const authInfo = document.getElementById("authInfo");
const usersBox = document.getElementById("usersBox");
const recordsBox = document.getElementById("recordsBox");
const summaryBox = document.getElementById("summaryBox");
const pageInfo = document.getElementById("pageInfo");

const loadUsers = async () => {
  try {
    const data = await authRequest("/users");
    usersBox.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    output.textContent = error.message;
  }
};

const loadRecords = async () => {
  try {
    const search = document.getElementById("search").value.trim();
    const page = document.getElementById("page").value || "1";
    const userId = document.getElementById("recordUserId").value.trim();
    const includeDeleted = document.getElementById("includeDeleted").checked;

    const query = new URLSearchParams();
    query.set("page", page);
    query.set("limit", "10");
    if (search) query.set("search", search);
    if (userId) query.set("userId", userId);
    if (includeDeleted) query.set("includeDeleted", "true");

    const data = await authRequest(`/records?${query.toString()}`);
    pageInfo.textContent = `Page ${data.page} of ${data.totalPages} | Total ${data.total}`;
    renderRecords(data.list || []);
  } catch (error) {
    output.textContent = error.message;
  }
};

const renderRecords = (list) => {
  recordsBox.innerHTML = "";
  if (!list.length) {
    recordsBox.textContent = "No records";
    return;
  }
  list.forEach((record) => {
    const el = document.createElement("div");
    el.className = "record";
    el.innerHTML = `
      <div><strong>${record.type}</strong> - ${record.amount}</div>
      <div>user: ${record.userId || ""}</div>
      <div>${record.category} | ${record.date ? new Date(record.date).toLocaleDateString() : ""}</div>
      <div>${record.note || ""}</div>
      <div>deleted: ${record.isDeleted ? "yes" : "no"}</div>
      <div class="actions">
        <button data-action="restore">Restore</button>
      </div>
    `;
    el.querySelector('[data-action="restore"]').addEventListener("click", async () => {
      try {
        await authRequest(`/records/${record._id}/restore`, { method: "PUT" });
        loadRecords();
      } catch (error) {
        output.textContent = error.message;
      }
    });
    recordsBox.appendChild(el);
  });
};

const loadSummary = async () => {
  try {
    const userId = document.getElementById("recordUserId").value.trim();
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    const data = await authRequest(`/summary${query}`);
    summaryBox.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    output.textContent = error.message;
  }
};

document.getElementById("createUserBtn").addEventListener("click", async () => {
  try {
    const body = {
      name: document.getElementById("userName").value.trim(),
      email: document.getElementById("userEmail").value.trim(),
      password: document.getElementById("userPassword").value,
      role: document.getElementById("userRole").value,
      status: document.getElementById("userStatus").value,
    };
    await authRequest("/users", { method: "POST", body: JSON.stringify(body) });
    loadUsers();
  } catch (error) {
    output.textContent = error.message;
  }
});

document.getElementById("loadUsersBtn").addEventListener("click", loadUsers);
document.getElementById("loadRecordsBtn").addEventListener("click", loadRecords);
document.getElementById("loadSummaryBtn").addEventListener("click", loadSummary);
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await safeLogout();
  window.location.href = "/login.html";
});

(async () => {
  try {
    const data = await getMe();
    const user = data.user;
    if (user.role !== "admin") {
      window.location.href = "/home.html";
      return;
    }
    authInfo.textContent = `${user.name} (${user.role})`;
    loadUsers();
    loadRecords();
    loadSummary();
  } catch (error) {
    clearToken();
    window.location.href = "/login.html";
  }
})();
