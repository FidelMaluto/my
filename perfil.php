<?php
require_once 'includes/config.php';

// Verificar se está logado (necessário para algumas funcionalidades)
if (!isLoggedIn()) {
    redirect('login.php');
}

// Obter ID do usuário a ser visualizado
$profile_user_id = isset($_GET['id']) ? (int)$_GET['id'] : $_SESSION['user_id'];
$is_own_profile = ($profile_user_id === $_SESSION['user_id']);

// Buscar dados do usuário
try {
    $user_stmt = $pdo->prepare("
        SELECT 
            u.*,
            (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
            (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count,
            (SELECT COUNT(*) FROM videos WHERE user_id = u.id AND is_public = 1) as videos_count
        FROM users u 
        WHERE u.id = ?
    ");
    $user_stmt->execute([$profile_user_id]);
    $user_data = $user_stmt->fetch();

    if (!$user_data) {
        redirect('index.php');
        exit;
    }

    // Buscar vídeos do usuário
    $videos_stmt = $pdo->prepare("
        SELECT v.*, 
               (SELECT COUNT(*) FROM video_likes WHERE video_id = v.id) as likes_count,
               (SELECT COUNT(*) FROM comments WHERE video_id = v.id) as comments_count,
               v.views_count
        FROM videos v 
        WHERE v.user_id = ? AND v.is_public = 1 
        ORDER BY v.created_at DESC
    ");
    $videos_stmt->execute([$profile_user_id]);
    $user_videos = $videos_stmt->fetchAll();

    // Verificar se o usuário logado já segue este perfil
    $is_following = false;
    if (!$is_own_profile) {
        $follow_stmt = $pdo->prepare("SELECT id FROM follows WHERE follower_id = ? AND following_id = ?");
        $follow_stmt->execute([$_SESSION['user_id'], $profile_user_id]);
        $is_following = $follow_stmt->fetch() !== false;
    }

    // Verificar se o usuário logado é admin
    $is_admin = false;
    $admin_stmt = $pdo->prepare("SELECT username FROM users WHERE id = ?");
    $admin_stmt->execute([$_SESSION['user_id']]);
    $current_user = $admin_stmt->fetch();
    $is_admin = ($current_user['username'] === 'admin');

} catch (Exception $e) {
    $error = 'Erro ao carregar perfil.';
}
?>

<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo htmlspecialchars($user_data['username']); ?> - MyTube</title>
    <link rel="stylesheet" href="assets/css/main.css">
    <link rel="stylesheet" href="assets/css/perfil.css">
    <link rel="stylesheet" href="assets/css/interactive-buttons.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <!-- Meta tag para informar se o usuário está logado -->
    <meta name="user-logged-in" content="<?php echo isLoggedIn() ? 'true' : 'false'; ?>"><?php 
    // Adicionar data attribute no body também
    if (isLoggedIn()) {
        echo '<script>document.addEventListener("DOMContentLoaded", () => { document.body.dataset.userLoggedIn = "true"; });</script>';
    }
    ?>
    <!-- Sistema de Persistência de Estados -->
    <script src="assets/js/state-manager.js"></script>
</head>
<body>
    <!-- Header simples com botão voltar -->
    <header class="profile-header">
        <div class="header-content">
            <button onclick="history.back()" class="back-btn">
                <i class="fas fa-arrow-left"></i>
            </button>
            <h1>@<?php echo htmlspecialchars($user_data['username']); ?></h1>
            <?php if ($is_own_profile): ?>
                <a href="profile.php" class="edit-btn">
                    <i class="fas fa-cog"></i>
                </a>
            <?php endif; ?>
        </div>
    </header>

    <main class="profile-main">
        <!-- Seção do perfil -->
        <section class="profile-section">
            <div class="profile-info">
                <div class="profile-avatar">
                    <img src="assets/images/avatars/<?php echo $user_data['profile_picture'] ?? 'default.jpg'; ?>" 
                         alt="<?php echo htmlspecialchars($user_data['username']); ?>"
                         class="avatar-image">
                    <?php if ($user_data['is_verified']): ?>
                        <span class="verified-badge-large">
                            <i class="fas fa-check"></i>
                        </span>
                    <?php endif; ?>
                </div>

                <div class="profile-details">
                    <h2 class="profile-name"><?php echo htmlspecialchars($user_data['full_name']); ?></h2>
                    <p class="profile-username">@<?php echo htmlspecialchars($user_data['username']); ?></p>
                    
                    <?php if ($user_data['bio']): ?>
                        <p class="profile-bio"><?php echo nl2br(htmlspecialchars($user_data['bio'])); ?></p>
                    <?php endif; ?>

                    <!-- Estatísticas -->
                    <div class="profile-stats">
                        <div class="stat">
                            <span class="stat-number"><?php echo number_format($user_data['videos_count']); ?></span>
                            <span class="stat-label">Vídeos</span>
                        </div>
                        <div class="stat">
                            <span class="stat-number"><?php echo number_format($user_data['followers_count']); ?></span>
                            <span class="stat-label">Seguidores</span>
                        </div>
                        <div class="stat">
                            <span class="stat-number"><?php echo number_format($user_data['following_count']); ?></span>
                            <span class="stat-label">Seguindo</span>
                        </div>
                    </div>

                    <!-- Botões de ação -->
                    <div class="profile-actions">
                        <?php if ($is_own_profile): ?>
                            <a href="profile.php" class="btn btn-primary">
                                <i class="fas fa-edit"></i>
                                Editar Perfil
                            </a>
                        <?php else: ?>
                            <button class="btn follow-profile-btn <?php echo $is_following ? 'following' : ''; ?>" 
                                    data-user-follow="<?php echo $profile_user_id; ?>">
                                <i class="fas <?php echo $is_following ? 'fa-check' : 'fa-plus'; ?>"></i>
                                <span><?php echo $is_following ? 'Seguindo' : 'Seguir'; ?></span>
                            </button>
                        <?php endif; ?>
                        
                        <a href="index.php" class="btn btn-secondary">
                            <i class="fas fa-home"></i>
                            Feed
                        </a>
                    </div>
                </div>
            </div>
        </section>

        <!-- Grade de vídeos -->
        <section class="videos-section">
            <div class="videos-header">
                <h3><i class="fas fa-video"></i> Vídeos</h3>
            </div>

            <?php if (empty($user_videos)): ?>
                <div class="empty-videos">
                    <i class="fas fa-video" style="font-size: 3rem; opacity: 0.5; margin-bottom: 1rem;"></i>
                    <p><?php echo $is_own_profile ? 'Você ainda não postou nenhum vídeo.' : 'Este usuário ainda não postou vídeos.'; ?></p>
                    <?php if ($is_own_profile): ?>
                        <a href="upload.php" class="btn btn-primary" style="margin-top: 1rem;">
                            <i class="fas fa-plus"></i>
                            Postar Primeiro Vídeo
                        </a>
                    <?php endif; ?>
                </div>
            <?php else: ?>
                <div class="videos-grid">
                    <?php foreach ($user_videos as $video): ?>
                        <div class="video-card" onclick="openVideo(<?php echo $video['id']; ?>)">
                            <div class="video-thumbnail">
                                <!-- Se tiver thumbnail, usar ela, senão usar primeira frame do vídeo -->
                                <?php if ($video['thumbnail_path']): ?>
                                    <img src="uploads/thumbnails/<?php echo $video['thumbnail_path']; ?>" alt="Thumbnail">
                                <?php else: ?>
                                    <video muted>
                                        <source src="uploads/videos/<?php echo $video['video_path']; ?>" type="video/mp4">
                                    </video>
                                <?php endif; ?>
                                
                                <div class="video-overlay">
                                    <div class="video-stats">
                                        <span><i class="fas fa-eye"></i> <?php echo number_format($video['views_count']); ?></span>
                                        <span><i class="fas fa-heart"></i> <?php echo number_format($video['likes_count']); ?></span>
                                        <span><i class="fas fa-comment"></i> <?php echo number_format($video['comments_count']); ?></span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="video-info">
                                <h4 class="video-title"><?php echo htmlspecialchars($video['title']); ?></h4>
                                <p class="video-date"><?php echo date('d/m/Y', strtotime($video['created_at'])); ?></p>
                                
                                <?php if ($is_own_profile || $is_admin): ?>
                                    <button class="delete-video-btn" 
                                            data-video-id="<?php echo $video['id']; ?>"
                                            onclick="event.stopPropagation(); confirmDeleteVideo(<?php echo $video['id']; ?>)"
                                            title="Apagar vídeo">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                <?php endif; ?>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </section>
    </main>

    <!-- Modal de confirmação para deletar vídeo -->
    <div class="delete-modal" id="deleteModal">
        <div class="delete-modal-content">
            <div class="delete-modal-header">
                <h3>⚠️ Confirmar Exclusão</h3>
            </div>
            <div class="delete-modal-body">
                <p>Tem certeza que deseja apagar este vídeo?</p>
                <p><small>Esta ação não pode ser desfeita. O vídeo e todos os seus comentários e curtidas serão permanentemente removidos.</small></p>
            </div>
            <div class="delete-modal-footer">
                <button class="btn-cancel" onclick="closeDeleteModal()">Cancelar</button>
                <button class="btn-delete" id="confirmDeleteBtn">
                    <i class="fas fa-trash"></i> Apagar
                </button>
            </div>
        </div>
    </div>

    <script>
        // Função para abrir vídeo específico
        function openVideo(videoId) {
            // Redirecionar para o feed com o vídeo específico
            window.location.href = 'index.php#video-' + videoId;
        }

        // Função para seguir/deixar de seguir
        document.addEventListener('DOMContentLoaded', function() {
            const followBtn = document.querySelector('.follow-profile-btn');
            
            if (followBtn) {
                followBtn.addEventListener('click', async function() {
                    if (this.classList.contains('loading')) return;
                    
                    const userId = this.dataset.userId;
                    const wasFollowing = this.classList.contains('following');
                    
                    this.classList.add('loading');
                    
                    try {
                        const response = await fetch('api/toggle_follow.php', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            credentials: 'same-origin',
                            body: JSON.stringify({ user_id: userId })
                        });
                        
                        const data = await response.json();
                        
                        if (data.success) {
                            const icon = this.querySelector('i');
                            const span = this.querySelector('span');
                            
                            if (data.action === 'followed') {
                                this.classList.add('following');
                                if (icon) icon.className = 'fas fa-check';
                                if (span) span.textContent = 'Seguindo';
                                
                                // Atualizar contador de seguidores
                                const followersCount = document.querySelector('.profile-stats .stat:nth-child(2) .stat-number');
                                if (followersCount) {
                                    const currentCount = parseInt(followersCount.textContent.replace(/\./g, ''));
                                    followersCount.textContent = (currentCount + 1).toLocaleString('pt-BR');
                                }
                                
                                showMessage('✅ Você está seguindo este usuário!', 'success');
                            } else {
                                this.classList.remove('following');
                                if (icon) icon.className = 'fas fa-plus';
                                if (span) span.textContent = 'Seguir';
                                
                                // Atualizar contador de seguidores
                                const followersCount = document.querySelector('.profile-stats .stat:nth-child(2) .stat-number');
                                if (followersCount) {
                                    const currentCount = parseInt(followersCount.textContent.replace(/\./g, ''));
                                    followersCount.textContent = Math.max(0, currentCount - 1).toLocaleString('pt-BR');
                                }
                                
                                showMessage('👋 Você deixou de seguir este usuário', 'info');
                            }
                        } else {
                            showMessage(data.error || 'Erro ao seguir usuário', 'error');
                        }
                    } catch (error) {
                        console.error('Erro:', error);
                        showMessage('Erro de conexão', 'error');
                    } finally {
                        this.classList.remove('loading');
                    }
                });
            }
        });

        // Função para mostrar mensagens
        function showMessage(message, type = 'info') {
            const existingMessage = document.querySelector('.toast-message');
            if (existingMessage) {
                existingMessage.remove();
            }
            
            const messageEl = document.createElement('div');
            messageEl.className = 'toast-message toast-' + type;
            messageEl.textContent = message;
            const bgColor = type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : '#3b82f6';
            messageEl.style.cssText = 'position: fixed; top: 20px; right: 20px; background: ' + bgColor + '; color: white; padding: 15px 20px; border-radius: 8px; z-index: 10000; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2); font-weight: 600; max-width: 300px; word-wrap: break-word; animation: slideIn 0.3s ease-out;';
            
            document.body.appendChild(messageEl);
            
            setTimeout(() => {
                if (messageEl.parentNode) {
                    messageEl.style.animation = 'slideOut 0.3s ease-in';
                    setTimeout(() => messageEl.remove(), 300);
                }
            }, 3000);
        }
    </script>

    <!-- CSS para animações -->
    <style>
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        
        .loading {
            opacity: 0.6;
            pointer-events: none;
        }
        
        .loading i {
            animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
    </style>
    
    <script src="assets/js/video-delete.js"></script>
</body>
</html>