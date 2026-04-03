const output = document.getElementById("output");

document.getElementById("signupBtn").addEventListener("click", async () => {
  try {
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const role = document.getElementById("role").value;
    const data = await authRequest("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password, role }),
    });
    setToken(data.token);
    if (data.user.role === "admin") {
      window.location.href = "/admin.html";
      return;
    }
    window.location.href = "/home.html";
  } catch (error) {
    output.textContent = error.message;
  }
});
