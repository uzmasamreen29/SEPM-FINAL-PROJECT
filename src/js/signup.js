import { supabase } from "./supabaseClient.js";

const signupForm = document.getElementById("signup-form");

if (!supabase) {
  console.error("Supabase client missing in signup page");
}

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value.trim();
  const role = document.getElementById("role").value;

  try {
    // 🔹 Create account
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      console.error("Signup error:", error);
      alert(error.message);
      return;
    }

    const user = data.user;
    if (!user) {
      alert("Signup failed — no user returned.");
      return;
    }

    // 🔹 Add record to users table
    const { error: dbError } = await supabase.from("users").insert([
      {
        id: user.id,
        name,
        email,
        role,
      },
    ]);

    if (dbError) {
      console.error("User insert error:", dbError);
      alert("Error saving user info. Try again later.");
      return;
    }

    alert("Account created successfully! Please log in.");
    window.location.href = "login.html";
  } catch (err) {
    console.error("Unexpected error:", err);
    alert("Unexpected error. Please try again later.");
  }
});
