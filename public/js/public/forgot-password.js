const forgotPasswordForm = document.getElementById('forgotPasswordForm');
if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener('submit', async (e) => {

        e.preventDefault();

        const email =
            document.getElementById('email').value.trim();

        const res = await fetch(
            `${API_BASE}/auth/forgot-password`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email })
            }
        );

        const data = await res.json();

        alert(
            data.message ||
            'Se o e-mail existir, um link foi enviado.'
        );
    });
}

const resetForm = document.getElementById('resetForm');
if (resetForm) {
    resetForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const token = new URLSearchParams(window.location.search).get('token');
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (!token) {
            alert('Link de recuperação inválido.');
            return;
        }
        if (password.length < 8) {
            alert('A nova senha deve possuir pelo menos 8 caracteres.');
            return;
        }
        if (password !== confirmPassword) {
            alert('As senhas não coincidem.');
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/auth/reset-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password })
            });
            const data = await res.json();

            if (!res.ok) {
                alert(data.error || 'Não foi possível redefinir a senha.');
                return;
            }

            alert(data.message);
            window.location.href = '/login';
        } catch (error) {
            console.error(error);
            alert('Erro de conexão com o servidor.');
        }
    });
}