const supabaseUrl = 'https://rvvnmpubirspgcgdwiph.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ2dm5tcHViaXJzcGdjZ2R3aXBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzOTY3ODMsImV4cCI6MjA3Njk3Mjc4M30.rRRRgc-LxCuBuH0cqpQ0UgbdpPPS0Ctf_linPwN9Heo';
const supabase = supabase.createClient(supabaseUrl, supabaseKey);

const resetForm = document.getElementById('reset-form');

resetForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (newPassword !== confirmPassword) {
        alert("Passwords do not match!");
        return;
    }

    // Update password for logged-in user
    const { data, error } = await supabase.auth.updateUser({
        password: newPassword
    });

    if (error) {
        alert(error.message);
    } else {
        alert("Password reset successfully!");
        window.location.href = 'index.html';
    }
});
