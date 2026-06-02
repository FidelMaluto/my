<?php
header('Content-Type: application/json');
require_once '../includes/config.php';

// Função para embaralhamento inteligente baseado em peso
function applyIntelligentShuffle($videos, $offset, $limit) {
    if (empty($videos)) return [];
    
    // CORREÇÃO SIMPLES: Se temos poucos vídeos, usar lógica mais flexível
    if (count($videos) <= 6) {
        shuffle($videos);
        
        // Garantir que retornamos o máximo possível
        if ($offset >= count($videos)) {
            return []; // Não há mais vídeos após esse offset
        }
        
        return array_slice($videos, $offset, $limit);
    }
    
    // Separar vídeos em grupos por peso (thresholds mais baixos)
    $high_weight = [];
    $medium_weight = [];
    $low_weight = [];
    
    foreach ($videos as $video) {
        $weight = floatval($video['selection_weight']);
        
        if ($weight > 15) {
            $high_weight[] = $video;
        } elseif ($weight > 8) {
            $medium_weight[] = $video;
        } else {
            $low_weight[] = $video;
        }
    }
    
    // Embaralhar cada grupo
    shuffle($high_weight);
    shuffle($medium_weight);
    shuffle($low_weight);
    
    // Garantir que sempre tenhamos vídeos suficientes
    $final_videos = [];
    $videos_needed = $limit + $offset; // Considerar offset para ter mais buffer
    
    // LÓGICA SIMPLIFICADA: Garantir sempre ter vídeos suficientes
    $all_available = array_merge($high_weight, $medium_weight, $low_weight);
    
    // Calcular quantos vídeos precisamos para cobrir offset + limit
    $total_needed = $offset + $limit;
    
    if (count($all_available) <= $total_needed) {
        // Usar todos os vídeos disponíveis
        $final_videos = $all_available;
    } else {
        // Distribuição mais simples e garantida
        $final_videos = [];
        
        // Pegar proporcionalmente de cada grupo
        $high_take = min(count($high_weight), ceil($total_needed * 0.5));
        $medium_take = min(count($medium_weight), ceil($total_needed * 0.3));
        $low_take = min(count($low_weight), ceil($total_needed * 0.2));
        
        // Se não completou, pegar mais dos grupos disponíveis
        $current_total = $high_take + $medium_take + $low_take;
        if ($current_total < $total_needed) {
            $missing = $total_needed - $current_total;
            
            // Distribuir o que falta entre os grupos que têm mais vídeos
            while ($missing > 0 && ($high_take < count($high_weight) || $medium_take < count($medium_weight) || $low_take < count($low_weight))) {
                if ($high_take < count($high_weight)) { $high_take++; $missing--; }
                if ($missing > 0 && $medium_take < count($medium_weight)) { $medium_take++; $missing--; }
                if ($missing > 0 && $low_take < count($low_weight)) { $low_take++; $missing--; }
            }
        }
        
        $final_videos = array_merge(
            array_slice($high_weight, 0, $high_take),
            array_slice($medium_weight, 0, $medium_take),
            array_slice($low_weight, 0, $low_take)
        );

    }
    
    // Embaralhar o resultado final
    shuffle($final_videos);
    
    // Aplicar offset e limit
    return array_slice($final_videos, $offset, $limit);
}

// Log para debug
// Log removido para performance

// Verificar se está logado
if (!isLoggedIn()) {
    error_log("get_feed.php: Usuário não logado");
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Não autorizado']);
    exit;
}

$user_id = $_SESSION['user_id'];
$offset = isset($_GET['offset']) ? (int)$_GET['offset'] : 0;
$limit = 4; // 4 vídeos por vez

error_log("get_feed.php: user_id=$user_id, offset=$offset, limit=$limit");

