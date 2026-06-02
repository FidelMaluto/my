<?php
session_start();
require_once '../includes/config.php';

header('Content-Type: application/json');

// Teste básico da API
echo json_encode([
    'success' => true,
    'message' => 'API funcionando',
    'logged_in' => isLoggedIn(),
    'method' => $_SERVER['REQUEST_METHOD'],
    'user_id' => $_SESSION['user_id'] ?? null
]);
?>