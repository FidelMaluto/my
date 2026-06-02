<?php
// Configurar timezone
date_default_timezone_set('America/Sao_Paulo');

// Configurações do banco de dados
define('DB_HOST', 'localhost');
define('DB_NAME', 'mytube_db');
define('DB_USER', 'root');
define('DB_PASS', 'Angola@123');

// Configurações gerais
define('SITE_URL', 'http://localhost/mytube');
define('UPLOAD_DIR', __DIR__ . '/../uploads/');
define('MAX_VIDEO_SIZE', 50 * 1024 * 1024); // 50MB
define('ALLOWED_VIDEO_TYPES', ['mp4', 'avi', 'mov', 'wmv']);

// Iniciar sessão
session_start();

try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME, DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    
    // Configurar timezone do MySQL para ser igual ao PHP
    $pdo->exec("SET time_zone = '-03:00'");
} catch(PDOException $e) {
    die("Erro na conexão: " . $e->getMessage());
}

// Função para verificar se o usuário está logado
function isLoggedIn() {
    return isset($_SESSION['user_id']);
}

// Função para garantir que os dados do usuário estão na sessão
function ensureUserData() {
    global $pdo;
    if (isLoggedIn() && !isset($_SESSION['profile_picture'])) {
        $stmt = $pdo->prepare("SELECT profile_picture, username, full_name FROM users WHERE id = ?");
        $stmt->execute([$_SESSION['user_id']]);
        $user = $stmt->fetch();
        
        if ($user) {
            $_SESSION['profile_picture'] = $user['profile_picture'];
            $_SESSION['username'] = $user['username'];
            $_SESSION['full_name'] = $user['full_name'];
        }
    }
}

// Função para redirecionar
function redirect($url) {
    if (!headers_sent()) {
        header("Location: " . $url);
        exit();
    } else {
        echo "<script>window.location.href = '$url';</script>";
        exit();
    }
}

// Função para limpar dados de entrada
function sanitize($data) {
    return htmlspecialchars(strip_tags(trim($data)));
}

// Função para formatar tempo
function timeAgo($datetime) {
    $time = time() - strtotime($datetime);
    
    // Menos de 10 segundos
    if ($time < 10) return 'agora';
    
    // Menos de 1 hora - mostrar em minutos
    if ($time < 3600) {
        $minutes = floor($time / 60);
        // Se ainda não completou 1 minuto, mostrar 1min
        if ($minutes == 0) $minutes = 1;
        return $minutes . 'min';
    }
    
    // Menos de 24 horas - mostrar em horas
    if ($time < 86400) {
        $hours = floor($time / 3600);
        return $hours . 'h';
    }
    
    // 24 horas ou mais - mostrar data completa
    return date('d/m/Y', strtotime($datetime));
}
?>