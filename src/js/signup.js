// Get the initialized Supabase client
const supabase = window.supabaseClient;

const signupForm = document.getElementById('signup-form');

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    console.log('Form submitted');

    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;

    try {
        console.log('Starting signup process...');
        
        // Normalize the email
        const emailTrim = email.trim().toLowerCase();
        console.log('Normalized email:', emailTrim);

        // Check auth users first
        console.log('Checking auth system for existing user...');
        const { data: authCheck, error: authCheckError } = await supabase.auth.admin.listUsers();
        if (authCheckError) {
            console.error('Auth check error:', authCheckError);
        } else if (authCheck?.users?.some(u => u.email?.toLowerCase() === emailTrim)) {
            alert('This email is already registered. Please try logging in instead.');
            return;
        }

        // Check users table with multiple email formats
        console.log('Checking users table for email:', emailTrim);
        const { data: existingUser, error: checkError } = await supabase
            .from('users')
            .select('id, email')
            .or(`email.ilike.${emailTrim},email.eq.${emailTrim}`);

        if (checkError) {
            console.error('Error checking existing user:', checkError);
            alert('Error checking email availability. Please try again.');
            return;
        }

        if (existingUser && existingUser.length > 0) {
            console.log('Email already exists:', emailTrim);
            alert('An account with this email already exists. Please use a different email or try logging in.');
            return;
        }

        // Sign up with Supabase Auth using normalized email
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password
        });

        if (error) {
            console.error('Signup error:', error);
            // Handle specific auth errors
            if (error.message.includes('already registered')) {
                alert('This email is already registered. Please try logging in instead.');
            } else if (error.message.includes('password')) {
                alert('Password error: ' + error.message);
            } else {
                alert(error.message);
            }
            return;
        }

        console.log('Signup successful, adding user to database...');

        // Add user to 'users' table
        const { data: userData, error: dbError } = await supabase
            .from('users')
            .insert([{ 
                id: data.user.id, 
                name, 
                email: email.trim().toLowerCase(), // Ensure consistent email format
                role 
            }])
            .select(); // Return the inserted record

        if (dbError) {
            console.error('Database error:', dbError);
            // Handle specific database errors
            if (dbError.code === '23505') {
                alert('This email is already registered. Please use a different email.');
            } else {
                alert('Error creating user account: ' + dbError.message);
            }
            return;
        }

        // Log the inserted user for debugging
        console.log('Inserted user record:', userData);

        console.log('User added to database successfully');
        alert('Account created successfully! Please login with your credentials.');
        
        // Add a small delay before redirect
        setTimeout(() => {
            console.log('Redirecting to login page...');
            window.location.href = './login.html';
        }, 500);

    } catch (error) {
        console.error('Unexpected error:', error);
        alert('An unexpected error occurred. Please try again.');
    }
});