try {
    // Buscar vídeos com cálculo de peso para ordenação inteligente
    $sql = "
        SELECT 
            v.id,
            v.title,
            v.description,
            v.video_path,
            v.thumbnail_path,
            v.views_count,
            v.created_at,
            v.user_id as video_user_id,
            u.username,
            u.profile_picture,
            u.is_verified,
            (SELECT COUNT(*) FROM video_likes vl WHERE vl.video_id = v.id) as likes_count,
            (SELECT COUNT(*) FROM comments c WHERE c.video_id = v.id) as comments_count,
            -- Algoritmo de seleção inteligente estilo TikTok
            (
                -- Base score: Todos os vídeos começam com peso igual
                5.0 +
                
                -- Bonus por recência (vídeos das últimas 24h ganham boost)
                CASE 
                    WHEN TIMESTAMPDIFF(HOUR, v.created_at, NOW()) <= 24 THEN 8.0
                    WHEN TIMESTAMPDIFF(HOUR, v.created_at, NOW()) <= 72 THEN 4.0
                    WHEN TIMESTAMPDIFF(DAY, v.created_at, NOW()) <= 7 THEN 2.0
                    ELSE 0.0
                END +
                
                -- Score por engagement (likes têm peso alto)
                (SELECT COUNT(*) FROM video_likes vl WHERE vl.video_id = v.id) * 3.0 +
                
                -- Score por views (peso moderado)
                LEAST(COALESCE(v.views_count, 0) * 0.2, 10.0) +
                
                -- Score por comentários (engajamento ativo)
                (SELECT COUNT(*) FROM comments c WHERE c.video_id = v.id) * 4.0 +
                
                -- Diversidade: boost para vídeos com poucas views mas recentes
                CASE 
                    WHEN COALESCE(v.views_count, 0) < 5 AND TIMESTAMPDIFF(DAY, v.created_at, NOW()) <= 3 
                    THEN 6.0 
                    ELSE 0.0 
                END +
                
                -- Elemento aleatório forte (garante variedade)
                (RAND() * 15.0)
            ) as selection_weight
        FROM videos v 
        INNER JOIN users u ON v.user_id = u.id 
        WHERE v.user_id != ? -- Nunca mostrar vídeos do próprio usuário
        AND EXISTS(SELECT 1 FROM videos WHERE id = v.id) -- Garantir que o vídeo existe
        ORDER BY selection_weight DESC
        LIMIT 50 -- Pegar mais vídeos para embaralhar
    ";
    
    error_log("get_feed.php: Executando query com seleção inteligente");
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$user_id]);
    $all_videos = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    error_log("get_feed.php: Encontrados " . count($all_videos) . " vídeos para seleção");
    
    // Primeiro, filtrar vídeos com arquivos válidos
    $valid_videos = [];
    foreach ($all_videos as $video) {
        $video_file_path = '../uploads/videos/' . $video['video_path'];
        if (file_exists($video_file_path)) {
            $valid_videos[] = $video;
        } else {
            error_log("get_feed.php: Arquivo não existe: " . $video_file_path);
        }
    }
    
    error_log("get_feed.php: " . count($valid_videos) . " vídeos com arquivos válidos");
    
    // Se não tiver vídeos suficientes, buscar mais do banco
    if (count($valid_videos) < ($limit + $offset)) {
        error_log("get_feed.php: Poucos vídeos válidos, buscando mais...");
        
        // Buscar mais vídeos do banco (até 100)
        $sql_more = str_replace("LIMIT 50", "LIMIT 100", $sql);
        $stmt_more = $pdo->prepare($sql_more);
        $stmt_more->execute([$user_id]);
        $more_videos = $stmt_more->fetchAll(PDO::FETCH_ASSOC);
        
        // Filtrar novamente por arquivos válidos
        $valid_videos = [];
        foreach ($more_videos as $video) {
            $video_file_path = '../uploads/videos/' . $video['video_path'];
            if (file_exists($video_file_path)) {
                $valid_videos[] = $video;
            }
        }
        
        error_log("get_feed.php: Após busca ampliada: " . count($valid_videos) . " vídeos válidos");
    }
    
    // Aplicar embaralhamento inteligente apenas nos vídeos válidos
    $videos = applyIntelligentShuffle($valid_videos, $offset, $limit);
    
    error_log("get_feed.php: Selecionados " . count($videos) . " vídeos finais");
    
    // Processar cada vídeo para incluir informações formatadas
    $processed_videos = [];
    
    foreach ($videos as $video) {
        // Já sabemos que o arquivo existe
        
        // Calcular tempo decorrido
        $time_diff = time() - strtotime($video['created_at']);
        $time_ago = '';
        if ($time_diff < 60) {
            $time_ago = 'agora';
        } elseif ($time_diff < 3600) {
            $time_ago = floor($time_diff / 60) . 'min';
        } elseif ($time_diff < 86400) {
            $time_ago = floor($time_diff / 3600) . 'h';
        } else {
            $time_ago = floor($time_diff / 86400) . 'd';
        }
        
        $processed_videos[] = [
            'id' => (int)$video['id'],
            'title' => htmlspecialchars($video['title']),
            'description' => htmlspecialchars($video['description'] ?? ''),
            'video_path' => $video['video_path'],
            'thumbnail_path' => $video['thumbnail_path'],
            'views_count' => (int)$video['views_count'],
            'likes_count' => (int)($video['likes_count'] ?? 0),
            'comments_count' => (int)($video['comments_count'] ?? 0),
            'created_at' => $video['created_at'],
            'time_ago' => $time_ago,
            'user_liked' => false, // TODO: Implementar verificação real
            'user_following' => false, // TODO: Implementar verificação real
            'selection_weight' => round(floatval($video['selection_weight']), 2), // Para debug
            'user' => [
                'id' => (int)$video['video_user_id'],
                'username' => htmlspecialchars($video['username']),
                'full_name' => htmlspecialchars($video['username']),
                'profile_picture' => $video['profile_picture'] ?? 'default.svg',
                'is_verified' => (bool)$video['is_verified']
            ]
        ];
    }
    
    echo json_encode([
        'success' => true,
        'videos' => $processed_videos,
        'has_more' => count($videos) === $limit,
        'next_offset' => $offset + $limit
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'error' => 'Erro interno do servidor',
        'message' => $e->getMessage()
    ]);
}
?>