<?php
require_once 'includes/config.php';

// Verificar se o usuário está logado
if (!isLoggedIn()) {
    redirect('login.php');
}

$user_id = $_SESSION['user_id'];
$error = '';
$success = '';

// Processar ações do formulário
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_POST['logout'])) {
        // Logout
        session_destroy();
        redirect('login.php');
    }
    
    if (isset($_POST['update_profile'])) {
        // Atualizar perfil
        $full_name = trim($_POST['full_name']);
        $bio = trim($_POST['bio']);
        
        if (empty($full_name)) {
            $error = 'Nome completo é obrigatório.';
        } else {
            // Processar upload da foto de perfil
            $profile_picture = null;
            if (isset($_FILES['profile_picture']) && $_FILES['profile_picture']['error'] === UPLOAD_ERR_OK) {
                $upload_dir = 'assets/images/avatars/';
                if (!is_dir($upload_dir)) {
                    mkdir($upload_dir, 0755, true);
                }
                
                $file_extension = strtolower(pathinfo($_FILES['profile_picture']['name'], PATHINFO_EXTENSION));
                $allowed_types = ['jpg', 'jpeg', 'png', 'gif'];
                
                if (in_array($file_extension, $allowed_types)) {
                    $new_filename = 'user_' . $user_id . '_' . time() . '.' . $file_extension;
                    $upload_path = $upload_dir . $new_filename;
                    
                    if (move_uploaded_file($_FILES['profile_picture']['tmp_name'], $upload_path)) {
                        $profile_picture = $new_filename;
                    } else {
                        $error = 'Erro ao fazer upload da foto.';
                    }
                } else {
                    $error = 'Tipo de arquivo não permitido. Use JPG, PNG ou GIF.';
                }
            }
            
            if (empty($error)) {
                $sql = "UPDATE users SET full_name = ?, bio = ?";
                $params = [$full_name, $bio];
                
                if ($profile_picture) {
                    $sql .= ", profile_picture = ?";
                    $params[] = $profile_picture;
                }
                
                $sql .= " WHERE id = ?";
                $params[] = $user_id;
                
                $stmt = $pdo->prepare($sql);
                if ($stmt->execute($params)) {
                    $_SESSION['full_name'] = $full_name;
                    $success = 'Perfil atualizado com sucesso!';
                } else {
                    $error = 'Erro ao atualizar perfil.';
                }
            }
        }
    }
}

