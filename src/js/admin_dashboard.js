// Get the initialized Supabase client
const supabase = window.supabaseClient;

// Check if user is logged in and is admin
async function checkAdmin() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
        window.location.href = 'login.html';
        return;
    }

    // Get user role
    const { data: userData, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single();

    if (!userData || userData.role !== 'admin') {
        alert("Access denied");
        window.location.href = 'login.html';
        return;
    }

    // Load dashboard: load vans first so users can display van info
    await loadVans();
    await loadUsers();
}

// DOM Elements
const addUserBtn = document.getElementById('add-user-btn');
const addVanBtn = document.getElementById('add-van-btn');
const userModal = document.getElementById('add-user-form');
const vanModal = document.getElementById('add-van-form');
const closeBtns = document.querySelectorAll('.close');
const navLinks = document.querySelectorAll('.nav-link');
const sections = {
    dashboard: document.getElementById('dashboard-section'),
    users: document.getElementById('users-section'),
    vans: document.getElementById('vans-section')
};

// Navigation
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        showSection(link.dataset.section);
    });
});

function showSection(sectionName) {
    Object.values(sections).forEach(section => {
        section.style.display = 'none';
    });
    sections[sectionName].style.display = 'block';
}

// Modal handling
addUserBtn?.addEventListener('click', () => userModal.style.display = 'block');
addVanBtn?.addEventListener('click', () => vanModal.style.display = 'block');

closeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        userModal.style.display = 'none';
        vanModal.style.display = 'none';
    });
});

// Form Submissions
document.getElementById('user-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const userData = {
        name: document.getElementById('user-name').value,
        email: document.getElementById('user-email').value,
        password: document.getElementById('user-password').value,
        role: document.getElementById('user-role').value,
        van_id: document.getElementById('user-van').value || null
    };

    try {
        // DEBUG: starting user creation flow
        console.log('User creation started for:', userData.email);

        // Normalize the email
        const emailTrim = userData.email.trim().toLowerCase();
        console.log('Normalized email:', emailTrim);

        // Check auth users first
        console.log('Checking auth system for existing user...');
        const { data: authCheck, error: authCheckError } = await supabase.auth.admin.listUsers();
        if (authCheckError) {
            console.error('Auth check error:', authCheckError);
        } else if (authCheck?.users?.some(u => u.email?.toLowerCase() === emailTrim)) {
            alert('This email is already registered in the authentication system.');
            return;
        }

        // Check users table
        console.log('Checking users table for email:', emailTrim);
        const { data: existingUsers, error: existingError } = await supabase
            .from('users')
            .select('id, email')
            .or(`email.ilike.${emailTrim},email.eq.${emailTrim}`);

        console.log('Existing users check result:', { existingUsers, existingError });
        if (existingError) {
            console.error('Database check error:', existingError);
            alert('Error checking email availability. Please try again.');
            return;
        }
        
        if (existingUsers && existingUsers.length > 0) {
            alert('A user with this email already exists. Please use a different email.');
            return;
        }

        // Create auth user with normalized email
        console.log('Creating auth user...');
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email: emailTrim, // Use normalized email
            password: userData.password
        });

        console.log('Auth signUp result:', { authData, authError });
        if (authError) {
            // Friendly messages for common auth errors
            if (authError.message && authError.message.toLowerCase().includes('already')) {
                alert('An account with this email already exists in auth.');
                return;
            }
            throw authError;
        }

        // Insert user into users table with normalized email
        console.log('Inserting user into users table with id:', authData?.user?.id);
        const { data: insertedUser, error: dbError } = await supabase
            .from('users')
            .insert([{
                id: authData.user.id,
                name: userData.name,
                email: emailTrim, // Use normalized email
                role: userData.role,
                van_id: userData.van_id
            }])
            .select();

        console.log('DB insert result:', { insertedUser, dbError });
        if (dbError) {
            // handle duplicate key on id/email
            if (dbError.code === '23505' || (dbError.message && dbError.message.includes('duplicate key'))) {
                alert('Failed to add user: email or id already exists.');
                return;
            }
            throw dbError;
        }

        console.log('Inserted user:', insertedUser);
        
        // Add the new user row immediately to the table
        if (insertedUser && insertedUser[0]) {
            const table = document.getElementById('users-table').getElementsByTagName('tbody')[0];
            const newRow = table.insertRow();
            newRow.innerHTML = `
                <td>${insertedUser[0].name}</td>
                <td>${insertedUser[0].email}</td>
                <td>${insertedUser[0].role}</td>
                <td>${insertedUser[0].van_id || 'Not assigned'}</td>
                <td>
                    <button onclick="editUser('${insertedUser[0].id}')">Edit</button>
                    <button onclick="deleteUser('${insertedUser[0].id}')">Delete</button>
                </td>
            `;
        }
        
        alert('User added successfully!');
        userModal.style.display = 'none';
        document.getElementById('user-form').reset();
        // Refresh the full list to ensure everything is in sync
        await loadUsers();
    } catch (error) {
        console.error('Error adding user:', error);
        alert('Error adding user: ' + (error.message || error));
    }
});

