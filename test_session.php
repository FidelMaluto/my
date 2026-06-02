<?php
session_start();
require_once 'includes/config.php';

echo "Status da Sessão: " . json_encode([
    'session_id' => session_id(),
    'session_status' => session_status(),
    'user_id' => $_SESSION['user_id'] ?? 'não definido',
    'isLoggedIn' => isLoggedIn(),
    'all_session' => $_SESSION
]);
?>