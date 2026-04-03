const output = document.getElementById("output");

document.getElementById("loginBtn").addEventListener("click", async () => {
  try {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const data = await authRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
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
