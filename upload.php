<?php
require_once 'includes/config.php';

// Verificar se está logado
if (!isLoggedIn()) {
    redirect('login.php');
}

$error = '';
$success = '';

if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $title = sanitize($_POST['title']);
    $description = sanitize($_POST['description']);
    $hashtags = sanitize($_POST['hashtags']);
    $is_public = isset($_POST['is_public']) ? 1 : 0;
    
    // Validações básicas
    if (empty($title)) {
        $error = 'Título é obrigatório.';
    } elseif (!isset($_FILES['video']) || $_FILES['video']['error'] !== UPLOAD_ERR_OK) {
        $error = 'Por favor, selecione um vídeo válido.';
    } else {
        $video = $_FILES['video'];
        $videoName = $video['name'];
        $videoSize = $video['size'];
        $videoTmp = $video['tmp_name'];
        $videoType = strtolower(pathinfo($videoName, PATHINFO_EXTENSION));
        
        // Validar tipo de arquivo
        $allowedTypes = ['mp4', 'avi', 'mov', 'wmv', 'webm'];
        if (!in_array($videoType, $allowedTypes)) {
            $error = 'Tipo de arquivo não permitido. Use: MP4, AVI, MOV, WMV, WebM';
        } elseif ($videoSize > 100 * 1024 * 1024) { // 100MB
            $error = 'Arquivo muito grande. Tamanho máximo: 100MB';
        } else {
            // Gerar nome único para o arquivo
            $uniqueName = uniqid() . '_' . time() . '.' . $videoType;
            $videoPath = 'uploads/videos/' . $uniqueName;
            
            // Criar diretório se não existir
            if (!is_dir('uploads/videos/')) {
                mkdir('uploads/videos/', 0755, true);
            }
            
            if (move_uploaded_file($videoTmp, $videoPath)) {
                // Salvar no banco de dados
                try {
                    $stmt = $pdo->prepare("
                        INSERT INTO videos (user_id, title, description, video_path, hashtags, is_public, created_at) 
                        VALUES (?, ?, ?, ?, ?, ?, NOW())
                    ");
                    
                    if ($stmt->execute([$_SESSION['user_id'], $title, $description, $uniqueName, $hashtags, $is_public])) {
                        $success = 'Vídeo enviado com sucesso!';
                        
                        // Redirecionar após sucesso
                        header('refresh:2;url=index.php');
                    } else {
                        $error = 'Erro ao salvar vídeo no banco de dados.';
                        unlink($videoPath); // Remover arquivo se erro no BD
                    }
                } catch (Exception $e) {
                    $error = 'Erro interno: ' . $e->getMessage();
                    if (file_exists($videoPath)) {
                        unlink($videoPath);
                    }
                }
            } else {
                $error = 'Erro ao fazer upload do arquivo.';
            }
        }
    }
}
?>

<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Upload de Vídeo - MyTube</title>
    <link rel="stylesheet" href="assets/css/main.css">
    <link rel="stylesheet" href="assets/css/upload.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        /* Ajuste para remover o espaço do header */
        .main-content {
            padding-top: 20px !important;
            margin-top: 0 !important;
        }
        
        /* Botão de voltar customizado */
        .back-button {
            position: absolute;
            top: 20px;
            left: 20px;
            background: rgba(255, 255, 255, 0.1);
            -webkit-backdrop-filter: blur(10px);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.2);
            color: white;
            padding: 12px 20px;
            border-radius: 50px;
            text-decoration: none;
            font-weight: 600;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .back-button:hover {
            background: rgba(255, 255, 255, 0.2);
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
        }
        
        /* Responsividade para mobile */
        @media (max-width: 768px) {
            .back-button {
                position: fixed;
                top: 15px;
                left: 15px;
                z-index: 9999;
                padding: 10px 16px;
                font-size: 0.9rem;
                border-radius: 25px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                background: rgba(59, 130, 246, 0.9);
                backdrop-filter: blur(20px);
                border: 1px solid rgba(255, 255, 255, 0.3);
            }
            
            .back-button:hover {
                transform: none;
                background: rgba(59, 130, 246, 1);
            }
            
            .main-content {
                padding-top: 70px !important;
            }
        }
        
        @media (max-width: 480px) {
            .back-button {
                top: 10px;
                left: 10px;
                padding: 8px 14px;
                font-size: 0.85rem;
            }
        }
    </style>
