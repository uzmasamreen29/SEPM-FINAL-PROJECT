// Get the initialized Supabase client
const supabase = window.supabaseClient;

// Map initialization
let map;
let vanMarker;
let updateInterval;
let currentVanId = null; // Store current van ID for updates

// Initialize dashboard
async function initDashboard() {
    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            window.location.href = 'login.html';
            return;
        }

        // Get user details (do NOT rely on automatic relationship joins - fetch basic fields)
        const { data: userData, error: userError } = await supabase
            .from('users')
            .select('id, name, email, role, van_id')
            .eq('id', session.user.id)
            .single();

        if (userError) {
            console.error('Error fetching user row:', userError);
            alert('Unable to load your account details. See console for details.');
            return;
        }
        if (!userData) {
            alert('User data not found');
            return;
        }

        if (userData.role !== 'student') {
            alert('Access denied: Student access only');
            window.location.href = 'login.html';
            return;
        }

        await setupDashboard(userData);
        initMap();

        // If user has a van assigned, start tracking it
        if (userData.van_id) {
            currentVanId = userData.van_id;
            console.log('Starting van tracking for van ID:', currentVanId);
            
            // Initial load of data
            await updateVanLocation(currentVanId);
            await loadAlerts(currentVanId);
            
            // Set up real-time subscriptions
            setupRealtimeSubscriptions(currentVanId);
            
            // Set up periodic updates every 30 seconds
            updateInterval = setInterval(async () => {
                console.log('Periodic update for van:', currentVanId);
                await updateVanLocation(currentVanId);
                await loadAlerts(currentVanId);
            }, 30000); // 30 seconds
        } else {
            // No van assigned - update UI accordingly
            document.getElementById('van-number').textContent = 'Not assigned';
            document.getElementById('driver-name').textContent = 'Not assigned';
            document.getElementById('van-route').textContent = 'N/A';
            document.getElementById('eta').textContent = 'N/A';
            document.getElementById('alerts-container').innerHTML = '<p>No current alerts</p>';
        }

    } catch (error) {
        console.error('Dashboard initialization error:', error);
        alert('Error loading dashboard');
    }
}

// Set up the dashboard with user and van information
async function setupDashboard(userData) {
    if (!userData.van_id) {
        document.getElementById('van-details').innerHTML = '<p>No van assigned yet</p>';
        return;
    }

    // Fetch van details by van_id
    const { data: vanRow, error: vanError } = await supabase
        .from('vans')
        .select('id, van_number, route')
        .eq('id', userData.van_id)
        .single();

    if (vanError) {
        console.error('Error fetching van:', vanError);
        document.getElementById('van-details').innerHTML = '<p>Error loading assigned van</p>';
        return;
    }

    // Display van details
    document.getElementById('van-number').textContent = vanRow.van_number || 'Unknown';
    document.getElementById('van-route').textContent = vanRow.route || 'Unknown';

    // Get and display driver information (driver is a user with role 'driver' assigned to this van)
    const { data: driverData, error: driverError } = await supabase
        .from('users')
        .select('name')
        .eq('van_id', userData.van_id)
        .eq('role', 'driver')
        .single();

    if (driverError) console.warn('Driver lookup error (non-fatal):', driverError);
    document.getElementById('driver-name').textContent = driverData ? driverData.name : 'Not assigned';
}

