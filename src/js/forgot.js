import { supabase } from './supabaseClient.js';

const resetForm = document.getElementById('reset-form');

resetForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const newPassword = document.getElementById('new-password').value;
  const confirmPassword = document.getElementById('confirm-password').value;

  if (newPassword !== confirmPassword) {
    alert('Passwords do not match!');
    return;
  }

  try {
    // Supabase handles password reset based on the session from the email link
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      console.error('Password reset error:', error);
      alert(error.message);
      return;
    }

    alert('Password updated successfully! Please log in again.');
    window.location.href = './login.html';
  } catch (err) {
    console.error('Unexpected error:', err);
    alert('An unexpected error occurred. Please try again.');
  }
});
