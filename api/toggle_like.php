<?php
require_once '../includes/config.php';

header('Content-Type: application/json');

// Debug: log da sessão
error_log("Session debug: " . json_encode([
    'session_id' => session_id(),
    'user_id' => $_SESSION['user_id'] ?? 'not set',
    'isLoggedIn' => isLoggedIn(),
    'session_data' => $_SESSION
]));

if (!isLoggedIn()) {
    http_response_code(401);
    echo json_encode([
        'error' => 'Usuário não autenticado',
        'debug' => [
            'session_id' => session_id(),
            'user_id_exists' => isset($_SESSION['user_id']),
            'user_id' => $_SESSION['user_id'] ?? null
        ]
    ]);
    exit;
}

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
$user_id = $_SESSION['user_id'];

try {
    // Verificar se o vídeo existe
    $stmt = $pdo->prepare("SELECT id FROM videos WHERE id = ?");
    $stmt->execute([$video_id]);
    
    if (!$stmt->fetch()) {
        http_response_code(404);
        echo json_encode(['error' => 'Vídeo não encontrado']);
        exit;
    }
    
    // Verificar se já curtiu
    $stmt = $pdo->prepare("SELECT id FROM video_likes WHERE user_id = ? AND video_id = ?");
    $stmt->execute([$user_id, $video_id]);
    $existing_like = $stmt->fetch();
    
    if ($existing_like) {
        // Remover like
        $stmt = $pdo->prepare("DELETE FROM video_likes WHERE id = ?");
        $stmt->execute([$existing_like['id']]);
        $action = 'unliked';
    } else {
        // Adicionar like
        $stmt = $pdo->prepare("INSERT INTO video_likes (user_id, video_id) VALUES (?, ?)");
        $stmt->execute([$user_id, $video_id]);
        $action = 'liked';
    }
    
    // Buscar novo contador de likes
    $stmt = $pdo->prepare("SELECT COUNT(*) as likes_count FROM video_likes WHERE video_id = ?");
    $stmt->execute([$video_id]);
    $result = $stmt->fetch();
    
    echo json_encode([
        'success' => true,
        'action' => $action,
        'liked' => ($action === 'liked'),
        'likes_count' => (int)$result['likes_count']
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erro interno do servidor']);
}
?>