<?php
require_once '../includes/config.php';

header('Content-Type: application/json');

// Verificar autenticação
if (!isLoggedIn()) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Não autenticado']);
    exit;
}

// Verificar método
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método não permitido']);
    exit;
}

// Ler input
$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['comment_id'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'ID do comentário obrigatório']);
    exit;
}

$comment_id = (int)$input['comment_id'];
$user_id = $_SESSION['user_id'];

try {
    // Verificar se comentário existe
    $stmt = $pdo->prepare("SELECT id FROM comments WHERE id = ?");
    $stmt->execute([$comment_id]);
    
    if (!$stmt->fetch()) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Comentário não encontrado']);
        exit;
    }
    
    // Verificar se já curtiu
    $stmt = $pdo->prepare("SELECT id FROM comment_likes WHERE user_id = ? AND comment_id = ?");
    $stmt->execute([$user_id, $comment_id]);
    $existing_like = $stmt->fetch();
    
    if ($existing_like) {
        // Remover curtida
        $stmt = $pdo->prepare("DELETE FROM comment_likes WHERE user_id = ? AND comment_id = ?");
        $stmt->execute([$user_id, $comment_id]);
        $liked = false;
    } else {
        // Adicionar curtida
        $stmt = $pdo->prepare("INSERT INTO comment_likes (user_id, comment_id) VALUES (?, ?)");
        $stmt->execute([$user_id, $comment_id]);
        $liked = true;
    }
    
    // Atualizar contador manualmente (caso os triggers não funcionem)
    $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM comment_likes WHERE comment_id = ?");
    $stmt->execute([$comment_id]);
    $likes_count = $stmt->fetch()['total'];
    
    $stmt = $pdo->prepare("UPDATE comments SET likes_count = ? WHERE id = ?");
    $stmt->execute([$likes_count, $comment_id]);
    
    // Buscar contador atualizado
    $stmt = $pdo->prepare("SELECT likes_count FROM comments WHERE id = ?");
    $stmt->execute([$comment_id]);
    $comment = $stmt->fetch();
    
    echo json_encode([
        'success' => true,
        'liked' => $liked,
        'likes_count' => (int)$comment['likes_count']
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>