// Initialize the map with a default center (will be updated when van location is loaded)
function initMap() {
    // Default center (will be updated with van's location)
    const defaultCenter = [51.5074, -0.1278]; // Example coordinates
    
    map = L.map('map').setView(defaultCenter, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Create a marker with a van icon
    vanMarker = L.marker(defaultCenter, {
        icon: L.divIcon({
            html: '🚐',
            className: 'van-marker',
            iconSize: [30, 30],
            iconAnchor: [15, 15]
        })
    }).addTo(map);
}

// Simulate van movement for testing
function generateTestLocation(vanId) {
    // London center coordinates
    const baseLocation = {
        latitude: 51.5074,
        longitude: -0.1278
    };
    
    // Add some random movement
    return {
        van_id: vanId,
        latitude: baseLocation.latitude + (Math.random() - 0.5) * 0.02,
        longitude: baseLocation.longitude + (Math.random() - 0.5) * 0.02,
        speed: Math.floor(Math.random() * 60),
        heading: Math.floor(Math.random() * 360),
        created_at: new Date().toISOString()
    };
}

// Update van location on the map
async function updateVanLocation(vanId) {
    if (!vanId) return;

    try {
        // For testing: use simulated data if no real data exists
        const { data: locationData, error } = await supabase
            .from('locations')
            .select('*')
            .eq('van_id', vanId)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        if (error) {
            console.error('Error fetching location:', error);
            document.getElementById('eta-info').innerHTML = 
                '<p class="error">Unable to fetch van location</p>';
            return;
        }

        // Use simulated data if no real data exists
        const location = locationData || generateTestLocation(vanId);

        // Update marker position and map view
        const { latitude, longitude, speed, heading } = location;
        
        // Update marker position and map view
        vanMarker.setLatLng([latitude, longitude]);
        map.setView([latitude, longitude], 14);
        
        // Rotate van icon based on heading if available
        if (heading !== undefined) {
            vanMarker.setRotationAngle(heading);
        }

        // Update last updated time
        const lastUpdate = new Date(location.created_at).toLocaleTimeString();
        document.getElementById('last-update').textContent = lastUpdate;

        // Update ETA
        updateETA(location);

        // Add or update info popup
        vanMarker.bindPopup(`
            <strong>Current Location</strong><br>
            Speed: ${speed || 0} km/h<br>
            Last Update: ${lastUpdate}
        `).openPopup();
    } catch (error) {
        console.error('Error in updateVanLocation:', error);
        document.getElementById('eta-info').innerHTML = 
            '<p class="error">Error updating van location</p>';
    }
}

// Calculate and update ETA
function updateETA(locationData) {
    // This is a simplified ETA calculation
    // In a real application, you would use a routing service
    const now = new Date();
    const estimatedMinutes = Math.floor(Math.random() * 30) + 5; // Random time between 5-35 minutes
    const eta = new Date(now.getTime() + estimatedMinutes * 60000);
    
    document.getElementById('eta').textContent = 
        `${eta.getHours().toString().padStart(2, '0')}:${eta.getMinutes().toString().padStart(2, '0')}`;
}

// Generate test alerts for development
function generateTestAlerts(vanId) {
    const alertTypes = ['info', 'warning', 'urgent'];
    const alertTitles = [
        'Van Departed',
        'Traffic Update',
        'Route Change',
        'Weather Alert',
        'Schedule Update'
    ];
    const alertMessages = [
        'Your van has started its journey',
        'Minor traffic delay on main route',
        'Taking alternate route due to construction',
        'Weather conditions affecting travel time',
        'Estimated arrival time updated'
    ];

    return Array.from({length: 3}, (_, i) => ({
        id: i + 1,
        van_id: vanId,
        type: alertTypes[i % alertTypes.length],
        title: alertTitles[i % alertTitles.length],
        message: alertMessages[i % alertMessages.length],
        created_at: new Date(Date.now() - i * 300000).toISOString() // 5 minutes apart
    }));
}

// Load alerts for the van
async function loadAlerts(vanId) {
    if (!vanId) return;

    try {
        // Get alerts for this van
        const { data: alerts, error } = await supabase
            .from('alerts')
            .select('*')
            .eq('van_id', vanId)
            .order('created_at', { ascending: false })
            .limit(10);
            
        // Use test data if no real alerts exist
        const alertsToShow = (alerts && alerts.length > 0) ? alerts : generateTestAlerts(vanId);

        if (error) {
            console.error('Error fetching alerts:', error);
            document.getElementById('alerts-container').innerHTML = 
                '<p class="error">Unable to load notifications</p>';
            return;
        }

        const alertsContainer = document.getElementById('alerts-container');
        alertsContainer.innerHTML = '';

        alertsToShow.forEach(alert => {
            const alertElement = document.createElement('div');
            alertElement.className = `alert-item ${alert.type || 'info'}`;
            
            // Format the date nicely
            const date = new Date(alert.created_at);
            const timeAgo = getTimeAgo(date);
            
            alertElement.innerHTML = `
                <div class="alert-header">
                    <h4>${alert.title}</h4>
                    <span class="alert-time" title="${date.toLocaleString()}">${timeAgo}</span>
                </div>
                <p>${alert.message}</p>
                ${alert.action ? `<a href="#" class="alert-action">${alert.action}</a>` : ''}
            `;
            alertsContainer.appendChild(alertElement);
        });

        // Add last update time
        const lastUpdate = document.createElement('div');
        lastUpdate.className = 'last-update';
        lastUpdate.textContent = `Last updated: ${new Date().toLocaleTimeString()}`;
        alertsContainer.appendChild(lastUpdate);
    } catch (error) {
        console.error('Error in loadAlerts:', error);
        document.getElementById('alerts-container').innerHTML = 
            '<p class="error">Error loading notifications</p>';
    }
}

// Helper function to format time ago
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + ' years ago';
    
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + ' months ago';
    
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + ' days ago';
    
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + ' hours ago';
    
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + ' minutes ago';
    
    return Math.floor(seconds) + ' seconds ago';
}


// Set up real-time subscriptions
function setupRealtimeSubscriptions(vanId) {
    console.log('Setting up real-time subscriptions for van:', vanId);
    
    // Subscribe to location updates
    const locationSubscription = supabase
        .channel(`locations-${vanId}`)
        .on('postgres_changes', {
            event: '*', // Listen for all changes
            schema: 'public',
            table: 'locations',
            filter: `van_id=eq.${vanId}`
        }, payload => {
            console.log('Received location update:', payload);
            updateVanLocation(vanId);
        })
        .subscribe(status => {
            console.log('Location subscription status:', status);
        });

    // Subscribe to alerts
    const alertsSubscription = supabase
        .channel(`alerts-${vanId}`)
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'alerts',
            filter: `van_id=eq.${vanId}`
        }, payload => {
            console.log('Received alert:', payload);
            loadAlerts(vanId);
            // Show notification for new alerts
            if (payload.eventType === 'INSERT') {
                showNotification(payload.new.title, payload.new.message);
            }
        })
        .subscribe(status => {
            console.log('Alerts subscription status:', status);
        });

    return { locationSubscription, alertsSubscription };
}

// Show browser notification
function showNotification(title, message) {
    if (!("Notification" in window)) {
        console.log("This browser does not support notifications");
        return;
    }

    if (Notification.permission === "granted") {
        new Notification(title, { body: message });
    } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                new Notification(title, { body: message });
            }
        });
    }
}

// Logout functionality
document.getElementById('logout-btn').addEventListener('click', async () => {
    try {
        await supabase.auth.signOut();
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Error signing out:', error);
        alert('Error signing out');
    }
});

// Initialize the dashboard when the page loads
document.addEventListener('DOMContentLoaded', initDashboard);

// Clean up subscriptions and intervals when leaving the page
window.addEventListener('beforeunload', () => {
    console.log('Cleaning up...');
    if (updateInterval) {
        clearInterval(updateInterval);
    }
    // Unsubscribe from all channels
    supabase.removeAllChannels();
});