<?php
ob_start(); // Capturar output para evitar problemas com headers
session_start();
require_once '../includes/config.php';

// Limpar qualquer output anterior
ob_end_clean();

header('Content-Type: application/json');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');
error_log("add_comment.php: Iniciando...");

if (!isLoggedIn()) {
    error_log("add_comment.php: Usuário não autenticado");
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Usuário não autenticado']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    error_log("add_comment.php: Método não permitido - " . $_SERVER['REQUEST_METHOD']);
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método não permitido']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
error_log("add_comment.php: Input recebido - " . json_encode($input));

if (!isset($input['video_id']) || !isset($input['comment_text'])) {
    error_log("add_comment.php: Dados obrigatórios não fornecidos");
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Dados obrigatórios não fornecidos']);
    exit;
}

$video_id = (int)$input['video_id'];
$comment_text = trim($input['comment_text']);
$parent_comment_id = isset($input['parent_comment_id']) ? (int)$input['parent_comment_id'] : null;
$user_id = $_SESSION['user_id'];

if (empty($comment_text)) {
    http_response_code(400);
    echo json_encode(['error' => 'Comentário não pode estar vazio']);
    exit;
}

if (strlen($comment_text) > 500) {
    http_response_code(400);
    echo json_encode(['error' => 'Comentário muito longo (máximo 500 caracteres)']);
    exit;
}

try {
    // Verificar se o vídeo existe
    $stmt = $pdo->prepare("SELECT id FROM videos WHERE id = ?");
    $stmt->execute([$video_id]);
    
    if (!$stmt->fetch()) {
        http_response_code(404);
        echo json_encode(['error' => 'Vídeo não encontrado']);
        exit;
    }
    
    // Se for resposta, verificar se o comentário pai existe
    if ($parent_comment_id) {
        $stmt = $pdo->prepare("SELECT id, video_id FROM comments WHERE id = ?");
        $stmt->execute([$parent_comment_id]);
        $parent_comment = $stmt->fetch();
        
        if (!$parent_comment) {
            http_response_code(404);
            echo json_encode(['error' => 'Comentário pai não encontrado']);
            exit;
        }
        
        // Verificar se o comentário pai é do mesmo vídeo
        if ($parent_comment['video_id'] != $video_id) {
            http_response_code(400);
            echo json_encode(['error' => 'Comentário pai não pertence a este vídeo']);
            exit;
        }
    }
    
    // Inserir comentário (com suporte a parent_comment_id)
    $stmt = $pdo->prepare("
        INSERT INTO comments (user_id, video_id, comment_text, parent_comment_id) 
        VALUES (?, ?, ?, ?)
    ");
    
    if ($stmt->execute([$user_id, $video_id, $comment_text, $parent_comment_id])) {
        $comment_id = $pdo->lastInsertId();
        
        // Buscar dados do comentário recém criado
        $stmt = $pdo->prepare("
            SELECT 
                c.*,
                u.username,
                u.full_name,
                u.profile_picture,
                u.is_verified
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.id = ?
        ");
        
        $stmt->execute([$comment_id]);
        $comment = $stmt->fetch();
        
        // Calcular informações de edição para o comentário recém-criado
        $is_author = ($comment['user_id'] == $user_id);
        $time_since_created = time() - strtotime($comment['created_at']);
        $within_edit_window = $time_since_created <= 120; // 2 minutos
        
        $formatted_comment = [
            'id' => $comment['id'],
            'comment_text' => $comment['comment_text'],
            'likes_count' => $comment['likes_count'],
            'created_at' => $comment['created_at'],
            'time_ago' => timeAgo($comment['created_at']),
            'user_id' => $comment['user_id'],
            'username' => $comment['username'],
            'full_name' => $comment['full_name'],
            'profile_picture' => $comment['profile_picture'] ?? 'default.jpg',
            'is_verified' => (bool)$comment['is_verified'],
            'user_liked' => false,
            'replies' => [],
            'replies_count' => 0,
            'parent_comment_id' => $comment['parent_comment_id'],
            'can_edit' => $is_author && $within_edit_window,
            'edit_time_left' => $within_edit_window ? (120 - $time_since_created) : 0
        ];
        
        echo json_encode([
            'success' => true,
            'comment' => $formatted_comment
        ]);
    } else {
        throw new Exception('Erro ao inserir comentário');
    }
    
} catch (Exception $e) {
    error_log("add_comment.php: Erro - " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Erro interno do servidor: ' . $e->getMessage()]);
}
?>