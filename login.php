<?php
require_once 'includes/config.php';

// Se já estiver logado, redirecionar para home
if (isLoggedIn()) {
    redirect('index.php');
}

$error = '';
$success = '';

if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    if (isset($_POST['login'])) {
        // LOGIN
        $username = trim($_POST['username']);
        $password = $_POST['password'];
        
        if (empty($username) || empty($password)) {
            $error = 'Por favor, preencha todos os campos.';
        } else {
            $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ? OR email = ?");
            $stmt->execute([$username, $username]);
            $user = $stmt->fetch();
            
            if ($user && password_verify($password, $user['password'])) {
                $_SESSION['user_id'] = $user['id'];
                $_SESSION['username'] = $user['username'];
                $_SESSION['full_name'] = $user['full_name'];
                $_SESSION['profile_picture'] = $user['profile_picture'];
                
                // Usar JavaScript para redirecionamento mais confiável
                echo "<script>window.location.href = 'index.php';</script>";
                exit();
            } else {
                $error = 'Usuário ou senha incorretos.';
            }
        }
    } 
    
    
    elseif (isset($_POST['register'])) {
        // CADASTRO
        $username = trim($_POST['reg_username']);
        $email = trim($_POST['reg_email']);
        $full_name = trim($_POST['reg_full_name']);
        $password = $_POST['reg_password'];
        $confirm_password = $_POST['reg_confirm_password'];
        
        // Validações
        if (empty($username) || empty($email) || empty($full_name) || empty($password)) {
            $error = 'Por favor, preencha todos os campos.';
        } elseif (strlen($username) < 3) {
            $error = 'Nome de usuário deve ter pelo menos 3 caracteres.';
        } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $error = 'E-mail inválido.';
        } elseif (strlen($password) < 6) {
            $error = 'Senha deve ter pelo menos 6 caracteres.';
        } elseif ($password !== $confirm_password) {
            $error = 'Senhas não conferem.';
        } else {
            // Verificar se usuário/email já existe
            $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
            $stmt->execute([$username, $email]);
            
            if ($stmt->fetch()) {
                $error = 'Nome de usuário ou e-mail já existe.';
            } else {
                // Criar usuário
                $hashed_password = password_hash($password, PASSWORD_DEFAULT);
                $stmt = $pdo->prepare("INSERT INTO users (username, email, full_name, password) VALUES (?, ?, ?, ?)");
                
                if ($stmt->execute([$username, $email, $full_name, $hashed_password])) {
                    $success = 'Conta criada com sucesso! Faça login.';
                } else {
                    $error = 'Erro ao criar conta. Tente novamente.';
                }
            }
        }
    }
}
?>

<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MyTube - Login</title>
    <link rel="stylesheet" href="assets/css/auth.css">
    <link rel="stylesheet" href="assets/css/main.css">
</head>
<body class="auth-body">
    <div class="auth-container">
        <div class="auth-card">
            <div class="logo">
                <h1>MyTube</h1>
                <p>Compartilhe seus momentos</p>
            </div>
            
            <?php if ($error): ?>
                <div class="alert alert-error"><?php echo $error; ?></div>
            <?php endif; ?>
            
            <?php if ($success): ?>
                <div class="alert alert-success"><?php echo $success; ?></div>
            <?php endif; ?>
            
            <div class="auth-tabs">
                <button class="tab-btn active" onclick="showLogin()">Entrar</button>
                <button class="tab-btn" onclick="showRegister()">Cadastrar</button>
            </div>
            
            <!-- Formulário de Login -->
            <form id="loginForm" method="POST" class="auth-form active">
                <div class="input-group">
                    <input type="text" name="username" placeholder="Nome de usuário ou e-mail" required>
                </div>
                <div class="input-group">
                    <input type="password" name="password" placeholder="Senha" required>
                </div>
                <button type="submit" name="login" class="btn btn-primary">Entrar</button>
                <p class="forgot-password">
                    <a href="#" onclick="alert('Funcionalidade em desenvolvimento!')">Esqueceu a senha?</a>
                </p>
            </form>
            
            <!-- Formulário de Cadastro -->
            <form id="registerForm" method="POST" class="auth-form">
                <div class="input-group">
                    <input type="text" name="reg_username" placeholder="Nome de usuário" required>
                </div>
                <div class="input-group">
                    <input type="email" name="reg_email" placeholder="E-mail" required>
                </div>
                <div class="input-group">
                    <input type="text" name="reg_full_name" placeholder="Nome completo" required>
                </div>
                <div class="input-group">
                    <input type="password" name="reg_password" placeholder="Senha" required>
                </div>
                <div class="input-group">
                    <input type="password" name="reg_confirm_password" placeholder="Confirmar senha" required>
                </div>
                <button type="submit" name="register" class="btn btn-primary">Criar Conta</button>
                <p class="terms">
                    Ao cadastrar-se, você concorda com nossos 
                    <a href="#" onclick="alert('Termos em desenvolvimento!')">Termos de Uso</a>
                </p>
            </form>
        </div>
    </div>
    
    <script src="assets/js/auth.js"></script>
</body>
</html>