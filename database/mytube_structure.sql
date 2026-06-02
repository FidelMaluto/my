-- Criação do banco de dados MyTube
CREATE DATABASE IF NOT EXISTS mytube_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mytube_db;

-- Tabela de usuários
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    bio TEXT,
    profile_picture VARCHAR(255) DEFAULT 'default.jpg',
    followers_count INT DEFAULT 0,
    following_count INT DEFAULT 0,
    videos_count INT DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabela de vídeos
CREATE TABLE videos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    video_path VARCHAR(255) NOT NULL,
    thumbnail_path VARCHAR(255),
    duration INT, -- em segundos
    views_count INT DEFAULT 0,
    likes_count INT DEFAULT 0,
    comments_count INT DEFAULT 0,
    shares_count INT DEFAULT 0,
    is_public BOOLEAN DEFAULT TRUE,
    hashtags TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_created_at (created_at),
    INDEX idx_is_public (is_public)
);

-- Tabela de likes nos vídeos
CREATE TABLE video_likes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    video_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_video (user_id, video_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_video_id (video_id)
);

-- Tabela de comentários
CREATE TABLE comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    video_id INT NOT NULL,
    comment_text TEXT NOT NULL,
    likes_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_video_id (video_id),
    INDEX idx_created_at (created_at)
);

-- Tabela de likes nos comentários
CREATE TABLE comment_likes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    comment_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_comment (user_id, comment_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_comment_id (comment_id)
);

-- Tabela de seguidores
CREATE TABLE follows (
    id INT AUTO_INCREMENT PRIMARY KEY,
    follower_id INT NOT NULL,
    following_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_follow (follower_id, following_id),
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_follower_id (follower_id),
    INDEX idx_following_id (following_id)
);

-- Tabela de conversas/chats
CREATE TABLE chats (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100), -- Para chats em grupo
    is_group BOOLEAN DEFAULT FALSE,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_is_group (is_group),
    INDEX idx_created_by (created_by)
);

-- Tabela de participantes do chat
CREATE TABLE chat_participants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    chat_id INT NOT NULL,
    user_id INT NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_chat_user (chat_id, user_id),
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_chat_id (chat_id),
    INDEX idx_user_id (user_id)
);

-- Tabela de mensagens
CREATE TABLE messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    chat_id INT NOT NULL,
    sender_id INT NOT NULL,
    message_text TEXT NOT NULL,
    message_type ENUM('text', 'image', 'video', 'file') DEFAULT 'text',
    file_path VARCHAR(255),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_chat_id (chat_id),
    INDEX idx_sender_id (sender_id),
    INDEX idx_created_at (created_at)
);

-- Tabela de visualizações de vídeos (para analytics)
CREATE TABLE video_views (
    id INT AUTO_INCREMENT PRIMARY KEY,
    video_id INT NOT NULL,
    user_id INT, -- NULL para usuários não logados
    ip_address VARCHAR(45),
    user_agent TEXT,
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_video_id (video_id),
    INDEX idx_user_id (user_id),
    INDEX idx_viewed_at (viewed_at)
);

-- Tabela de compartilhamentos
CREATE TABLE shares (
    id INT AUTO_INCREMENT PRIMARY KEY,
    video_id INT NOT NULL,
    user_id INT NOT NULL,
    platform VARCHAR(50), -- 'internal', 'facebook', 'twitter', 'whatsapp', etc.
    shared_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_video_id (video_id),
    INDEX idx_user_id (user_id)
);

-- Criar chat público global
INSERT INTO chats (name, is_group, created_by) VALUES ('Chat Global', TRUE, NULL);

-- Tabela de comentários
CREATE TABLE comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    video_id INT NOT NULL,
    user_id INT NOT NULL,
    comment_text TEXT NOT NULL,
    parent_comment_id INT NULL, -- Para respostas a comentários
    likes_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_comment_id) REFERENCES comments(id) ON DELETE CASCADE,
    INDEX idx_video_id (video_id),
    INDEX idx_user_id (user_id),
    INDEX idx_parent_comment (parent_comment_id),
    INDEX idx_created_at (created_at)
);

-- Tabela de likes nos comentários
CREATE TABLE comment_likes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    comment_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_comment_like (user_id, comment_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_comment_id (comment_id)
);

-- Triggers para atualizar contadores
DELIMITER //

