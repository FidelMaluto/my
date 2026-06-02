// Sistema de Feed AJAX - MyTube
class FeedManager {
    constructor() {
        this.offset = 0;
        this.loading = false;
        this.hasMore = true;
        this.videosContainer = null;
        this.loadingIndicator = null;
        this.lastRequest = 0;
        this.videoObserver = null;
    }
    
    init() {
        console.log('Inicializando Feed Manager...');
        
        // Encontrar containers
        this.videosContainer = document.getElementById('videoContainer');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        
        if (!this.videosContainer) {
            console.error('Container de vídeos não encontrado!');
            return;
        }
        
        console.log('Container de vídeos encontrado!', this.videosContainer);
        
        // Carregar vídeos iniciais
        this.loadVideos();
        
        // Configurar scroll infinito
        this.setupInfiniteScroll();
    }
    
    async loadVideos() {
        if (this.loading || !this.hasMore) return;
        
        // Evitar requisições muito frequentes
        const now = Date.now();
        if (this.lastRequest && (now - this.lastRequest) < 1000) {
            console.log('⏱️ Throttling: aguardando entre requisições');
            return;
        }
        
        this.loading = true;
        this.lastRequest = now;
        this.showLoading();
        
        try {
            console.log(`Carregando vídeos - offset: ${this.offset}`);
            
            const response = await fetch(`api/get_feed.php?offset=${this.offset}&t=${Date.now()}`, {
                method: 'GET',
                credentials: 'same-origin',
                cache: 'no-cache'
            });
            console.log('Response status:', response.status);
            
            const data = await response.json();
            console.log('API Response:', data);
            
            if (!response.ok) {
                console.error('Response not OK:', response.status, data);
                throw new Error(data.error || data.message || `Erro HTTP ${response.status}`);
            }
            
            if (data.success === false) {
                console.error('API returned error:', data);
                throw new Error(data.error || data.message || 'Erro na API');
            }
            
            if (data.success && data.videos && data.videos.length > 0) {
                // Remover loading inicial se for a primeira carga
                if (this.offset === 0) {
                    this.removeInitialLoading();
                }
                
                console.log(`✅ Recebidos ${data.videos.length} vídeos válidos`);
                
                // Renderizar novos vídeos
                this.renderVideos(data.videos);
                
                // Atualizar estado
                this.offset = data.next_offset;
                this.hasMore = data.has_more;
                
                console.log(`📊 Status: offset=${this.offset}, hasMore=${this.hasMore}, totalNaTela=${document.querySelectorAll('.video-item:not(.initial-loading)').length}`);
            } else if (this.offset === 0) {
                // Se não há vídeos na primeira carga, mostrar feed vazio
                console.warn('⚠️ Nenhum vídeo retornado no primeiro carregamento');
                this.showEmptyFeed();
            } else {
                this.hasMore = false;
                console.log('🏁 Fim do feed - não há mais vídeos');
            }
            
        } catch (error) {
            console.error('Erro ao carregar vídeos:', error);
            
            // Se é o primeiro carregamento, mostrar erro no lugar do loading
            if (this.offset === 0) {
                this.showInitialError(error.message);
            } else {
                this.showError('Erro ao carregar mais vídeos. Tente novamente.');
            }
        } finally {
            this.loading = false;
            this.hideLoading();
        }
    }
    
    renderVideos(videos) {
        videos.forEach(video => {
            const videoElement = this.createVideoElement(video);
            this.videosContainer.appendChild(videoElement);
            
            // Registrar no IntersectionObserver se disponível
            if (this.videoObserver) {
                this.videoObserver.observe(videoElement);
            }
        });
        
        // Reinicializar funcionalidades após adicionar novos vídeos
        this.initializeVideoFeatures();
    }
    
