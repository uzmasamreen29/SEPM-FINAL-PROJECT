const supabaseUrl = 'https://rvvnmpubirspgcgdwiph.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ2dm5tcHViaXJzcGdjZ2R3aXBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzOTY3ODMsImV4cCI6MjA3Njk3Mjc4M30.rRRRgc-LxCuBuH0cqpQ0UgbdpPPS0Ctf_linPwN9Heo';
const supabase = supabase.createClient(supabaseUrl, supabaseKey);



// ---------- SIGNUP ----------
const signupForm = document.getElementById('signup-form');
if(signupForm){
    signupForm.addEventListener('submit', async (e)=>{
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        const role = document.getElementById('signup-role').value;

        const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
        if(authError){ alert(authError.message); return; }

        const { error: dbError } = await supabase.from('users').insert([{
            id: authData.user.id,
            name,
            email,
            role
        }]);
        if(dbError){ alert(dbError.message); return; }

        alert("Signup successful! Please login.");
        window.location.href = "login.html";
    });
}

// ---------- LOGIN ----------
const loginForm = document.getElementById('login-form');
if(loginForm){
    loginForm.addEventListener('submit', async (e)=>{
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if(error){ alert(error.message); return; }

        window.location.href = "dashboard.html";
    });
}
