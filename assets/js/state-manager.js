/**
 * Sistema de Persistência de Estados (Likes e Follows)
 * Funciona para usuários logados e visitantes
 */

class StateManager {
    constructor() {
        this.init();
    }

    init() {
        // Carregar estados ao inicializar a página
        this.loadAllStates();
        
        // Configurar event listeners
        this.setupEventListeners();
    }

    // === SISTEMA DE LIKES ===
    
    async toggleVideoLike(videoId, button) {
        const isLoggedIn = this.isUserLoggedIn();
        
        try {
            // Mostrar loading
            this.setButtonLoading(button, true);
            
            if (isLoggedIn) {
                // Usuario logado - usar API
                const response = await fetch('/my/api/toggle_video_like.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        video_id: videoId,
                        action: 'toggle'
                    })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    this.updateLikeButton(button, data.liked, data.likes_count);
                } else {
                    throw new Error(data.error || 'Erro ao processar like');
                }
                
            } else {
                // Visitante - usar localStorage
                const currentState = this.getLocalLikeState(videoId);
                const newState = !currentState;
                
                this.setLocalLikeState(videoId, newState);
                this.updateLikeButton(button, newState);
                
                // Simular delay para feedback visual
                await new Promise(resolve => setTimeout(resolve, 300));
            }
            
        } catch (error) {
            console.error('Erro ao processar like:', error);
            this.showToast('Erro ao processar like. Tente novamente.', 'error');
        } finally {
            this.setButtonLoading(button, false);
        }
    }

    async loadVideoLikeState(videoId, button) {
        const isLoggedIn = this.isUserLoggedIn();
        
        try {
            if (isLoggedIn) {
                // Usuario logado - buscar do servidor
                const response = await fetch('/my/api/toggle_video_like.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        video_id: videoId,
                        action: 'get_status'
                    })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    this.updateLikeButton(button, data.liked, data.likes_count);
                }
                
            } else {
                // Visitante - buscar do localStorage
                const likeState = this.getLocalLikeState(videoId);
                this.updateLikeButton(button, likeState);
            }
            
        } catch (error) {
            console.error('Erro ao carregar estado do like:', error);
        }
    }

    // === SISTEMA DE FOLLOWS ===
    
    async toggleUserFollow(userId, button) {
        const isLoggedIn = this.isUserLoggedIn();
        
        try {
            // Mostrar loading
            this.setButtonLoading(button, true);
            
            if (isLoggedIn) {
                // Usuario logado - usar API
                const response = await fetch('/my/api/toggle_user_follow.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        user_id: userId,
                        action: 'toggle'
                    })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    this.updateFollowButton(button, data.following, data.followers_count);
                } else {
                    throw new Error(data.error || 'Erro ao processar follow');
                }
                
            } else {
                // Visitante - usar localStorage
                const currentState = this.getLocalFollowState(userId);
                const newState = !currentState;
                
                this.setLocalFollowState(userId, newState);
                this.updateFollowButton(button, newState);
                
                // Simular delay para feedback visual
                await new Promise(resolve => setTimeout(resolve, 300));
            }
            
        } catch (error) {
            console.error('Erro ao processar follow:', error);
            this.showToast('Erro ao processar follow. Tente novamente.', 'error');
        } finally {
            this.setButtonLoading(button, false);
        }
    }

    async loadUserFollowState(userId, button) {
        const isLoggedIn = this.isUserLoggedIn();
        
        try {
            if (isLoggedIn) {
                // Usuario logado - buscar do servidor
                const response = await fetch('/my/api/toggle_user_follow.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        user_id: userId,
                        action: 'get_status'
                    })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    this.updateFollowButton(button, data.following, data.followers_count);
                }
                
            } else {
                // Visitante - buscar do localStorage
                const followState = this.getLocalFollowState(userId);
                this.updateFollowButton(button, followState);
            }
            
        } catch (error) {
            console.error('Erro ao carregar estado do follow:', error);
        }
    }

    // === MÉTODOS DE ATUALIZAÇÃO UI ===
    
    updateLikeButton(button, isLiked, likesCount) {
        if (isLiked) {
            button.classList.add('liked');
            button.style.color = '#ff3040';
        } else {
            button.classList.remove('liked');
            button.style.color = '';
        }
        
        // Atualizar contador se fornecido
        if (likesCount !== undefined) {
            const countElement = button.querySelector('.like-count');
            if (countElement) {
                countElement.textContent = this.formatCount(likesCount);
            }
        }
        
        // Animação de feedback
        button.style.transform = 'scale(1.2)';
        setTimeout(() => {
            button.style.transform = '';
        }, 200);
    }

    updateFollowButton(button, isFollowing, followersCount) {
        if (isFollowing) {
            button.classList.add('following');
            button.style.backgroundColor = '#fff';
            button.style.color = '#000';
            button.textContent = 'Seguindo';
        } else {
            button.classList.remove('following');
            button.style.backgroundColor = '';
            button.style.color = '';
            button.textContent = 'Seguir';
        }
        
        // Atualizar contador se fornecido
        if (followersCount !== undefined) {
            const countElement = document.querySelector(`[data-followers-count="${button.dataset.userId}"]`);
            if (countElement) {
                countElement.textContent = this.formatCount(followersCount);
            }
        }
        
        // Animação de feedback
        button.style.transform = 'scale(1.05)';
        setTimeout(() => {
            button.style.transform = '';
        }, 200);
    }

    // === MÉTODOS LOCALSTORAGE ===
    
    getLocalLikeState(videoId) {
        const likes = JSON.parse(localStorage.getItem('video_likes') || '{}');
        return likes[videoId] || false;
    }

    setLocalLikeState(videoId, state) {
        const likes = JSON.parse(localStorage.getItem('video_likes') || '{}');
        likes[videoId] = state;
        localStorage.setItem('video_likes', JSON.stringify(likes));
    }

    getLocalFollowState(userId) {
        const follows = JSON.parse(localStorage.getItem('user_follows') || '{}');
        return follows[userId] || false;
    }

    setLocalFollowState(userId, state) {
        const follows = JSON.parse(localStorage.getItem('user_follows') || '{}');
        follows[userId] = state;
        localStorage.setItem('user_follows', JSON.stringify(follows));
    }

    // === MÉTODOS UTILITÁRIOS ===
    
    isUserLoggedIn() {
        // Verificar se existe sessão do usuário
        return document.body.dataset.userLoggedIn === 'true' || 
               document.querySelector('meta[name="user-logged-in"]')?.content === 'true';
    }

    setButtonLoading(button, isLoading) {
        if (isLoading) {
            button.disabled = true;
            button.style.opacity = '0.7';
            button.style.pointerEvents = 'none';
        } else {
            button.disabled = false;
            button.style.opacity = '';
            button.style.pointerEvents = '';
        }
    }

    formatCount(count) {
        if (count >= 1000000) {
            return (count / 1000000).toFixed(1) + 'M';
        } else if (count >= 1000) {
            return (count / 1000).toFixed(1) + 'K';
        } else {
            return count.toString();
        }
    }

    showToast(message, type = 'info') {
        // Criar ou usar sistema de toast existente
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#ff3040' : '#3b82f6'};
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 10000;
            animation: slideInRight 0.3s ease;
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // === EVENT LISTENERS ===
    
    setupEventListeners() {
        // Event delegation para botões de like
        document.addEventListener('click', (e) => {
            const likeButton = e.target.closest('[data-video-like]');
            if (likeButton) {
                e.preventDefault();
                const videoId = likeButton.dataset.videoLike;
                this.toggleVideoLike(videoId, likeButton);
            }
            
            const followButton = e.target.closest('[data-user-follow]');
            if (followButton) {
                e.preventDefault();
                const userId = followButton.dataset.userFollow;
                this.toggleUserFollow(userId, followButton);
            }
        });
    }

    // === CARREGAMENTO INICIAL ===
    
    loadAllStates() {
        // Carregar estados dos likes
        document.querySelectorAll('[data-video-like]').forEach(button => {
            const videoId = button.dataset.videoLike;
            this.loadVideoLikeState(videoId, button);
        });
        
        // Carregar estados dos follows
        document.querySelectorAll('[data-user-follow]').forEach(button => {
            const userId = button.dataset.userFollow;
            this.loadUserFollowState(userId, button);
        });
    }
}

// === INICIALIZAÇÃO ===
document.addEventListener('DOMContentLoaded', () => {
    // Inicializar sistema de persistência
    window.stateManager = new StateManager();
});

// === FUNÇÕES GLOBAIS (para compatibilidade com código existente) ===
window.toggleVideoLike = (videoId, button) => {
    if (window.stateManager) {
        window.stateManager.toggleVideoLike(videoId, button);
    }
};

window.toggleUserFollow = (userId, button) => {
    if (window.stateManager) {
        window.stateManager.toggleUserFollow(userId, button);
    }
};