    createVideoElement(video) {
        const videoDiv = document.createElement('div');
        videoDiv.className = 'video-item';
        videoDiv.dataset.videoId = video.id;
        
        // Contar vídeos existentes para definir index
        const existingVideos = document.querySelectorAll('.video-item:not(.initial-loading)');
        videoDiv.dataset.index = existingVideos.length;
        
        videoDiv.innerHTML = `
            <!-- Player de vídeo centralizado -->
            <div class="video-player">
                <video 
                    id="video-${video.id}"
                    loop
                    muted
                    playsinline
                    data-has-audio="true">
                    <source src="uploads/videos/${video.video_path}" type="video/mp4">
                    Seu navegador não suporta o elemento de vídeo.
                </video>
                
                <!-- Controles de áudio -->
                <div class="video-controls">
                    <button class="audio-toggle" data-video-id="${video.id}" title="Ativar/Desativar Som">
                        <i class="fas fa-volume-up"></i>
                    </button>
                </div>
                
                <!-- Overlay para ativar som -->
                <div class="audio-prompt-overlay" id="audio-prompt-${video.id}" style="display: none;">
                    <div class="audio-prompt-content">
                        <i class="fas fa-volume-up"></i>
                        <h3>Toque para ativar o som</h3>
                        <p>Clique aqui para reproduzir com áudio</p>
                    </div>
                </div>
                
                <!-- Barra de progresso -->
                <div class="progress-bar" id="progress-${video.id}"></div>
            </div>
            
            <!-- Overlay com informações -->
            <div class="video-overlay">
                <div class="video-info">
                    <div class="video-author">
                        <a href="perfil.php?id=${video.user.id}" class="avatar-link">
                            <img src="assets/images/avatars/${video.user.profile_picture}" 
                                 alt="${video.user.username}" 
                                 class="author-avatar">
                        </a>
                        <div>
                            <div class="author-name">
                                <a href="perfil.php?id=${video.user.id}" class="username-link">
                                    ${video.user.username}
                                    ${video.user.is_verified ? '<span class="verified-badge">✓</span>' : ''}
                                </a>
                            </div>
                        </div>
                    </div>
                    
                    <h3 class="video-title">${video.title}</h3>
                    
                    ${video.description ? `<p class="video-description">${video.description.length > 100 ? video.description.substring(0, 100) + '...' : video.description}</p>` : ''}
                </div>
            </div>
            
            <!-- Botões de ação laterais -->
            <div class="action-buttons">
                <button class="action-btn like-btn ${video.user_liked ? 'liked' : ''}" 
                             data-video-like="${video.id}">
                    <i class="fas fa-heart"></i>
                    <span class="like-count">${this.formatNumber(video.likes_count)}</span>
                </button>
                
                <button class="action-btn comment-btn" 
                        data-video-id="${video.id}">
                    <i class="fas fa-comment"></i>
                    <span class="action-count">${this.formatNumber(video.comments_count)}</span>
                </button>
                
                ${video.user.id != window.currentUserId ? `
                <button class="action-btn follow-btn ${video.user_following ? 'following' : ''}" 
                        data-user-follow="${video.user.id}">
                    <i class="fas ${video.user_following ? 'fa-check' : 'fa-plus'}"></i>
                    <span class="action-count">${video.user_following ? 'Seguindo' : 'Seguir'}</span>
                </button>
                ` : ''}
                
                <button class="action-btn share-btn" 
                        data-video-id="${video.id}">
                    <i class="fas fa-share"></i>
                    <span class="action-count">${this.formatNumber(0)}</span>
                </button>
                
                ${(video.user.id == window.currentUserId || window.isAdmin) ? `
                <button class="action-btn delete-btn" 
                        data-video-id="${video.id}"
                        title="Apagar vídeo">
                    <i class="fas fa-trash"></i>
                    <span class="action-count">Apagar</span>
                </button>
                ` : ''}
            </div>
        `;
        
        return videoDiv;
    }
    
    setupInfiniteScroll() {
        let scrollTimeout;
        
        window.addEventListener('scroll', () => {
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(() => {
                if (this.loading || !this.hasMore) return;
                
                const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
                const scrollHeight = document.documentElement.scrollHeight;
                const clientHeight = document.documentElement.clientHeight;
                
                // Método 1: Carregar quando chegar a 80% da página
                const scrollPercent = (scrollTop + clientHeight) / scrollHeight;
                
                // Método 2: Carregar quando chegar ao 3º vídeo visível
                const videoItems = document.querySelectorAll('.video-item:not(.initial-loading)');
                let thirdVideoReached = false;
                
                if (videoItems.length >= 3) {
                    const thirdVideo = videoItems[2]; // Index 2 = 3º vídeo
                    const thirdVideoRect = thirdVideo.getBoundingClientRect();
                    const viewportHeight = window.innerHeight;
                    
                    // Se o 3º vídeo está visível (50% dele aparecendo)
                    thirdVideoReached = thirdVideoRect.top < viewportHeight * 0.5;
                }
                
                // Carregar se qualquer condição for atendida
                if (scrollPercent >= 0.8 || thirdVideoReached) {
                    console.log('🔄 Trigger de scroll infinito:', {
                        scrollPercent: Math.round(scrollPercent * 100) + '%',
                        thirdVideoReached,
                        totalVideos: videoItems.length
                    });
                    this.loadVideos();
                }
            }, 150); // Aumentei um pouco o debounce para melhor performance
        });
        
        // Adicionar também um observer para detecção mais precisa
        if ('IntersectionObserver' in window) {
            this.setupIntersectionObserver();
        }
    }
    
