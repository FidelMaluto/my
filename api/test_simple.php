<?php
header('Content-Type: application/json');
require_once '../includes/config.php';

// Debug inicial
error_log("API chamada iniciada");

try {
    // Verificar conexão
    if (!$pdo) {
        throw new Exception("Conexão com banco não encontrada");
    }
    
    // Testar query simples primeiro
    $test_stmt = $pdo->query("SELECT COUNT(*) as total FROM videos");
    $total = $test_stmt->fetch();
    
    echo json_encode([
        'success' => true,
        'debug' => 'API funcionando',
        'total_videos' => $total['total'],
        'logged_in' => isLoggedIn(),
        'user_id' => $_SESSION['user_id'] ?? 'não logado'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'trace' => $e->getTraceAsString()
    ]);
}
?>