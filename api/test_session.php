<?php
session_start();
require_once '../includes/config.php';

header('Content-Type: application/json');

echo json_encode([
    'logged_in' => isLoggedIn(),
    'session_data' => $_SESSION ?? [],
    'user_id' => $_SESSION['user_id'] ?? null
]);
?>