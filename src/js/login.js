import { supabase } from "./supabaseClient.js";

const loginForm = document.getElementById("login-form");

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value.trim();

  try {
    console.log("Attempting login...");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error("Login error:", error);
      alert("Invalid email or password. Please try again.");
      return;
    }

    const user = data.user;
    if (!user) {
      alert("No user found. Please sign up first.");
      return;
    }

    console.log("Login successful:", user.id);

    // 🔹 Fetch user info from 'users' table
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("id, name, email, role")
      .eq("id", user.id)
      .single();

    if (userError || !userData) {
      console.error("User fetch error:", userError);
      alert("User record not found. Please contact admin.");
      return;
    }

    const role = userData.role; // ✅ Now role is defined here
    console.log("User role:", role);

    // 🔹 Redirect based on role
    if (role === "admin") {
      window.location.href = "admin_dashboard.html";
    } else if (role === "driver") {
      window.location.href = "driver_dashboard.html";
    } else if (role === "student") {
      window.location.href = "student_dashboard.html";
    } else {
      alert("Invalid role. Please contact admin.");
    }
  } catch (err) {
    console.error("Unexpected login error:", err);
    alert("Unexpected error. Please try again later.");
  }
});
