// Get the initialized Supabase client
const supabase = window.supabaseClient;

// Function to get user info
async function getUserInfo() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) {
        console.error('Error getting user:', error.message);
        window.location.href = 'login.html';
        return;
    }

    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    // Get user details from the users table
    const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

    if (userError) {
        console.error('Error getting user data:', userError.message);
        return;
    }

    // Display user info
    const userInfoDiv = document.getElementById('user-info');
    userInfoDiv.innerHTML = `
        <h2>Welcome, ${userData.name}!</h2>
        <p>Role: ${userData.role}</p>
    `;

    // Load appropriate content based on role
    loadDashboardContent(userData.role);
}

function loadDashboardContent(role) {
    const contentDiv = document.getElementById('content');
    if (role === 'student') {
        contentDiv.innerHTML = `
            <h3>Student Dashboard</h3>
            <p>View your van schedule and tracking information here.</p>
        `;
    } else if (role === 'driver') {
        contentDiv.innerHTML = `
            <h3>Driver Dashboard</h3>
            <p>Manage your routes and view student list here.</p>
        `;
    }
}

// Check authentication status when page loads
window.addEventListener('load', getUserInfo);