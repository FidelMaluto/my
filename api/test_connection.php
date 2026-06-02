<?php
require_once '../includes/config.php';

header('Content-Type: application/json');

// Testar conexão básica
echo json_encode([
    'status' => 'ok',
    'message' => 'API funcionando',
    'session_status' => session_status(),
    'logged_in' => isLoggedIn(),
    'user_id' => $_SESSION['user_id'] ?? null,
    'method' => $_SERVER['REQUEST_METHOD'],
    'content_type' => $_SERVER['CONTENT_TYPE'] ?? 'not set'
]);
?>