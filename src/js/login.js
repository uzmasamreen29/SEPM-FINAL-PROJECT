// Get the initialized Supabase client
const supabase = window.supabaseClient;

const loginForm = document.getElementById('login-form');

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  console.log('Attempting to sign in...');

  // 1️⃣ Sign in with Supabase
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    console.error('Sign in error:', error);
    alert(error.message);
    return;
  }

  console.log('Sign in successful, fetching user data...');

  // 2️⃣ Fetch user info from 'users' table
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('*')
    .eq('id', data.user.id)
    .single();

  if (userError || !userData) {
    console.error('User data error:', userError);
    alert("Failed to get user info");
    return;
  }

  console.log('User data retrieved:', userData);

  // 3️⃣ Redirect based on role
  if (userData.role === 'admin') {
    console.log('Redirecting to admin dashboard...');
    window.location.href = 'admin_dashboard.html';
  } else if (userData.role === 'student') {
    console.log('Redirecting to student dashboard...');
    window.location.href = 'dashboard.html';
  } else {
    console.log('Redirecting to driver dashboard...');
    window.location.href = 'driver_dashboard.html';
  }
});
