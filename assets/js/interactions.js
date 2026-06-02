// JavaScript para interações (likes, comentários, seguir)
// NOTA: Funções de like e follow agora gerenciadas pelo state-manager.js
document.addEventListener('DOMContentLoaded', function() {
    // Configurar likes - DESATIVADO (usando state-manager.js)
    // setupLikeButtons();
    
    // Configurar comentários
    setupCommentButtons();
    
    // Configurar botões de seguir - DESATIVADO (usando state-manager.js)
    // setupFollowButtons();
});

function setupLikeButtons() {
    document.querySelectorAll('.like-btn').forEach(btn => {
        btn.addEventListener('click', async function(e) {
            e.stopPropagation();
            
            if (this.classList.contains('loading')) return;
            
            const videoId = this.dataset.videoId;
            const countSpan = this.querySelector('.action-count');
            const isLiked = this.classList.contains('liked');
            
            // Estado de loading
            this.classList.add('loading');
            
            try {
                const response = await fetch('api/toggle_like.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ video_id: videoId })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    // Atualizar UI
                    this.classList.toggle('liked');
                    if (countSpan) {
                        countSpan.textContent = data.likes_count;
                    }
                    
                    // Animação de feedback
                    if (data.action === 'liked') {
                        this.style.animation = 'heartBeat 0.6s ease-in-out';
                        setTimeout(() => {
                            this.style.animation = '';
                        }, 600);
                    }
                } else {
                    console.error('Like error:', data.error);
                    showMessage(data.error || 'Erro ao curtir vídeo', 'error');
                }
                
            } catch (error) {
                console.error('Network error:', error);
                showMessage('Erro de conexão', 'error');
            } finally {
                this.classList.remove('loading');
            }
        });
    });
}

function setupCommentButtons() {
    document.querySelectorAll('.comment-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            
            const videoId = this.dataset.videoId;
            openCommentsModal(videoId);
        });
    });
}

