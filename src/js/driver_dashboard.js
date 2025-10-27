import { supabaseClient } from './supabaseClient.js';

let map, marker;

async function initDashboard() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) {
    alert("Please log in.");
    window.location.href = "login.html";
    return;
  }

  const userId = session.user.id;

  // Fetch driver info
  const { data: driver, error: userError } = await supabaseClient
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (userError || !driver) return console.error(userError);

  document.getElementById("driver-name").textContent = driver.name;
  document.getElementById("driver-status").textContent = driver.status || "Pending";

  // Fetch van info
  const { data: van, error: vanError } = await supabaseClient
    .from('vans')
    .select('*')
    .eq('id', driver.van_id)
    .single();

  if (vanError || !van) return console.error(vanError);

  document.getElementById("van-number").textContent = van.van_number;
  document.getElementById("van-route").textContent = van.route || "Not set";

  // Start Realtime tracking
  startRealtimeTracking(van.id);
}

function initMap(lat, lng) {
  const position = { lat: parseFloat(lat), lng: parseFloat(lng) };
  map = new google.maps.Map(document.getElementById("map"), {
    zoom: 15,
    center: position
  });

  marker = new google.maps.Marker({
    position,
    map,
    title: "Van Location"
  });
}

function startRealtimeTracking(vanId) {
  const subscription = supabaseClient
    .channel('public:locations')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'locations', filter: `van_id=eq.${vanId}` },
      payload => {
        const latest = payload.new;
        const position = {
          lat: parseFloat(latest.latitude),
          lng: parseFloat(latest.longitude)
        };

        document.getElementById("location-status").textContent =
          `Last update: ${new Date(latest.timestamp).toLocaleTimeString()}`;

        if (!map) {
          initMap(latest.latitude, latest.longitude);
        } else {
          smoothMarkerMove(marker, position);
          map.panTo(position);
        }
      }
    )
    .subscribe();
}

function smoothMarkerMove(marker, newPosition) {
  const oldPosition = marker.getPosition();
  const steps = 30;
  let i = 0;
  const deltaLat = (newPosition.lat - oldPosition.lat()) / steps;
  const deltaLng = (newPosition.lng - oldPosition.lng()) / steps;

  const move = () => {
    i++;
    const lat = oldPosition.lat() + deltaLat * i;
    const lng = oldPosition.lng() + deltaLng * i;
    marker.setPosition({ lat, lng });
    if (i < steps) requestAnimationFrame(move);
  };
  move();
}

initDashboard();