</head>
<body>
    <!-- Botão de voltar sem menu -->
    <a href="index.php" class="back-button">
        <i class="fas fa-arrow-left"></i>
        Voltar ao Feed
    </a>
    
    <div class="main-content">
        <div class="upload-container">
            <div class="upload-card">
                <div class="upload-header">
                    <i class="fas fa-video upload-icon"></i>
                    <h2>Compartilhar Vídeo</h2>
                    <p>Faça upload do seu vídeo e compartilhe com o mundo!</p>
                </div>
                
                <?php if ($error): ?>
                    <div class="alert alert-error">
                        <i class="fas fa-exclamation-circle"></i>
                        <?php echo $error; ?>
                    </div>
                <?php endif; ?>
                
                <?php if ($success): ?>
                    <div class="alert alert-success">
                        <i class="fas fa-check-circle"></i>
                        <?php echo $success; ?>
                    </div>
                <?php endif; ?>
                
                <form method="POST" enctype="multipart/form-data" class="upload-form" id="uploadForm">
                    <!-- Área de drop de arquivo -->
                    <div class="file-drop-area" id="fileDropArea">
                        <input type="file" name="video" id="videoInput" accept="video/*" required>
                        <div class="file-drop-content">
                            <i class="fas fa-cloud-upload-alt"></i>
                            <h3>Arraste seu vídeo aqui</h3>
                            <p>ou clique para selecionar</p>
                        </div>
                        <div class="file-info" id="fileInfo" style="display: none;">
                            <i class="fas fa-file-video"></i>
                            <span class="file-name"></span>
                            <span class="file-size"></span>
                        </div>
                    </div>
                    
                    <!-- Preview do vídeo -->
                    <div class="video-preview" id="videoPreview" style="display: none;">
                        <video controls></video>
                        <button type="button" class="remove-video" onclick="removeVideo()">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    
                    <!-- Campos do formulário -->
                    <div class="form-fields">
                        <div class="form-group">
                            <label for="title" class="form-label">
                                <i class="fas fa-heading"></i>
                                Título do Vídeo
                            </label>
                            <input type="text" name="title" id="title" class="form-input" 
                                   placeholder="Dê um título chamativo ao seu vídeo..." 
                                   maxlength="255" required>
                            <div class="char-count">
                                <span id="titleCount">0</span>/255
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label for="description" class="form-label">
                                <i class="fas fa-align-left"></i>
                                Descrição
                            </label>
                            <textarea name="description" id="description" class="form-textarea" 
                                      placeholder="Descreva seu vídeo (opcional)..." 
                                      maxlength="1000"></textarea>
                            <div class="char-count">
                                <span id="descCount">0</span>/1000
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label for="hashtags" class="form-label">
                                <i class="fas fa-hashtag"></i>
                                Hashtags
                            </label>
                            <input type="text" name="hashtags" id="hashtags" class="form-input" 
                                   placeholder="#diversão #viral #mytube">
                            <small class="form-hint">
                                Separe as hashtags com espaços. Ex: #diversão #viral #mytube
                            </small>
                        </div>
                        
                        <div class="form-group">
                            <div class="checkbox-group">
                                <input type="checkbox" name="is_public" id="isPublic" checked>
                                <label for="isPublic" class="checkbox-label">
                                    <i class="fas fa-globe"></i>
                                    Tornar vídeo público
                                </label>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Progresso do upload -->
                    <div class="upload-progress" id="uploadProgress" style="display: none;">
                        <div class="progress-bar">
                            <div class="progress-fill" id="progressFill"></div>
                        </div>
                        <div class="progress-text">
                            <span id="progressText">Enviando...</span>
                            <span id="progressPercent">0%</span>
                        </div>
                    </div>
                    
                    <!-- Botões -->
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="window.location.href='index.php'">
                            <i class="fas fa-arrow-left"></i>
                            Cancelar
                        </button>
                        <button type="submit" class="btn btn-primary" id="submitBtn">
                            <i class="fas fa-upload"></i>
                            Publicar Vídeo
                        </button>
                    </div>
                </form>
            </div>
            
            <!-- Dicas -->
            <div class="upload-tips">
                <h3><i class="fas fa-lightbulb"></i> Dicas para um bom vídeo:</h3>
                <ul>
                    <li>Use títulos chamativos e descritivos</li>
                    <li>Adicione hashtags relevantes</li>
                    <li>Mantenha vídeos entre 15-60 segundos</li>
                    <li>Grave em boa qualidade e iluminação</li>
                    <li>Seja autêntico e criativo!</li>
                </ul>
            </div>
        </div>
    </div>
    
    <script src="assets/js/upload.js"></script>
</body>
</html>