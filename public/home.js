const output = document.getElementById("output");
const authInfo = document.getElementById("authInfo");
const summaryBox = document.getElementById("summaryBox");
const recordsBox = document.getElementById("recordsBox");
const pageInfo = document.getElementById("pageInfo");
const createCard = document.getElementById("createCard");

let me = null;

const loadSummary = async () => {
  try {
    const data = await authRequest("/summary");
    summaryBox.textContent = JSON.stringify(data, null, 2);
  } catch (error) {
    output.textContent = error.message;
  }
};

const loadRecords = async () => {
  try {
    const search = document.getElementById("search").value.trim();
    const page = document.getElementById("page").value || "1";
    const query = new URLSearchParams();
    query.set("page", page);
    query.set("limit", "10");
    if (search) query.set("search", search);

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
      <div>${record.category} | ${record.date ? new Date(record.date).toLocaleDateString() : ""}</div>
      <div>${record.note || ""}</div>
      <div class="actions">
        <button data-action="edit">Edit +100</button>
        <button data-action="delete">Delete</button>
      </div>
    `;
    el.querySelector('[data-action="edit"]').addEventListener("click", async () => {
      try {
        await authRequest(`/records/${record._id}`, {
          method: "PUT",
          body: JSON.stringify({ amount: Number(record.amount) + 100 }),
        });
        loadRecords();
      } catch (error) {
        output.textContent = error.message;
      }
    });
    el.querySelector('[data-action="delete"]').addEventListener("click", async () => {
      try {
        await authRequest(`/records/${record._id}`, { method: "DELETE" });
        loadRecords();
      } catch (error) {
        output.textContent = error.message;
      }
    });
    recordsBox.appendChild(el);
  });
};

document.getElementById("loadSummaryBtn").addEventListener("click", loadSummary);
document.getElementById("loadBtn").addEventListener("click", loadRecords);
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await safeLogout();
  window.location.href = "/login.html";
});

document.getElementById("createBtn").addEventListener("click", async () => {
  try {
    const body = {
      amount: Number(document.getElementById("amount").value),
      type: document.getElementById("type").value,
      category: document.getElementById("category").value.trim(),
      date: document.getElementById("date").value,
      note: document.getElementById("note").value.trim(),
    };
    await authRequest("/records", { method: "POST", body: JSON.stringify(body) });
    loadRecords();
    loadSummary();
  } catch (error) {
    output.textContent = error.message;
  }
});

(async () => {
  try {
    const data = await getMe();
    me = data.user;
    authInfo.textContent = `${me.name} (${me.role})`;
    if (me.role === "admin") {
      window.location.href = "/admin.html";
      return;
    }
    if (me.role === "viewer") {
      createCard.style.display = "none";
    }
    loadSummary();
    loadRecords();
  } catch (error) {
    clearToken();
    window.location.href = "/login.html";
  }
})();
