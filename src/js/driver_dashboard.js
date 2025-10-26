const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Global variables
let map;
let vanMarker;
let currentVanId = null;

// Initialize dashboard
async function initDashboard() {
    try {
        // Check session
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (!session) {
            window.location.href = 'login.html';
            return;
        }

        // Fetch driver data
        const { data: driver, error } = await supabase
            .from('users')
            .select('id, name, email, role, van_id')
            .eq('id', session.user.id)
            .single();

        if (error || !driver) {
            alert('Error fetching driver data');
            return;
        }

        if (driver.role !== 'driver') {
            alert('Access denied');
            window.location.href = 'login.html';
            return;
        }

        // Fill profile
        document.getElementById('driver-name').textContent = driver.name;
        document.getElementById('driver-email').textContent = driver.email;
        document.getElementById('profile-name').textContent = driver.name;
        document.getElementById('profile-email').textContent = driver.email;

        if (driver.van_id) {
            currentVanId = driver.van_id;
            await loadVanInfo(driver.van_id);
            await loadStudents(driver.van_id);
            initMap(driver.van_id);
        } else {
            document.getElementById('van-number').textContent = 'Not assigned';
            document.getElementById('current-route').textContent = 'Not assigned';
            document.getElementById('current-status').textContent = 'Not available';
            document.getElementById('students-list').innerHTML =
                '<tr><td colspan="3">No van assigned</td></tr>';
        }

        // Logout button
        document.getElementById('logout-btn').addEventListener('click', async () => {
            await supabase.auth.signOut();
            window.location.href = 'login.html';
        });

    } catch (err) {
        console.error('Error initializing dashboard:', err);
        alert('Error loading dashboard');
    }
}

// Load van info
async function loadVanInfo(vanId) {
    const { data: van, error } = await supabase
        .from('vans')
        .select('van_number, route, status')
        .eq('id', vanId)
        .single();

    if (van) {
        document.getElementById('van-number').textContent = van.van_number;
        document.getElementById('current-route').textContent = van.route || 'No route';
        document.getElementById('current-status').textContent = van.status || 'Unknown';
    }
}

// Load students
async function loadStudents(vanId) {
    const { data: students, error } = await supabase
        .from('users')
        .select('name, pickup_location, status')
        .eq('van_id', vanId)
        .eq('role', 'student');

    const tbody = document.getElementById('students-list');
    tbody.innerHTML = '';

    if (students && students.length > 0) {
        students.forEach(s => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${s.name}</td>
                <td>${s.pickup_location || '-'}</td>
                <td>${s.status || 'pending'}</td>
            `;
            tbody.appendChild(row);
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="3">No students assigned</td></tr>';
    }
}

// Initialize map
async function initMap(vanId) {
    // Default center
    const defaultLatLng = [20.5937, 78.9629]; // India center
    map = L.map('map').setView(defaultLatLng, 5);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Marker
    vanMarker = L.marker(defaultLatLng).addTo(map);

    // Start tracking
    trackVanLocation(vanId);
}

// Track van location
async function trackVanLocation(vanId) {
    const update = async () => {
        const { data: loc, error } = await supabase
            .from('locations')
            .select('latitude, longitude')
            .eq('van_id', vanId)
            .order('timestamp', { ascending: false })
            .limit(1)
            .single();

        if (loc) {
            const latlng = [loc.latitude, loc.longitude];
            vanMarker.setLatLng(latlng);
            map.setView(latlng, 14);
        }
    };

    // Initial load
    await update();

    // Poll every 10 sec
    setInterval(update, 10000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    if (window.supabaseClient) {
        initDashboard();
    } else {
        console.error('Supabase client not initialized');
    }
});
