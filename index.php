<?php
require_once 'includes/config.php';

// Garantir que os dados do usuário estão carregados na sessão
ensureUserData();

// AJAX Feed System - Videos will be loaded dynamically via JavaScript

// Verificar se o usuário logado é admin
$is_admin = false;
if (isLoggedIn()) {
    $admin_stmt = $pdo->prepare("SELECT username FROM users WHERE id = ?");
    $admin_stmt->execute([$_SESSION['user_id']]);
    $current_user = $admin_stmt->fetch();
    $is_admin = ($current_user['username'] === 'admin');
}
?>

<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MyTube - Sua rede social de vídeos</title>
    <link rel="stylesheet" href="assets/css/main.css">
    <link rel="stylesheet" href="assets/css/tiktok.css">
    <link rel="stylesheet" href="assets/css/comments.css">
    <link rel="stylesheet" href="assets/css/feed.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <meta name="description" content="MyTube - Compartilhe seus vídeos e descubra conteúdos incríveis!">
</head>
<body>
    <?php if (!isLoggedIn()): ?>
        <!-- Se não estiver logado, mostrar página de boas-vindas -->
        <?php include 'includes/header.php'; ?>
        <main class="main-content">
            <section class="hero-section">
                <div class="hero-content">
                    <h1 class="hero-title">
                        Bem-vindo ao <span class="gradient-text">MyTube</span>
                    </h1>
                    <p class="hero-subtitle">
                        Descubra vídeos incríveis, conecte-se com criadores e compartilhe seus momentos!
                    </p>
                    <div class="hero-actions">
                        <a href="login.php?register=1" class="btn btn-primary btn-lg">
                            <i class="fas fa-user-plus"></i>
                            Criar Conta Grátis
                        </a>
                        <a href="login.php" class="btn btn-secondary btn-lg">
                            <i class="fas fa-sign-in-alt"></i>
                            Já tenho conta
                        </a>
                    </div>
                </div>
            </section>
        </main>
    <?php else: ?>
        <!-- Layout TikTok para usuários logados -->
        <!-- Header fixo -->
        <header class="tiktok-header">
            <div class="tiktok-logo">MyTube</div>
            <div class="header-actions">
                <button class="header-btn" onclick="window.location.href='upload.php'" title="Upload">
                    <i class="fas fa-plus"></i>
                </button>
                <button class="header-btn" onclick="toggleProfile()" title="Perfil">
                    <i class="fas fa-user"></i>
                </button>
            </div>
        </header>
        
        <!-- Container TikTok -->
        <div class="tiktok-container" id="videoContainer">
            <!-- Initial loading state -->
            <div class="video-item initial-loading" id="initialLoading">
                <div class="loading-spinner">
                    <div class="spinner"></div>
                    Carregando vídeos...
                </div>
                <h3>Preparando seu feed</h3>
                <p>Buscando os melhores vídeos para você</p>
            </div>
        </div>
        
        <!-- Loading indicator for pagination -->
        <div class="loading-indicator" id="loadingIndicator" style="display: none;">
            <div class="loading-spinner">
                <div class="spinner"></div>
                Carregando mais vídeos...
            </div>
        </div>
    <?php endif; ?>
    
    <!-- Menu de compartilhamento -->
    <div class="share-menu" id="shareMenu">
        <h3>Compartilhar</h3>
        <div class="share-options">
            <div class="share-option" onclick="shareToWhatsApp()">
                <i class="fab fa-whatsapp"></i>
                <span>WhatsApp</span>
            </div>
            <div class="share-option" onclick="shareToFacebook()">
                <i class="fab fa-facebook"></i>
                <span>Facebook</span>
            </div>
            <div class="share-option" onclick="shareToTwitter()">
                <i class="fab fa-twitter"></i>
                <span>Twitter</span>
            </div>
            <div class="share-option" onclick="copyLink()">
                <i class="fas fa-link"></i>
                <span>Copiar Link</span>
            </div>
        </div>
    </div>
    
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
    
    <!-- Sidebar de Comentários - Desktop -->
    <div class="comments-sidebar" id="commentsSidebar">
        <div class="comments-header">
            <h3>Comentários</h3>
            <button class="close-comments" id="closeComments">
                <i class="fas fa-times"></i>
            </button>
        </div>
        
        <div class="comments-content">
            <div class="comments-list" id="commentsList">
                <!-- Comentários serão carregados aqui via JavaScript -->
            </div>
            
            <?php if (isLoggedIn()): ?>
            <div class="comment-form">
                <div class="comment-input-container">
                    <img src="assets/images/avatars/<?php echo $_SESSION['profile_picture'] ?? 'default.svg'; ?>" 
                         alt="Sua foto" class="comment-avatar">
                    <div class="comment-input-wrapper">
                        <textarea id="commentInput" placeholder="Adicione um comentário..." maxlength="500"></textarea>
                        <button id="submitComment" class="submit-comment">
                            <i class="fas fa-paper-plane"></i>
                        </button>
                    </div>
                </div>
            </div>
            <?php else: ?>
            <div class="login-prompt">
                <p>Faça login para comentar</p>
                <a href="login.php" class="login-link">Entrar</a>
            </div>
            <?php endif; ?>
        </div>
    </div>
    
    <!-- Modal de Comentários - Mobile -->
    <div class="comments-modal" id="commentsModal">
        <div class="modal-backdrop"></div>
        <div class="modal-content">
            <div class="modal-header">
                <div class="modal-handle"></div>
                <h3>Comentários</h3>
                <button class="close-modal" id="closeModal">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div class="modal-body">
                <div class="comments-list" id="commentsListMobile">
                    <!-- Comentários móvel -->
                </div>
            </div>
            
            <?php if (isLoggedIn()): ?>
            <div class="modal-footer">
                <div class="comment-input-container">
                    <img src="assets/images/avatars/<?php echo $_SESSION['profile_picture'] ?? 'default.svg'; ?>" 
                         alt="Sua foto" class="comment-avatar">
                    <div class="comment-input-wrapper">
                        <textarea id="commentInputMobile" placeholder="Adicione um comentário..." maxlength="500"></textarea>
                        <button id="submitCommentMobile" class="submit-comment">
                            <i class="fas fa-paper-plane"></i>
                        </button>
                    </div>
                </div>
            </div>
            <?php else: ?>
            <div class="modal-footer">
                <div class="login-prompt">
                    <p>Faça login para comentar</p>
                    <a href="login.php" class="login-link">Entrar</a>
                </div>
            </div>
            <?php endif; ?>
        </div>
    </div>
    
   <!-- <script src="assets/js/feed.js"></script> -->
    <script src="assets/js/tiktok.js"></script>
    <script src="assets/js/comments.js"></script>
    <script src="assets/js/video-delete.js"></script>
    <script src="assets/js/feed-ajax.js"></script>
    <?php if (isLoggedIn()): ?>
    <script>
        // Pass PHP variables to JavaScript
        window.isAdmin = <?php echo $is_admin ? 'true' : 'false'; ?>;
        window.currentUserId = <?php echo $_SESSION['user_id']; ?>;
        
        // Initialize AJAX feed system
        document.addEventListener('DOMContentLoaded', function() {
            console.log('DOM Loaded, initializing FeedManager...');
            
            // Verificar se FeedManager existe
            if (typeof FeedManager === 'undefined') {
                console.error('FeedManager não encontrado!');
                return;
            }
            
            // Verificar se container existe
            const container = document.getElementById('videoContainer');
            if (!container) {
                console.error('Container videoContainer não encontrado!');
                return;
            }
            
            console.log('Inicializando FeedManager...');
            const feedManager = new FeedManager();
            feedManager.init();
            
            // Expor globalmente para debug
            window.feedManager = feedManager;
        });
    </script>
    <?php endif; ?>
</body>
</html>