-- Trigger para atualizar contador de curtidas em vídeos
CREATE TRIGGER update_video_likes_count 
AFTER INSERT ON video_likes
FOR EACH ROW
BEGIN
    UPDATE videos 
    SET likes_count = (SELECT COUNT(*) FROM video_likes WHERE video_id = NEW.video_id)
    WHERE id = NEW.video_id;
END//

CREATE TRIGGER update_video_likes_count_delete
AFTER DELETE ON video_likes
FOR EACH ROW
BEGIN
    UPDATE videos 
    SET likes_count = (SELECT COUNT(*) FROM video_likes WHERE video_id = OLD.video_id)
    WHERE id = OLD.video_id;
END//

-- Trigger para atualizar contador de comentários
CREATE TRIGGER update_comments_count
AFTER INSERT ON comments
FOR EACH ROW
BEGIN
    UPDATE videos 
    SET comments_count = (SELECT COUNT(*) FROM comments WHERE video_id = NEW.video_id)
    WHERE id = NEW.video_id;
END//

CREATE TRIGGER update_comments_count_delete
AFTER DELETE ON comments
FOR EACH ROW
BEGIN
    UPDATE videos 
    SET comments_count = (SELECT COUNT(*) FROM comments WHERE video_id = OLD.video_id)
    WHERE id = OLD.video_id;
END//

-- Trigger para atualizar contador de seguidores
CREATE TRIGGER update_followers_count
AFTER INSERT ON follows
FOR EACH ROW
BEGIN
    UPDATE users 
    SET followers_count = (SELECT COUNT(*) FROM follows WHERE following_id = NEW.following_id)
    WHERE id = NEW.following_id;
    
    UPDATE users 
    SET following_count = (SELECT COUNT(*) FROM follows WHERE follower_id = NEW.follower_id)
    WHERE id = NEW.follower_id;
END//

CREATE TRIGGER update_followers_count_delete
AFTER DELETE ON follows
FOR EACH ROW
BEGIN
    UPDATE users 
    SET followers_count = (SELECT COUNT(*) FROM follows WHERE following_id = OLD.following_id)
    WHERE id = OLD.following_id;
    
    UPDATE users 
    SET following_count = (SELECT COUNT(*) FROM follows WHERE follower_id = OLD.follower_id)
    WHERE id = OLD.follower_id;
END//

-- Trigger para atualizar contador de vídeos do usuário
CREATE TRIGGER update_user_videos_count
AFTER INSERT ON videos
FOR EACH ROW
BEGIN
    UPDATE users 
    SET videos_count = (SELECT COUNT(*) FROM videos WHERE user_id = NEW.user_id AND is_public = TRUE)
    WHERE id = NEW.user_id;
END//

CREATE TRIGGER update_user_videos_count_delete
AFTER DELETE ON videos
FOR EACH ROW
BEGIN
    UPDATE users 
    SET videos_count = (SELECT COUNT(*) FROM videos WHERE user_id = OLD.user_id AND is_public = TRUE)
    WHERE id = OLD.user_id;
END//

-- Trigger para atualizar contador de comentários
CREATE TRIGGER update_video_comments_count_insert
AFTER INSERT ON comments
FOR EACH ROW
BEGIN
    UPDATE videos 
    SET comments_count = (SELECT COUNT(*) FROM comments WHERE video_id = NEW.video_id)
    WHERE id = NEW.video_id;
END//

CREATE TRIGGER update_video_comments_count_delete
AFTER DELETE ON comments
FOR EACH ROW
BEGIN
    UPDATE videos 
    SET comments_count = (SELECT COUNT(*) FROM comments WHERE video_id = OLD.video_id)
    WHERE id = OLD.video_id;
END//

-- Trigger para atualizar contador de likes em comentários
CREATE TRIGGER update_comment_likes_count_insert
AFTER INSERT ON comment_likes
FOR EACH ROW
BEGIN
    UPDATE comments 
    SET likes_count = (SELECT COUNT(*) FROM comment_likes WHERE comment_id = NEW.comment_id)
    WHERE id = NEW.comment_id;
END//

CREATE TRIGGER update_comment_likes_count_delete
AFTER DELETE ON comment_likes
FOR EACH ROW
BEGIN
    UPDATE comments 
    SET likes_count = (SELECT COUNT(*) FROM comment_likes WHERE comment_id = OLD.comment_id)
    WHERE id = OLD.comment_id;
END//

DELIMITER ;

-- Inserir usuário administrador padrão (senha: admin123)
INSERT INTO users (username, email, password, full_name, bio, is_verified) 
VALUES ('admin', 'admin@mytube.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrador', 'Conta oficial do MyTube', TRUE);