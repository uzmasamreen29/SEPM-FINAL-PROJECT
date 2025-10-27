const SUPABASE_URL = "https://rvvnmpubirspgcgdwiph.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY"; // put your real anon key here

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const sections = {
  dashboard: document.getElementById("dashboard-section"),
  users: document.getElementById("users-section"),
  vans: document.getElementById("vans-section")
};

// Section switcher
document.querySelectorAll("nav a").forEach(link => {
  link.addEventListener("click", async e => {
    e.preventDefault();
    const section = e.target.getAttribute("data-section");
    showSection(section);
  });
});

function showSection(section) {
  Object.values(sections).forEach(s => s.style.display = "none");
  sections[section].style.display = "block";
  if (section === "dashboard") loadCounts();
  if (section === "users") loadUsers();
  if (section === "vans") loadVans();
}

async function loadCounts() {
  const { count: userCount } = await supabaseClient.from("users").select("*", { count: "exact", head: true });
  const { count: vanCount } = await supabaseClient.from("vans").select("*", { count: "exact", head: true });
  document.getElementById("user-count").textContent = userCount;
  document.getElementById("van-count").textContent = vanCount;
}

async function loadUsers() {
  const tbody = document.getElementById("users-tbody");
  tbody.innerHTML = "";
  const { data } = await supabaseClient.from("users").select("*");

  data?.forEach(u => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${u.id}</td>
      <td>${u.name}</td>
      <td>${u.email}</td>
      <td>
        <button onclick="editUser('${u.id}')">Edit</button>
        <button onclick="deleteUser('${u.id}')">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

document.getElementById("add-user-btn").addEventListener("click", async () => {
  const name = prompt("Enter user name:");
  const email = prompt("Enter user email:");
  if (!name || !email) return;
  await supabaseClient.from("users").insert([{ name, email }]);
  loadUsers();
  loadCounts();
});

window.editUser = async (id) => {
  const name = prompt("New name:");
  const email = prompt("New email:");
  await supabaseClient.from("users").update({ name, email }).eq("id", id);
  loadUsers();
};

window.deleteUser = async (id) => {
  await supabaseClient.from("users").delete().eq("id", id);
  loadUsers();
  loadCounts();
};

// Vans Section
async function loadVans() {
  const tbody = document.getElementById("vans-tbody");
  tbody.innerHTML = "";
  const { data } = await supabaseClient.from("vans").select("*");

  data?.forEach(v => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${v.id}</td>
      <td>${v.van_number}</td>
      <td>${v.driver_name}</td>
      <td>
        <button onclick="editVan('${v.id}')">Edit</button>
        <button onclick="deleteVan('${v.id}')">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

document.getElementById("add-van-btn").addEventListener("click", async () => {
  const van_number = prompt("Enter van number:");
  const driver_name = prompt("Enter driver name:");
  if (!van_number || !driver_name) return;
  await supabaseClient.from("vans").insert([{ van_number, driver_name }]);
  loadVans();
  loadCounts();
});

window.editVan = async (id) => {
  const van_number = prompt("New van number:");
  const driver_name = prompt("New driver name:");
  await supabaseClient.from("vans").update({ van_number, driver_name }).eq("id", id);
  loadVans();
};

window.deleteVan = async (id) => {
  await supabaseClient.from("vans").delete().eq("id", id);
  loadVans();
  loadCounts();
};

// Default section
showSection("dashboard");
