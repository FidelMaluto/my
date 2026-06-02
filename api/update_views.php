<?php
// Limpar output buffer e suprimir avisos
ob_start();
error_reporting(E_ERROR | E_PARSE); // Apenas erros fatais
ini_set('display_errors', 0);

require_once '../includes/config.php';

// Limpar qualquer output anterior
ob_end_clean();

header('Content-Type: application/json');
header('Cache-Control: no-cache, must-revalidate');
error_log("update_views.php: Iniciando...");

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Método não permitido']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['video_id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'ID do vídeo é obrigatório']);
    exit;
}

$video_id = (int)$input['video_id'];
$user_id = isLoggedIn() ? $_SESSION['user_id'] : null;
$ip_address = $_SERVER['REMOTE_ADDR'];
$user_agent = $_SERVER['HTTP_USER_AGENT'] ?? '';

error_log("update_views.php: Video ID: $video_id, User ID: $user_id, IP: $ip_address");

try {
    // Verificar se o vídeo existe
    $stmt = $pdo->prepare("SELECT id FROM videos WHERE id = ?");
    $stmt->execute([$video_id]);
    
    if (!$stmt->fetch()) {
        error_log("update_views.php: Vídeo não encontrado");
        http_response_code(404);
        echo json_encode(['error' => 'Vídeo não encontrado']);
        exit;
    }
    
    // Verificar se já foi visualizado recentemente (mesmo IP nas últimas 30 minutos)
    $stmt = $pdo->prepare("
        SELECT id FROM video_views 
        WHERE video_id = ? AND ip_address = ? AND viewed_at > DATE_SUB(NOW(), INTERVAL 30 MINUTE)
    ");
    $stmt->execute([$video_id, $ip_address]);
    
    if (!$stmt->fetch()) {
        error_log("update_views.php: Registrando nova visualização");
        
        // Registrar nova visualização
        $stmt = $pdo->prepare("
            INSERT INTO video_views (video_id, user_id, ip_address, user_agent) 
            VALUES (?, ?, ?, ?)
        ");
        $stmt->execute([$video_id, $user_id, $ip_address, $user_agent]);
        
        // Atualizar contador no vídeo
        $stmt = $pdo->prepare("
            UPDATE videos 
            SET views_count = (SELECT COUNT(*) FROM video_views WHERE video_id = ?) 
            WHERE id = ?
        ");
        $stmt->execute([$video_id, $video_id]);
        
        // Buscar novo count para confirmar
        $stmt = $pdo->prepare("SELECT views_count FROM videos WHERE id = ?");
        $stmt->execute([$video_id]);
        $new_count = $stmt->fetchColumn();
        
        error_log("update_views.php: Views atualizadas para: $new_count");
        echo json_encode(['success' => true, 'message' => 'Visualização registrada', 'views_count' => $new_count]);
    } else {
        error_log("update_views.php: Visualização já registrada recentemente");
        echo json_encode(['success' => true, 'message' => 'Visualização já registrada']);
    }
    
} catch (Exception $e) {
    error_log("update_views.php: Erro capturado - " . $e->getMessage());
    error_log("update_views.php: Stack trace - " . $e->getTraceAsString());
    http_response_code(500);
    echo json_encode([
        'error' => 'Erro interno do servidor',
        'details' => $e->getMessage()
    ]);
}
exit;
?>