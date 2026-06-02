<?php
require_once '../includes/config.php';

header('Content-Type: application/json');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método não permitido']);
    exit;
}

$video_id = isset($_GET['video_id']) ? (int)$_GET['video_id'] : 0;

if (!$video_id) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'ID do vídeo é obrigatório']);
    exit;
}

try {
    // Buscar comentários principais (sem parent_comment_id)
    $stmt = $pdo->prepare("
        SELECT 
            c.id,
            c.comment_text,
            c.likes_count,
            c.created_at,
            c.parent_comment_id,
            u.id as user_id,
            u.username,
            u.full_name,
            u.profile_picture,
            u.is_verified,
            (SELECT COUNT(*) FROM comments r WHERE r.parent_comment_id = c.id) as replies_count_real
        FROM comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.video_id = ? AND c.parent_comment_id IS NULL
        ORDER BY c.created_at DESC
        LIMIT 50
    ");
    
    $stmt->execute([$video_id]);
    $comments = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Buscar respostas para os comentários principais
    if (!empty($comments)) {
        $comment_ids = array_column($comments, 'id');
        $placeholders = str_repeat('?,', count($comment_ids) - 1) . '?';
        
        $stmt = $pdo->prepare("
            SELECT 
                c.id,
                c.comment_text,
                c.likes_count,
                c.created_at,
                c.parent_comment_id,
                u.id as user_id,
                u.username,
                u.full_name,
                u.profile_picture,
                u.is_verified
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.parent_comment_id IN ($placeholders)
            ORDER BY c.created_at ASC
        ");
        
        $stmt->execute($comment_ids);
        $replies = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Organizar respostas por comentário pai
        $replies_by_parent = [];
        foreach ($replies as $reply) {
            $replies_by_parent[$reply['parent_comment_id']][] = $reply;
        }
    }
    
    // Verificar likes do usuário (se estiver logado)
    $user_likes = [];
    if (isLoggedIn()) {
        // Coletar todos os IDs (comentários + respostas)
        $all_comment_ids = array_column($comments, 'id');
        if (isset($replies)) {
            $reply_ids = array_column($replies, 'id');
            $all_comment_ids = array_merge($all_comment_ids, $reply_ids);
        }
        
        if (!empty($all_comment_ids)) {
            $placeholders = str_repeat('?,', count($all_comment_ids) - 1) . '?';
            $stmt = $pdo->prepare("
                SELECT comment_id 
                FROM comment_likes 
                WHERE user_id = ? AND comment_id IN ($placeholders)
            ");
            $stmt->execute(array_merge([$_SESSION['user_id']], $all_comment_ids));
            $user_likes = array_column($stmt->fetchAll(), 'comment_id');
        }
    }
    
    // Formatar dados dos comentários principais
    foreach ($comments as &$comment) {
        $comment['user_liked'] = in_array($comment['id'], $user_likes);
        $comment['is_verified'] = (bool)$comment['is_verified'];
        $comment['time_ago'] = timeAgo($comment['created_at']);
        
        // Verificar se pode editar: deve ser o autor E estar dentro de 2 minutos
        $is_author = (isset($_SESSION['user_id']) && $_SESSION['user_id'] == $comment['user_id']);
        $time_since_created = time() - strtotime($comment['created_at']);
        $within_edit_window = $time_since_created <= 120; // 2 minutos = 120 segundos
        
        $comment['can_edit'] = $is_author && $within_edit_window;
        $comment['edit_time_left'] = $within_edit_window ? (120 - $time_since_created) : 0;
        
        // Adicionar respostas se existirem
        $comment['replies'] = [];
        // Usar a contagem real do banco ao invés de calcular pelo array
        $comment['replies_count'] = (int)$comment['replies_count_real'];
        
        if (isset($replies_by_parent[$comment['id']])) {
            foreach ($replies_by_parent[$comment['id']] as $reply) {
                $reply['user_liked'] = in_array($reply['id'], $user_likes);
                $reply['is_verified'] = (bool)$reply['is_verified'];
                $reply['time_ago'] = timeAgo($reply['created_at']);
                
                // Verificar se pode editar a resposta: deve ser o autor E estar dentro de 2 minutos
                $reply_is_author = (isset($_SESSION['user_id']) && $_SESSION['user_id'] == $reply['user_id']);
                $reply_time_since_created = time() - strtotime($reply['created_at']);
                $reply_within_edit_window = $reply_time_since_created <= 120;
                
                $reply['can_edit'] = $reply_is_author && $reply_within_edit_window;
                $reply['edit_time_left'] = $reply_within_edit_window ? (120 - $reply_time_since_created) : 0;
                
                $comment['replies'][] = $reply;
            }
            
            // Validar se a contagem real confere com as respostas carregadas
            if (count($comment['replies']) != $comment['replies_count']) {
                error_log("Aviso: Discrepância na contagem de respostas. Real: {$comment['replies_count']}, Carregadas: " . count($comment['replies']));
            }
        }
    }
    
    echo json_encode([
        'success' => true,
        'comments' => $comments
    ]);
    
} catch (Exception $e) {
    error_log("Erro ao buscar comentários: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Erro interno do servidor']);
}
?>