function setupFollowButtons() {
    document.querySelectorAll('.follow-btn').forEach(btn => {
        btn.addEventListener('click', async function(e) {
            e.stopPropagation();
            
            if (this.classList.contains('loading')) return;
            
            const userId = this.dataset.userId;
            const isFollowing = this.classList.contains('following');
            
            this.classList.add('loading');
            
            try {
                const response = await fetch('api/toggle_follow.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ user_id: userId })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    this.classList.toggle('following');
                    this.textContent = data.action === 'followed' ? 'Seguindo' : 'Seguir';
                    
                    // Animação
                    this.style.animation = 'bounce 0.5s ease-out';
                    setTimeout(() => {
                        this.style.animation = '';
                    }, 500);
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
    });
}

async function openCommentsModal(videoId) {
    const modal = document.getElementById('commentsModal');
    const commentsList = document.getElementById('commentsList');
    
    // Mostrar modal
    modal.classList.add('active');
    
    // Carregar comentários
    commentsList.innerHTML = '<div class="loading-comments"><div class="spinner"></div><p>Carregando comentários...</p></div>';
    
    try {
        const response = await fetch(`api/get_comments.php?video_id=${videoId}`);
        const data = await response.json();
        
        if (data.success) {
            renderComments(data.comments, videoId);
        } else {
            commentsList.innerHTML = `<div class="error-message">Erro ao carregar comentários</div>`;
        }
        
    } catch (error) {
        console.error('Erro:', error);
        commentsList.innerHTML = `<div class="error-message">Erro de conexão</div>`;
    }
}

function renderComments(comments, videoId) {
    const commentsList = document.getElementById('commentsList');
    
    if (comments.length === 0) {
        commentsList.innerHTML = `
            <div class="empty-comments">
                <i class="fas fa-comment"></i>
                <p>Seja o primeiro a comentar!</p>
            </div>
        `;
        return;
    }
    
    const commentsHTML = comments.map(comment => `
        <div class="comment-item" data-comment-id="${comment.id}">
            <img src="assets/images/avatars/${comment.user.profile_picture}" 
                 alt="${comment.user.username}" 
                 class="comment-avatar">
            <div class="comment-content">
                <div class="comment-header">
                    <span class="comment-username">
                        ${comment.user.username}
                        ${comment.user.is_verified ? '<i class="fas fa-check-circle verified"></i>' : ''}
                    </span>
                    <span class="comment-time">${comment.time_ago}</span>
                </div>
                <p class="comment-text">${escapeHtml(comment.comment_text)}</p>
                <div class="comment-actions">
                    <button class="comment-like-btn" data-comment-id="${comment.id}">
                        <i class="fas fa-heart"></i>
                        ${comment.likes_count > 0 ? `<span class="count">${comment.likes_count}</span>` : ''}
                    </button>
                </div>
            </div>
        </div>
    `).join('');
    
    commentsList.innerHTML = commentsHTML;
    
    // Configurar event listener do input de comentário
    const commentInput = document.getElementById('commentInput');
    commentInput.dataset.videoId = videoId;
    
    // Limpar input
    commentInput.value = '';
}

async function submitComment() {
    const commentInput = document.getElementById('commentInput');
    const videoId = commentInput.dataset.videoId;
    const commentText = commentInput.value.trim();
    
    if (!commentText) {
        showMessage('Digite um comentário', 'warning');
        return;
    }
    
    if (commentText.length > 500) {
        showMessage('Comentário muito longo (máximo 500 caracteres)', 'warning');
        return;
    }
    
    const submitBtn = commentInput.nextElementSibling;
    const originalContent = submitBtn.innerHTML;
    
    // Estado de loading
    submitBtn.innerHTML = '<div class="spinner" style="width: 16px; height: 16px;"></div>';
    submitBtn.disabled = true;
    commentInput.disabled = true;
    
    try {
        const response = await fetch('api/add_comment.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                video_id: videoId,
                comment_text: commentText
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Adicionar novo comentário no topo da lista
            const commentsList = document.getElementById('commentsList');
            const emptyComments = commentsList.querySelector('.empty-comments');
            
            if (emptyComments) {
                commentsList.innerHTML = '';
            }
            
            const newCommentHTML = `
                <div class="comment-item new-comment" data-comment-id="${data.comment.id}">
                    <img src="assets/images/avatars/${data.comment.user.profile_picture}" 
                         alt="${data.comment.user.username}" 
                         class="comment-avatar">
                    <div class="comment-content">
                        <div class="comment-header">
                            <span class="comment-username">
                                ${data.comment.user.username}
                                ${data.comment.user.is_verified ? '<i class="fas fa-check-circle verified"></i>' : ''}
                            </span>
                            <span class="comment-time">${data.comment.time_ago}</span>
                        </div>
                        <p class="comment-text">${escapeHtml(data.comment.comment_text)}</p>
                        <div class="comment-actions">
                            <button class="comment-like-btn" data-comment-id="${data.comment.id}">
                                <i class="fas fa-heart"></i>
                                ${data.comment.likes_count > 0 ? `<span class="count">${data.comment.likes_count}</span>` : ''}
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            commentsList.insertAdjacentHTML('afterbegin', newCommentHTML);
            
            // Animação de entrada
            const newCommentElement = commentsList.querySelector('.new-comment');
            newCommentElement.style.animation = 'slideInLeft 0.5s ease-out';
            
            setTimeout(() => {
                newCommentElement.classList.remove('new-comment');
                newCommentElement.style.animation = '';
            }, 500);
            
            // Limpar input
            commentInput.value = '';
            
            // Atualizar contador de comentários no vídeo
            updateCommentCount(videoId);
            
            showMessage('Comentário adicionado!', 'success');
            
        } else {
            showMessage(data.error || 'Erro ao adicionar comentário', 'error');
        }
        
    } catch (error) {
        console.error('Erro:', error);
        showMessage('Erro de conexão', 'error');
    } finally {
        // Restaurar estado dos botões
        submitBtn.innerHTML = originalContent;
        submitBtn.disabled = false;
        commentInput.disabled = false;
    }
}

function updateCommentCount(videoId) {
    const videoCard = document.querySelector(`[data-video-id="${videoId}"]`);
    if (videoCard) {
        const commentBtn = videoCard.querySelector('.comment-btn .count');
        if (commentBtn) {
            const currentCount = parseInt(commentBtn.textContent) || 0;
            commentBtn.textContent = currentCount + 1;
        }
    }
}

function closeCommentsModal() {
    const modal = document.getElementById('commentsModal');
    modal.classList.remove('active');
}

// Event listener para Enter no input de comentário
document.addEventListener('DOMContentLoaded', function() {
    const commentInput = document.getElementById('commentInput');
    
    commentInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submitComment();
        }
    });
    
    // Fechar modal ao clicar fora
    const modal = document.getElementById('commentsModal');
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeCommentsModal();
        }
    });
});

// Função utilitária para escapar HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Função para mostrar mensagens
function showMessage(message, type = 'info') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `toast-message toast-${type}`;
    messageDiv.textContent = message;
    
    messageDiv.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 16px 24px;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        z-index: 10000;
        animation: slideInRight 0.3s ease-out;
        max-width: 300px;
    `;
    
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };
    
    messageDiv.style.backgroundColor = colors[type] || colors.info;
    
    document.body.appendChild(messageDiv);
    
    setTimeout(() => {
        messageDiv.style.animation = 'slideOutRight 0.3s ease-in forwards';
        setTimeout(() => {
            if (document.body.contains(messageDiv)) {
                document.body.removeChild(messageDiv);
            }
        }, 300);
    }, 3000);
}

// CSS adicional para comentários
const commentStyles = document.createElement('style');
commentStyles.textContent = `
    .loading-comments {
        text-align: center;
        padding: 40px;
        color: var(--gray);
    }
    
    .loading-comments .spinner {
        margin: 0 auto 20px;
        width: 30px;
        height: 30px;
    }
    
    .empty-comments {
        text-align: center;
        padding: 40px;
        color: var(--gray);
    }
    
    .empty-comments i {
        font-size: 2rem;
        margin-bottom: 15px;
        display: block;
    }
    
    .comment-item {
        display: flex;
        gap: 12px;
        padding: 16px 0;
        border-bottom: 1px solid #f1f5f9;
    }
    
    .comment-item:last-child {
        border-bottom: none;
    }
    
    .comment-avatar {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        object-fit: cover;
        flex-shrink: 0;
    }
    
    .comment-content {
        flex: 1;
        min-width: 0;
    }
    
    .comment-header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 5px;
    }
    
    .comment-username {
        font-weight: 600;
        color: var(--dark-gray);
        display: flex;
        align-items: center;
        gap: 4px;
    }
    
    .comment-time {
        color: var(--gray);
        font-size: 0.85rem;
    }
    
    .comment-text {
        color: var(--dark-gray);
        line-height: 1.4;
        margin-bottom: 8px;
        word-wrap: break-word;
    }
    
    .comment-actions {
        display: flex;
        align-items: center;
    }
    
    .comment-like-btn {
        background: none;
        border: none;
        color: var(--gray);
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px 8px;
        border-radius: 4px;
        transition: var(--transition-fast);
        font-size: 0.85rem;
    }
    
    .comment-like-btn:hover {
        background: var(--light-gray);
        color: var(--error);
    }
    
    .comment-like-btn.liked {
        color: var(--error);
    }
    
    .error-message {
        text-align: center;
        padding: 40px;
        color: var(--error);
    }
    
    .new-comment {
        background: rgba(59, 130, 246, 0.05);
        border-radius: 8px;
        margin: -16px;
        padding: 16px;
    }
`;

document.head.appendChild(commentStyles);