// Buscar informações do usuário
$stmt = $pdo->prepare("
    SELECT 
        u.*,
        (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) as followers_count,
        (SELECT COUNT(*) FROM follows f WHERE f.follower_id = u.id) as following_count,
        (SELECT COUNT(*) FROM videos v WHERE v.user_id = u.id AND v.is_public = 1) as videos_count
    FROM users u 
    WHERE u.id = ?
");
$stmt->execute([$user_id]);
$user = $stmt->fetch();

if (!$user) {
    redirect('login.php');
}

// Buscar vídeos do usuário
$videos_stmt = $pdo->prepare("
    SELECT 
        v.*,
        (SELECT COUNT(*) FROM video_likes vl WHERE vl.video_id = v.id) as likes_count,
        (SELECT COUNT(*) FROM comments c WHERE c.video_id = v.id) as comments_count
    FROM videos v 
    WHERE v.user_id = ? AND v.is_public = 1 
    ORDER BY v.created_at DESC
");
$videos_stmt->execute([$user_id]);
$user_videos = $videos_stmt->fetchAll();
?>

<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo htmlspecialchars($user['full_name']); ?> - MyTube</title>
    <link rel="stylesheet" href="assets/css/main.css">
    <link rel="stylesheet" href="assets/css/profile.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
</head>
<body>
    <!-- Header -->
    <header class="profile-header">
        <div class="header-content">
            <button class="back-btn" onclick="window.location.href='index.php'">
                <i class="fas fa-arrow-left"></i>
            </button>
            <h1>Perfil</h1>
            <div class="header-actions">
                <button class="header-btn" onclick="toggleEditModal()">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="header-btn" onclick="confirmLogout()">
                    <i class="fas fa-sign-out-alt"></i>
                </button>
            </div>
        </div>
    </header>

    <main class="profile-main">
        <?php if ($error): ?>
            <div class="alert alert-error"><?php echo $error; ?></div>
        <?php endif; ?>
        
        <?php if ($success): ?>
            <div class="alert alert-success"><?php echo $success; ?></div>
        <?php endif; ?>

        <!-- Informações do perfil -->
        <section class="profile-info">
            <div class="profile-avatar">
                <img src="assets/images/avatars/<?php echo $user['profile_picture'] ?? 'default.svg'; ?>" 
                     alt="<?php echo htmlspecialchars($user['full_name']); ?>" 
                     class="avatar-image">
                <?php if ($user['is_verified']): ?>
                    <div class="verified-badge">
                        <i class="fas fa-check-circle"></i>
                    </div>
                <?php endif; ?>
            </div>
            
            <div class="profile-details">
                <h2 class="profile-name"><?php echo htmlspecialchars($user['full_name']); ?></h2>
                <p class="profile-username">@<?php echo htmlspecialchars($user['username']); ?></p>
                
                <?php if ($user['bio']): ?>
                    <p class="profile-bio"><?php echo nl2br(htmlspecialchars($user['bio'])); ?></p>
                <?php endif; ?>
                
                <div class="profile-stats">
                    <div class="stat-item">
                        <span class="stat-number"><?php echo number_format($user['videos_count']); ?></span>
                        <span class="stat-label">Vídeos</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number"><?php echo number_format($user['followers_count']); ?></span>
                        <span class="stat-label">Seguidores</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number"><?php echo number_format($user['following_count']); ?></span>
                        <span class="stat-label">Seguindo</span>
                    </div>
                </div>
                
                <div class="profile-actions">
                    <button class="btn btn-primary" onclick="toggleEditModal()">
                        <i class="fas fa-edit"></i>
                        Editar Perfil
                    </button>
                    <button class="btn btn-secondary" onclick="window.location.href='upload.php'">
                        <i class="fas fa-plus"></i>
                        Novo Vídeo
                    </button>
                </div>
            </div>
        </section>

        <!-- Vídeos do usuário -->
        <section class="user-videos">
            <div class="section-header">
                <h3>Meus Vídeos</h3>
                <span class="video-count"><?php echo count($user_videos); ?> vídeo<?php echo count($user_videos) != 1 ? 's' : ''; ?></span>
            </div>
            
            <?php if (empty($user_videos)): ?>
                <div class="empty-videos">
                    <i class="fas fa-video"></i>
                    <h4>Nenhum vídeo ainda</h4>
                    <p>Compartilhe seu primeiro vídeo com o mundo!</p>
                    <a href="upload.php" class="btn btn-primary">
                        <i class="fas fa-plus"></i>
                        Criar Primeiro Vídeo
                    </a>
                </div>
            <?php else: ?>
                <div class="videos-grid">
                    <?php foreach ($user_videos as $video): ?>
                        <div class="video-thumbnail" onclick="openVideoModal(<?php echo $video['id']; ?>)">
                            <div class="thumbnail-container">
                                <?php if ($video['thumbnail_path']): ?>
                                    <img src="uploads/thumbnails/<?php echo $video['thumbnail_path']; ?>" 
                                         alt="<?php echo htmlspecialchars($video['title']); ?>">
                                <?php else: ?>
                                    <div class="default-thumbnail">
                                        <i class="fas fa-play"></i>
                                    </div>
                                <?php endif; ?>
                                
                                <div class="video-overlay">
                                    <div class="video-stats">
                                        <span class="stat">
                                            <i class="fas fa-heart"></i>
                                            <?php echo number_format($video['likes_count']); ?>
                                        </span>
                                        <span class="stat">
                                            <i class="fas fa-eye"></i>
                                            <?php echo number_format($video['views_count']); ?>
                                        </span>
                                        <span class="stat">
                                            <i class="fas fa-comment"></i>
                                            <?php echo number_format($video['comments_count']); ?>
                                        </span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="video-info">
                                <h4 class="video-title"><?php echo htmlspecialchars($video['title']); ?></h4>
                                <p class="video-date"><?php echo timeAgo($video['created_at']); ?></p>
                                
                                <button class="delete-video-btn" 
                                        data-video-id="<?php echo $video['id']; ?>"
                                        onclick="event.stopPropagation(); confirmDeleteVideo(<?php echo $video['id']; ?>)"
                                        title="Apagar vídeo">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </section>
    </main>

    <!-- Modal de edição de perfil -->
    <div class="modal-overlay" id="editModal">
        <div class="modal edit-profile-modal">
            <div class="modal-header">
                <h3>Editar Perfil</h3>
                <button class="close-btn" onclick="toggleEditModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <form method="POST" enctype="multipart/form-data" class="modal-body">
                <div class="form-group">
                    <label>Foto de Perfil</label>
                    <div class="avatar-upload">
                        <img src="assets/images/avatars/<?php echo $user['profile_picture'] ?? 'default.svg'; ?>" 
                             alt="Avatar" class="current-avatar" id="avatarPreview">
                        <input type="file" name="profile_picture" id="profilePicture" accept="image/*" onchange="previewAvatar(this)">
                        <label for="profilePicture" class="upload-btn">
                            <i class="fas fa-camera"></i>
                            Alterar Foto
                        </label>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="full_name">Nome Completo</label>
                    <input type="text" 
                           id="full_name" 
                           name="full_name" 
                           value="<?php echo htmlspecialchars($user['full_name']); ?>" 
                           class="form-input" 
                           required>
                </div>
                
                <div class="form-group">
                    <label for="bio">Biografia</label>
                    <textarea id="bio" 
                              name="bio" 
                              class="form-textarea" 
                              rows="4" 
                              placeholder="Conte um pouco sobre você..."><?php echo htmlspecialchars($user['bio'] ?? ''); ?></textarea>
                </div>
                
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="toggleEditModal()">
                        Cancelar
                    </button>
                    <button type="submit" name="update_profile" class="btn btn-primary">
                        <i class="fas fa-save"></i>
                        Salvar Alterações
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Modal de confirmação de logout -->
    <div class="modal-overlay" id="logoutModal">
        <div class="modal logout-modal">
            <div class="modal-header">
                <h3>Confirmar Logout</h3>
            </div>
            <div class="modal-body">
                <p>Tem certeza de que deseja sair da sua conta?</p>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="toggleLogoutModal()">
                        Cancelar
                    </button>
                    <form method="POST" style="display: inline;">
                        <button type="submit" name="logout" class="btn btn-danger">
                            <i class="fas fa-sign-out-alt"></i>
                            Sair
                        </button>
                    </form>
                </div>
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

    <script src="assets/js/profile.js"></script>
    <script src="assets/js/video-delete.js"></script>
</body>
</html>