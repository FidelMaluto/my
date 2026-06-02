<?php
require_once '../includes/config.php';

header('Content-Type: application/json');

// Debug: log da requisição
error_log("Follow request: " . json_encode([
    'method' => $_SERVER['REQUEST_METHOD'],
    'input' => file_get_contents('php://input'),
    'session' => $_SESSION ?? [],
    'user_id' => $_SESSION['user_id'] ?? null
]));

if (!isLoggedIn()) {
    http_response_code(401);
    echo json_encode(['error' => 'Usuário não autenticado']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Método não permitido']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['user_id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'ID do usuário é obrigatório']);
    exit;
}

$following_id = (int)$input['user_id'];
$follower_id = $_SESSION['user_id'];

// Não pode seguir a si mesmo
if ($follower_id === $following_id) {
    http_response_code(400);
    echo json_encode(['error' => 'Você não pode seguir a si mesmo']);
    exit;
}

try {
    // Verificar se o usuário existe
    $stmt = $pdo->prepare("SELECT id FROM users WHERE id = ?");
    $stmt->execute([$following_id]);
    
    if (!$stmt->fetch()) {
        http_response_code(404);
        echo json_encode(['error' => 'Usuário não encontrado']);
        exit;
    }
    
    // Verificar se já está seguindo
    $stmt = $pdo->prepare("SELECT id FROM follows WHERE follower_id = ? AND following_id = ?");
    $stmt->execute([$follower_id, $following_id]);
    $existing_follow = $stmt->fetch();
    
    if ($existing_follow) {
        // Deixar de seguir
        $stmt = $pdo->prepare("DELETE FROM follows WHERE id = ?");
        $stmt->execute([$existing_follow['id']]);
        $action = 'unfollowed';
        $is_following = false;
    } else {
        // Seguir
        $stmt = $pdo->prepare("INSERT INTO follows (follower_id, following_id) VALUES (?, ?)");
        $stmt->execute([$follower_id, $following_id]);
        $action = 'followed';
        $is_following = true;
    }
    
    // Buscar contadores atualizados
    $followers_stmt = $pdo->prepare("SELECT COUNT(*) as count FROM follows WHERE following_id = ?");
    $followers_stmt->execute([$following_id]);
    $followers_count = $followers_stmt->fetchColumn();
    
    echo json_encode([
        'success' => true,
        'action' => $action,
        'is_following' => $is_following,
        'followers_count' => $followers_count
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Erro interno do servidor']);
}
?>