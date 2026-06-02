<?php
session_start();
require_once '../includes/config.php';

// Teste manual para views
$video_id = 4; // Substitua pelo ID do vídeo que você quer testar

try {
    // Verificar estado atual
    $stmt = $pdo->prepare("SELECT views_count FROM videos WHERE id = ?");
    $stmt->execute([$video_id]);
    $current_views = $stmt->fetchColumn();
    
    echo "<h2>Teste de Views - Vídeo ID: $video_id</h2>";
    echo "<p>Views atuais: $current_views</p>";
    
    // Listar últimas visualizações
    $stmt = $pdo->prepare("
        SELECT * FROM video_views 
        WHERE video_id = ? 
        ORDER BY viewed_at DESC 
        LIMIT 10
    ");
    $stmt->execute([$video_id]);
    $recent_views = $stmt->fetchAll();
    
    echo "<h3>Últimas 10 visualizações:</h3>";
    if (empty($recent_views)) {
        echo "<p>Nenhuma visualização registrada ainda.</p>";
    } else {
        echo "<table border='1'>";
        echo "<tr><th>ID</th><th>User ID</th><th>IP</th><th>Data/Hora</th></tr>";
        foreach ($recent_views as $view) {
            echo "<tr>";
            echo "<td>{$view['id']}</td>";
            echo "<td>" . ($view['user_id'] ?? 'Anônimo') . "</td>";
            echo "<td>{$view['ip_address']}</td>";
            echo "<td>{$view['viewed_at']}</td>";
            echo "</tr>";
        }
        echo "</table>";
    }
    
    // Botão para adicionar view manualmente
    if ($_POST['add_view'] ?? false) {
        $ip = $_SERVER['REMOTE_ADDR'];
        $user_id = $_SESSION['user_id'] ?? null;
        
        $stmt = $pdo->prepare("
            INSERT INTO video_views (video_id, user_id, ip_address, user_agent) 
            VALUES (?, ?, ?, ?)
        ");
        $stmt->execute([$video_id, $user_id, $ip, 'Test']);
        
        // Atualizar contador
        $stmt = $pdo->prepare("
            UPDATE videos 
            SET views_count = (SELECT COUNT(*) FROM video_views WHERE video_id = ?) 
            WHERE id = ?
        ");
        $stmt->execute([$video_id, $video_id]);
        
        echo "<p style='color: green;'>View adicionada! <a href=''>Recarregar</a></p>";
    }
    
} catch (Exception $e) {
    echo "<p style='color: red;'>Erro: " . $e->getMessage() . "</p>";
}
?>

<form method="POST">
    <button type="submit" name="add_view" value="1">Adicionar View Manualmente</button>
</form>

<p><a href="../index.php">Voltar para o site</a></p>