document.getElementById('van-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const vanData = {
        van_number: document.getElementById('van-number').value,
        route: document.getElementById('van-route').value
    };

    try {
        // Check whether a van with same van_number already exists
        const vanNumber = vanData.van_number.trim();
        const { data: existing, error: checkError } = await supabase
            .from('vans')
            .select('id')
            .eq('van_number', vanNumber)
            .limit(1);

        if (checkError) throw checkError;
        if (existing && existing.length > 0) {
            alert('A van with that number already exists. Please choose a different van number.');
            return;
        }

        // Insert and return the inserted row for verification
        const { data: inserted, error } = await supabase
            .from('vans')
            .insert([vanData])
            .select();

        if (error) {
            // Handle unique constraint errors more clearly
            if (error.code === '23505' || (error.message && error.message.includes('duplicate key'))) {
                alert('Failed to add van: a van with this number already exists.');
                return;
            }
            throw error;
        }

        console.log('Inserted van row:', inserted);
        alert('Van added successfully!');
        vanModal.style.display = 'none';
        document.getElementById('van-form').reset();
        // Refresh vans list
        await loadVans();
    } catch (error) {
        alert('Error adding van: ' + error.message);
    }
});

// Load Data Functions
async function loadUsers() {
    try {
        // Fetch basic user fields. We'll map van_id to van_number using vansCache populated by loadVans().
        const { data: users, error } = await supabase
            .from('users')
            .select('id, name, email, role, van_id');

        if (error) throw error;

        const tbody = document.querySelector('#users-table tbody');
        tbody.innerHTML = '';

        users.forEach(user => {
            if (user.role !== 'admin') { // Don't show admin users in the list
                const tr = document.createElement('tr');
                // Map van_id to van_number using vansCache if available
                let vanLabel = 'Not assigned';
                if (typeof vansCache !== 'undefined' && user.van_id) {
                    const found = vansCache.find(v => v.id === user.van_id);
                    if (found) vanLabel = found.van_number;
                }
                tr.innerHTML = `
                    <td>${user.name}</td>
                    <td>${user.email}</td>
                    <td>${user.role}</td>
                    <td>${vanLabel}</td>
                    <td>
                        <button onclick="editUser('${user.id}')">Edit</button>
                        <button onclick="deleteUser('${user.id}')">Delete</button>
                    </td>
                `;
                tbody.appendChild(tr);
            }
        });

        // Update stats
        document.getElementById('total-students').textContent = users.filter(u => u.role === 'student').length;
        document.getElementById('total-drivers').textContent = users.filter(u => u.role === 'driver').length;
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

async function loadVans() {
    try {
        // Fetch vans. Keep query simple to avoid DB-specific foreign key join syntax.
        const { data: vans, error } = await supabase
            .from('vans')
            .select('*');

        if (error) throw error;

    // cache vans for user mapping
    window.vansCache = vans || [];
    console.log('Loaded vans from DB:', vans);

    const tbody = document.querySelector('#vans-table tbody');
        tbody.innerHTML = '';

        vans.forEach(van => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                    <td>${van.van_number}</td>
                    <td>${van.driver ? van.driver.name : 'Not assigned'}</td>
                    <td>${van.route}</td>
                <td>
                    <button onclick="editVan('${van.id}')">Edit</button>
                    <button onclick="deleteVan('${van.id}')">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Update van count
        document.getElementById('total-vans').textContent = vans.length;

        // Update van dropdown in user form
        const vanSelect = document.getElementById('user-van');
        if (vanSelect) {
            if (!vans || vans.length === 0) {
                vanSelect.innerHTML = '<option value="">No vans available</option>';
                vanSelect.disabled = true;
            } else {
                vanSelect.disabled = false;
                vanSelect.innerHTML = '<option value="">Select Van (optional)</option>';
                vans.forEach(van => {
                    vanSelect.innerHTML += `<option value="${van.id}">${van.van_number}</option>`;
                });
            }
        }
    } catch (error) {
        console.error('Error loading vans:', error);
    }
}

// Delete functions
window.deleteUser = async function(userId) {
    if (!confirm('Are you sure you want to delete this user? This cannot be undone.')) return;

    try {
        // First get the user's info for logging
        const { data: userData, error: fetchError } = await supabase
            .from('users')
            .select('*')
            .eq('id', userId)
            .single();

        if (fetchError) throw fetchError;

        console.log('Deleting user:', userData);

        // Delete from users table first
        const { error: dbError } = await supabase
            .from('users')
            .delete()
            .eq('id', userId);

        if (dbError) throw dbError;

        // Delete from auth
        const { error: authError } = await supabase.auth.admin.deleteUser(userId);
        
        if (authError) {
            console.error('Error deleting auth user:', authError);
            // Even if auth deletion fails, we'll show success if DB deletion worked
            // The auth user can be cleaned up later
        }

        alert(`User ${userData.email} has been deleted successfully`);
        await loadUsers(); // Refresh the user list
    } catch (error) {
        console.error('Error in deleteUser:', error);
        if (error.message.includes('Foreign key violation')) {
            alert('Cannot delete user because they are associated with other records. Please remove these associations first.');
        } else {
            alert('Error deleting user: ' + error.message);
        }
    }
}

window.deleteVan = async function(vanId) {
    if (!confirm('Are you sure you want to delete this van?')) return;

    try {
        const { error } = await supabase
            .from('vans')
            .delete()
            .eq('id', vanId);

        if (error) throw error;

        loadVans();
    } catch (error) {
        alert('Error deleting van: ' + error.message);
    }
}

// Initialize dashboard
checkAdmin();
showSection('dashboard');

// Logout
document.getElementById('logout-link').addEventListener('click', async (e) => {
    e.preventDefault();
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        window.location.href = 'login.html';
    } catch (error) {
        alert('Error signing out: ' + error.message);
    }
});
