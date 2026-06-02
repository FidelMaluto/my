<?php
ob_start();
session_start();
require_once '../includes/config.php';
ob_end_clean();

header('Content-Type: application/json');

try {
    $video_id = isset($_GET['video_id']) ? (int)$_GET['video_id'] : 0;
    
    if (!$video_id) {
        echo json_encode(['success' => false, 'message' => 'Video ID obrigatório']);
        exit;
    }
    
    $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM comments WHERE video_id = ?");
    $stmt->execute([$video_id]);
    $result = $stmt->fetch();
    
    echo json_encode([
        'success' => true, 
        'video_id' => $video_id,
        'total_comments' => $result['total'],
        'message' => 'API funcionando'
    ]);
    
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Erro: ' . $e->getMessage()]);
}
?>