    setupIntersectionObserver() {
        // Observer para detectar quando vídeos ficam visíveis
        this.videoObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const videoElement = entry.target;
                    const videoIndex = parseInt(videoElement.dataset.index) || 0;
                    const totalVideos = document.querySelectorAll('.video-item:not(.initial-loading)').length;
                    
                    // Se chegou ao 3º vídeo e há mais para carregar
                    if (videoIndex >= 2 && !this.loading && this.hasMore && totalVideos - videoIndex <= 2) {
                        console.log('📹 IntersectionObserver: Carregando mais vídeos (vídeo', videoIndex + 1, 'visível)');
                        this.loadVideos();
                    }
                }
            });
        }, {
            rootMargin: '50px', // Disparar 50px antes do elemento ficar visível
            threshold: 0.3 // Quando 30% do vídeo estiver visível
        });
    }
    
    initializeVideoFeatures() {
        // Esta função será chamada após carregar novos vídeos
        // para reinicializar as funcionalidades existentes
        
        console.log('FeedManager: Inicializando recursos dos vídeos...');
        
        // Contar vídeos ativos
        const videoItems = document.querySelectorAll('.video-item:not(.initial-loading)');
        console.log(`FeedManager: ${videoItems.length} vídeos encontrados`);
        
        // Disparar evento customizado para outros scripts
        window.dispatchEvent(new CustomEvent('videosLoaded', {
            detail: {
                videoCount: videoItems.length,
                isFirstLoad: this.offset === 4 // Primeira carga
            }
        }));
        
        // Reinicializar reprodução de vídeo
        if (window.videoManager) {
            window.videoManager.initializeNewVideos();
        }
        
        // Reinicializar sistema de likes
        if (window.initializeLikeSystem) {
            window.initializeLikeSystem();
        }
        
        // CORREÇÃO: Reinicializar sistema de comentários para novos vídeos
        if (window.commentsSystem) {
            console.log('🔄 Reinicializando sistema de comentários...');
            window.commentsSystem.bindCommentButtons();
        }
        
        // Reinicializar comentários
        if (window.initializeCommentSystem) {
            window.initializeCommentSystem();
        }
        
        // Reinicializar follows
        if (window.initializeFollowSystem) {
            window.initializeFollowSystem();
        }
    }
    
    showLoading() {
        if (this.loadingIndicator) {
            this.loadingIndicator.style.display = 'flex';
        }
    }
    
    hideLoading() {
        if (this.loadingIndicator) {
            this.loadingIndicator.style.display = 'none';
        }
    }
    
    showError(message) {
        // Criar elemento de erro temporário
        const errorDiv = document.createElement('div');
        errorDiv.className = 'feed-error';
        errorDiv.innerHTML = `
            <div class="error-content">
                <i class="fas fa-exclamation-triangle"></i>
                <p>${message}</p>
                <button onclick="this.parentElement.parentElement.remove()" class="retry-btn">
                    Tentar Novamente
                </button>
            </div>
        `;
        
        this.videosContainer.appendChild(errorDiv);
        
        // Remover após 5 segundos
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.remove();
            }
        }, 5000);
    }
    
    removeInitialLoading() {
        const initialLoading = document.getElementById('initialLoading');
        if (initialLoading) {
            initialLoading.remove();
            console.log('Loading inicial removido');
        }
    }
    
    showEmptyFeed() {
        const initialLoading = document.getElementById('initialLoading');
        if (initialLoading) {
            initialLoading.innerHTML = `
                <div class="empty-feed">
                    <i class="fas fa-video" style="font-size: 4rem; color: #3b82f6; margin-bottom: 20px;"></i>
                    <h3>Ainda não há vídeos</h3>
                    <p>Seja o primeiro a compartilhar um vídeo incrível!</p>
                    <a href="upload.php" class="btn btn-primary" style="margin-top: 20px;">
                        <i class="fas fa-plus"></i>
                        Criar Primeiro Vídeo
                    </a>
                </div>
            `;
        }
    }
    
    showInitialError(errorMessage) {
        const initialLoading = document.getElementById('initialLoading');
        if (initialLoading) {
            initialLoading.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Erro ao carregar feed</h3>
                    <p>${errorMessage}</p>
                    <button class="retry-button" onclick="location.reload()">
                        Tentar Novamente
                    </button>
                </div>
            `;
        }
    }
    
    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }
    
    // Método para recarregar feed (útil para atualizações)
    refresh() {
        this.offset = 0;
        this.hasMore = true;
        this.videosContainer.innerHTML = '';
        this.loadVideos();
    }
}

// Expor globalmente para outros scripts
window.FeedManager = FeedManager;