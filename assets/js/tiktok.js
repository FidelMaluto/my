// TikTok Style Functionality for MyTube

class TikTokPlayer {
    constructor() {
        this.currentVideoIndex = 0;
        this.videos = [];
        this.isScrolling = false;
        this.initialized = false;
        this.controlsSetup = false;
        this.clickTimer = null; // Timer para detectar single/double click
        // NÃO chamar init() automaticamente - será chamado quando houver vídeos
    }

    init() {
        this.setupVideos();
        this.setupScrolling();
        this.setupVideoControls();
        this.setupIntersectionObserver();
        this.loadCurrentVideo();
        this.initializeAudioState();
    }

    setupVideos() {
        const videoItems = document.querySelectorAll('.video-item');
        
        // Se não há vídeos, não fazer nada
        if (videoItems.length === 0) {
            console.log('TikTokPlayer: Nenhum vídeo encontrado para configurar');
            this.videos = [];
            return;
        }
        
        console.log(`TikTokPlayer: Configurando ${videoItems.length} vídeos`);
        
        // CORREÇÃO: Limpar vídeos antigos para evitar conflitos
        if (this.videos && this.videos.length > 0) {
            console.log('TikTokPlayer: Removendo configurações antigas de', this.videos.length, 'vídeos');
            // Pausar todos os vídeos antigos
            this.videos.forEach(videoData => {
                if (videoData.video && !videoData.video.paused) {
                    videoData.video.pause();
                }
            });
        }
        
        this.videos = Array.from(videoItems).map((item, index) => {
            const video = item.querySelector('video');
            const videoId = item.dataset.videoId;
            
            return {
                element: item,
                video: video,
                videoId: videoId,
                index: index,
                loaded: false,
                progress: 0
            };
        });

        // Configurar eventos para cada vídeo
        this.videos.forEach((videoData, index) => {
            const { video, element } = videoData;
            
            // Verificar se o vídeo existe antes de adicionar eventos
            if (!video) {
                console.warn('Video element não encontrado para index:', index);
                return;
            }
            
            // Eventos do vídeo
            video.addEventListener('loadeddata', () => {
                videoData.loaded = true;
                if (index === this.currentVideoIndex) {
                    video.play().catch(e => console.log('Autoplay prevented:', e));
                }
            });

            video.addEventListener('timeupdate', () => {
                this.updateProgress(videoData);
            });

            video.addEventListener('ended', () => {
                this.nextVideo();
            });

            // Click e duplo click para vídeos - aplicar ao container inteiro
            const handleVideoClick = (e) => {
                console.log('🎬 Video click detectado ESPECÍFICO!', e.target, 'em vídeo:', videoData.videoId);
                
                // Evitar conflito com botões de ação (mais específico)
                if (e.target.closest('.like-btn') || 
                    e.target.closest('.comment-btn') || 
                    e.target.closest('.follow-btn') || 
                    e.target.closest('.share-btn') ||
                    e.target.closest('.audio-toggle')) {
                    console.log('🚫 Click em botão de ação - deixando passar para listener global');
                    // NÃO parar propagação para botões - deixar o listener global processar
                    return;
                }
                
                // PARAR PROPAGAÇÃO apenas para clicks no vídeo (não em botões)
                e.stopPropagation();
                
                console.log('✅ Click válido no vídeo');
                
                if (this.clickTimer === null) {
                    // Primeiro click - aguardar possível segundo click
                    this.clickTimer = setTimeout(() => {
                        this.clickTimer = null;
                        console.log('▶️ Single click - toggle play/pause');
                        this.togglePlayPause(videoData);
                    }, 300);
                } else {
                    // Segundo click - é um double click
                    clearTimeout(this.clickTimer);
                    this.clickTimer = null;
                    console.log('❤️ Double click - like');
                    
                    // Encontrar o botão de like correspondente ao vídeo (na sidebar)
                    const likeButton = element.querySelector(`.like-btn[data-video-id="${videoData.videoId}"]`);
                    
                    if (likeButton) {
                        this.likeVideo(videoData.videoId, likeButton);
                        this.showLikeAnimation(e);
                    } else {
                        console.warn('❌ Like button não encontrado');
                    }
                }
            };
            
            // Aplicar listener tanto no vídeo quanto no container
            video.addEventListener('click', handleVideoClick);
            element.addEventListener('click', handleVideoClick);
        });
    }

    setupScrolling() {
        const container = document.querySelector('.tiktok-container');
        if (!container) {
            console.warn('TikTok container não encontrado para scroll');
            return;
        }
        
        let isScrolling = false;
        let scrollTimeout;

        container.addEventListener('scroll', () => {
            if (!isScrolling) {
                // Pausar vídeo atual ao começar scroll
                this.pauseCurrentVideo();
            }
            
            isScrolling = true;
            clearTimeout(scrollTimeout);

            scrollTimeout = setTimeout(() => {
                isScrolling = false;
                this.handleScrollEnd();
            }, 150);
        });

        // Navegação por teclado
        document.addEventListener('keydown', (e) => {
            // Não interferir quando estiver digitando em campos de texto
            if (e.target.tagName === 'INPUT' || 
                e.target.tagName === 'TEXTAREA' || 
                e.target.contentEditable === 'true' ||
                e.target.closest('.comment-input-wrapper')) {
                return;
            }

            switch (e.key) {
                case 'ArrowUp':
                    e.preventDefault();
                    this.previousVideo();
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.nextVideo();
                    break;
                case ' ':
                    e.preventDefault();
                    this.togglePlayPause(this.videos[this.currentVideoIndex]);
                    break;
                case 'M':
                case 'm':
                    e.preventDefault();
                    const currentVideo = this.videos[this.currentVideoIndex];
                    if (currentVideo) {
                        const audioButton = document.querySelector(`[data-video-id="${currentVideo.videoId}"].audio-toggle`);
                        if (audioButton) {
                            this.toggleAudio(currentVideo.videoId, audioButton);
                        }
                    }
                    break;
            }
        });
    }

    setupIntersectionObserver() {
        const options = {
            root: document.querySelector('.tiktok-container'),
            rootMargin: '0px',
            threshold: 0.7
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                const videoData = this.videos.find(v => v.element === entry.target);
                
                if (entry.isIntersecting && entry.intersectionRatio >= 0.7) {
                    // Vídeo está visível - tocar
                    this.currentVideoIndex = videoData.index;
                    this.playVideo(videoData);
                    this.updateViews(videoData.videoId);
                } else {
                    // Vídeo saiu da view - pausar
                    this.pauseVideo(videoData);
                }
            });
        }, options);

        this.videos.forEach(videoData => {
            observer.observe(videoData.element);
        });
    }

    handleScrollEnd() {
        // Encontrar qual vídeo está mais visível
        const container = document.querySelector('.tiktok-container');
        const containerHeight = container.clientHeight;
        let mostVisible = null;
        let maxVisibility = 0;

        this.videos.forEach((videoData, index) => {
            const rect = videoData.element.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();
            
            const visibleTop = Math.max(rect.top, containerRect.top);
            const visibleBottom = Math.min(rect.bottom, containerRect.bottom);
            const visibleHeight = Math.max(0, visibleBottom - visibleTop);
            const visibility = visibleHeight / rect.height;

            if (visibility > maxVisibility) {
                maxVisibility = visibility;
                mostVisible = index;
            }
        });

        if (mostVisible !== null && mostVisible !== this.currentVideoIndex) {
            this.currentVideoIndex = mostVisible;
            this.loadCurrentVideo();
        }
    }

    loadCurrentVideo() {
        const currentVideo = this.videos[this.currentVideoIndex];
        if (currentVideo && !currentVideo.loaded) {
            currentVideo.video.load();
        }

        // Precarregar próximos vídeos
        this.preloadNearbyVideos();
    }

    preloadNearbyVideos() {
        // Precarregar vídeo anterior e próximo
        [-1, 1].forEach(offset => {
            const index = this.currentVideoIndex + offset;
            if (index >= 0 && index < this.videos.length) {
                const video = this.videos[index];
                if (!video.loaded) {
                    video.video.load();
                }
            }
        });
    }

    playVideo(videoData) {
        if (videoData && videoData.video) {
            // Verificar se usuário já interagiu
            const userInteracted = localStorage.getItem('mytube_user_interacted') === 'true';
            
            if (userInteracted) {
                // Tentar reproduzir com som primeiro
                videoData.video.muted = false;
                videoData.video.play()
                    .then(() => {
                        // Sucesso - vídeo tocando com som
                        videoData.element.classList.remove('paused');
                        this.hideAudioPrompt(videoData.videoId);
                        this.updateAudioButtonState(videoData.videoId, false); // não mutado
                    })
                    .catch(e => {
                        console.log('Autoplay with sound failed:', e);
                        
                        // Fallback: tentar sem som
                        videoData.video.muted = true;
                        videoData.video.play()
                            .then(() => {
                                videoData.element.classList.remove('paused');
                                this.showAudioPrompt(videoData.videoId);
                                this.updateAudioButtonState(videoData.videoId, true); // mutado
                            })
                            .catch(e2 => {
                                console.log('Autoplay completely blocked:', e2);
                                this.showAudioPrompt(videoData.videoId);
                            });
                    });
            } else {
                // Usuário nunca interagiu - começar mutado
                console.log('User has not interacted yet, starting muted');
                videoData.video.muted = true;
                videoData.video.play()
                    .then(() => {
                        videoData.element.classList.remove('paused');
                        this.showAudioPrompt(videoData.videoId);
                        this.updateAudioButtonState(videoData.videoId, true); // mutado
                    })
                    .catch(e => {
                        console.log('Muted autoplay failed:', e);
                        this.showAudioPrompt(videoData.videoId);
                    });
            }
        }
    }

    pauseVideo(videoData) {
        if (videoData && videoData.video) {
            videoData.video.pause();
            videoData.element.classList.add('paused');
        }
    }

    pauseCurrentVideo() {
        const current = this.videos[this.currentVideoIndex];
        if (current) {
            this.pauseVideo(current);
        }
    }

    togglePlayPause(videoData) {
        if (videoData.video.paused) {
            this.playVideo(videoData);
        } else {
            this.pauseVideo(videoData);
        }
    }

    nextVideo() {
        if (this.currentVideoIndex < this.videos.length - 1) {
            this.scrollToVideo(this.currentVideoIndex + 1);
        }
    }

    previousVideo() {
        if (this.currentVideoIndex > 0) {
            this.scrollToVideo(this.currentVideoIndex - 1);
        }
    }

    scrollToVideo(index) {
        const videoElement = this.videos[index].element;
        videoElement.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' 
        });
    }

    updateProgress(videoData) {
        const { video } = videoData;
        const progress = (video.currentTime / video.duration) * 100;
        videoData.progress = progress;

        const progressBar = document.querySelector(`#progress-${videoData.videoId}`);
        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }
    }

    setupVideoControls() {
        // Evitar configurar event listeners múltiplas vezes
        if (this.controlsSetup) {
            console.log('⚠️ setupVideoControls já foi executado');
            return;
        }
        
        console.log('🎮 Configurando video controls...');
        this.controlsSetup = true;
        
        // Botões de ação
        document.addEventListener('click', (e) => {
            // Marcar que usuário interagiu (para permitir som)
            localStorage.setItem('mytube_user_interacted', 'true');
            
            // Debug: log de todos os cliques GLOBAIS
            console.log('🌍 GLOBAL click detected on:', e.target, 'closest video:', e.target.closest('.video-item'));
            
            // Se o click é em um vídeo, não processar aqui (deixar para o listener específico)
            if (e.target.closest('.video-item') && !e.target.closest('.action-btn') && !e.target.closest('.audio-toggle')) {
                console.log('� GLOBAL: Click em vídeo - ignorando (deixar para listener específico)');
                return;
            }
            
            if (e.target.closest('.like-btn')) {
                const btn = e.target.closest('.like-btn');
                const videoId = btn.dataset.videoId;
                this.likeVideo(videoId, btn);
            }

            // Comentários agora são gerenciados pelo comments.js

            if (e.target.closest('.follow-btn')) {
                const btn = e.target.closest('.follow-btn');
                const userId = btn.dataset.userId;
                this.followUser(userId, btn);
            }

            if (e.target.closest('.share-btn')) {
                const btn = e.target.closest('.share-btn');
                const videoId = btn.dataset.videoId;
                this.openShareMenu(videoId);
            }

            if (e.target.closest('.audio-toggle')) {
                const btn = e.target.closest('.audio-toggle');
                const videoId = btn.dataset.videoId;
                console.log('🔊 GLOBAL: Processando audio-toggle para vídeo:', videoId);
                this.toggleAudio(videoId, btn);
            }

            if (e.target.closest('.audio-prompt-overlay')) {
                const overlay = e.target.closest('.audio-prompt-overlay');
                const videoId = overlay.id.replace('audio-prompt-', '');
                this.enableAudioForAll(videoId);
            }
        });
    }

    likeVideo(videoId, button = null) {
        fetch('api/toggle_like.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'same-origin', // Incluir cookies da sessão
            body: JSON.stringify({
                video_id: videoId
            })
        })
        .then(response => {
            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);
            
            if (!response.ok) {
                return response.json().then(errorData => {
                    throw new Error(`HTTP ${response.status}: ${errorData.error || 'Unknown error'}`);
                });
            }
            return response.json();
        })
        .then(data => {
            console.log('Response data:', data);
            
            if (data.success) {
                console.log('🎯 LIKE API SUCESSO - VideoId:', videoId, 'Liked:', data.liked, 'Count:', data.likes_count);
                
                // Método DIRETO: buscar especificamente o botão de like deste vídeo
                let button = document.querySelector(`button[data-video-id="${videoId}"].action-btn`);
                console.log('🔍 Buscando .action-btn:', button);
                
                if (!button) {
                    button = document.querySelector(`button[data-video-id="${videoId}"].like-btn`);
                    console.log('🔍 Buscando .like-btn:', button);
                }
                
                if (!button) {
                    // Último recurso - qualquer botão com o videoId que tenha ícone de coração
                    const allButtons = document.querySelectorAll(`button[data-video-id="${videoId}"]`);
                    for (let btn of allButtons) {
                        if (btn.querySelector('.fa-heart')) {
                            button = btn;
                            console.log('🔍 Encontrado via ícone de coração:', button);
                            break;
                        }
                    }
                }
                
                if (button) {
                    console.log('✅ Botão encontrado:', button);
                    
                    // FORÇAR atualização da classe
                    console.log('📝 Classes antes:', button.className);
                    if (data.liked) {
                        button.classList.add('liked');
                    } else {
                        button.classList.remove('liked');
                    }
                    console.log('📝 Classes depois:', button.className);
                    
                    // FORÇAR atualização do contador
                    const countEl = button.querySelector('.action-count');
                    if (countEl) {
                        const oldValue = countEl.textContent;
                        countEl.textContent = data.likes_count.toString();
                        console.log(`🔢 Contador: ${oldValue} → ${data.likes_count}`);
                        
                        // Destacar mudança visual
                        countEl.style.fontWeight = 'bold';
                        countEl.style.color = '#ff3040';
                        setTimeout(() => {
                            countEl.style.fontWeight = '';
                            countEl.style.color = '';
                        }, 1000);
                    }
                    
                    // Animação de feedback
                    button.style.transform = 'scale(1.2)';
                    button.style.transition = 'all 0.3s ease';
                    setTimeout(() => {
                        button.style.transform = '';
                    }, 300);
                } else {
                    console.error('❌ BOTÃO DE LIKE NÃO ENCONTRADO para vídeo', videoId);
                    console.log('🔍 Todos os botões na página:');
                    document.querySelectorAll('button[data-video-id]').forEach((btn, i) => {
                        console.log(`  ${i + 1}. VideoId: ${btn.dataset.videoId}, Classes: ${btn.className}`);
                    });
                }
                
                showMessage(data.liked ? '❤️ Curtido!' : '💔 Descurtido!', 'success');
            } else {
                console.error('Like error:', data);
                showMessage(data.error || 'Erro ao curtir vídeo', 'error');
            }
        })
        .catch(error => {
            console.error('Network error details:', error);
            showMessage(`Erro: ${error.message}`, 'error');
            if (button) {
                // Mostrar feedback visual de erro
                button.style.opacity = '0.5';
                setTimeout(() => {
                    button.style.opacity = '1';
                }, 1000);
            }
        });
    }

    followUser(userId, button) {
        // Adicionar estado de loading
        if (button.classList.contains('loading')) return;
        button.classList.add('loading');
        
        const wasFollowing = button.classList.contains('following');
        
        fetch('api/toggle_follow.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'same-origin',
            body: JSON.stringify({
                user_id: userId
            })
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(errorData => {
                    throw new Error(`HTTP ${response.status}: ${errorData.error || 'Unknown error'}`);
                });
            }
            return response.json();
        })
        .then(data => {
            if (data.success) {
                const icon = button.querySelector('i');
                const countEl = button.querySelector('.action-count');
                
                if (data.action === 'followed') {
                    // Agora está seguindo
                    button.classList.add('following');
                    if (icon) icon.className = 'fas fa-check';
                    if (countEl) countEl.textContent = 'Seguindo';
                    showMessage('✅ Agora você está seguindo este usuário', 'success');
                } else {
                    // Deixou de seguir
                    button.classList.remove('following');
                    if (icon) icon.className = 'fas fa-plus';
                    if (countEl) countEl.textContent = 'Seguir';
                    showMessage('👋 Você deixou de seguir este usuário', 'info');
                }
            } else {
                console.error('Follow error:', data);
                showMessage(data.error || 'Erro ao seguir usuário', 'error');
            }
        })
        .catch(error => {
            console.error('Network error:', error);
            showMessage(`Erro: ${error.message}`, 'error');
        })
        .finally(() => {
            button.classList.remove('loading');
        });
    }

    updateViews(videoId) {
        console.log('Atualizando views para vídeo:', videoId);
        
        fetch('api/update_views.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'same-origin',
            body: JSON.stringify({
                video_id: videoId
            })
        })
        .then(response => response.json())
        .then(data => {
            console.log('Views atualizadas:', data);
        })
        .catch(error => {
            console.error('Erro ao atualizar views:', error);
        });
    }

    // Método removido - comentários gerenciados pelo comments.js

    openShareMenu(videoId) {
        const shareMenu = document.getElementById('shareMenu');
        shareMenu.classList.add('active');
        shareMenu.dataset.videoId = videoId;

        // Fechar ao clicar fora
        setTimeout(() => {
            document.addEventListener('click', function closeShare(e) {
                if (!shareMenu.contains(e.target)) {
                    shareMenu.classList.remove('active');
                    document.removeEventListener('click', closeShare);
                }
            });
        }, 100);
    }

    toggleAudio(videoId, button) {
        // Marcar que usuário interagiu
        localStorage.setItem('mytube_user_interacted', 'true');
        
        const video = document.getElementById(`video-${videoId}`);
        const icon = button.querySelector('i');
        
        if (video.muted) {
            // Ativar som
            video.muted = false;
            button.classList.add('active');
            icon.className = 'fas fa-volume-up';
            button.title = 'Desativar Som';
            
            // Esconder prompts de áudio
            this.hideAllAudioPrompts();
            
            // Mostrar feedback
            showMessage('🔊 Som ativado', 'success');
        } else {
            // Desativar som
            video.muted = true;
            button.classList.remove('active');
            icon.className = 'fas fa-volume-mute';
            button.title = 'Ativar Som';
            
            // Mostrar feedback
            showMessage('🔇 Som desativado', 'info');
        }
        
        // Aplicar a todas as outras instâncias de vídeo
        this.updateAllVideosMuteState(video.muted);
    }

    updateAllVideosMuteState(isMuted) {
        // Atualizar todos os vídeos para manter consistência
        this.videos.forEach(videoData => {
            videoData.video.muted = isMuted;
        });
        
        // Atualizar todos os botões de áudio
        document.querySelectorAll('.audio-toggle').forEach(btn => {
            const icon = btn.querySelector('i');
            if (isMuted) {
                btn.classList.remove('active');
                icon.className = 'fas fa-volume-mute';
                btn.title = 'Ativar Som';
            } else {
                btn.classList.add('active');
                icon.className = 'fas fa-volume-up';
                btn.title = 'Desativar Som';
            }
        });
    }

    initializeAudioState() {
        // Por padrão, tentar sempre com som ativado
        this.videos.forEach(videoData => {
            videoData.video.muted = false;
        });
        
        document.querySelectorAll('.audio-toggle').forEach(btn => {
            btn.classList.add('active');
            const icon = btn.querySelector('i');
            icon.className = 'fas fa-volume-up';
            btn.title = 'Desativar Som';
        });
        
        // Configurar cliques no prompt de áudio
        this.setupAudioPrompts();
    }

    setupAudioPrompts() {
        document.querySelectorAll('.audio-prompt-overlay').forEach(overlay => {
            overlay.addEventListener('click', (e) => {
                e.stopPropagation();
                const videoId = overlay.id.replace('audio-prompt-', '');
                this.enableAudioForAll(videoId);
            });
        });
    }

    showAudioPrompt(videoId) {
        const prompt = document.getElementById(`audio-prompt-${videoId}`);
        if (prompt && !localStorage.getItem('mytube_user_interacted')) {
            prompt.style.display = 'flex';
        }
    }

    hideAudioPrompt(videoId) {
        const prompt = document.getElementById(`audio-prompt-${videoId}`);
        if (prompt) {
            prompt.style.display = 'none';
        }
    }

    hideAllAudioPrompts() {
        document.querySelectorAll('.audio-prompt-overlay').forEach(prompt => {
            prompt.style.display = 'none';
        });
    }

    enableAudioForAll(videoId) {
        // Marcar que o usuário já interagiu
        localStorage.setItem('mytube_user_interacted', 'true');
        
        // Ativar som em todos os vídeos
        this.videos.forEach(videoData => {
            videoData.video.muted = false;
        });
        
        // Tocar o vídeo atual com som
        const currentVideo = this.videos.find(v => v.videoId == videoId);
        if (currentVideo) {
            currentVideo.video.play().catch(e => console.log('Play error:', e));
        }
        
        // Esconder todos os prompts
        this.hideAllAudioPrompts();
        
        // Atualizar todos os botões
        this.updateAllVideosMuteState(false);
        
        // Feedback
        showMessage('🔊 Som ativado para todos os vídeos!', 'success');
    }

    updateAudioButtonState(videoId, isMuted) {
        const button = document.querySelector(`[data-video-id="${videoId}"].audio-toggle`);
        if (button) {
            const icon = button.querySelector('i');
            if (isMuted) {
                button.classList.remove('active');
                icon.className = 'fas fa-volume-mute';
                button.title = 'Ativar Som';
            } else {
                button.classList.add('active');
                icon.className = 'fas fa-volume-up';
                button.title = 'Desativar Som';
            }
        }
    }

    showLikeAnimation(event) {
        const heart = document.createElement('div');
        heart.innerHTML = '❤️';
        heart.style.cssText = `
            position: fixed;
            left: ${event.clientX}px;
            top: ${event.clientY}px;
            font-size: 2rem;
            pointer-events: none;
            z-index: 9999;
            animation: likeFloat 1s ease-out forwards;
        `;
        
        document.body.appendChild(heart);
        setTimeout(() => heart.remove(), 1000);
    }

    formatCount(count) {
        if (count < 1000) return count.toString();
        if (count < 1000000) return (count / 1000).toFixed(1) + 'K';
        return (count / 1000000).toFixed(1) + 'M';
    }
}

// Funções de compartilhamento
function shareToWhatsApp() {
    const videoId = document.getElementById('shareMenu').dataset.videoId;
    const url = `${window.location.origin}/video/${videoId}`;
    const text = 'Confira este vídeo no MyTube!';
    window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, '_blank');
    closeShareMenu();
}

function shareToFacebook() {
    const videoId = document.getElementById('shareMenu').dataset.videoId;
    const url = `${window.location.origin}/video/${videoId}`;
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
    closeShareMenu();
}

function shareToTwitter() {
    const videoId = document.getElementById('shareMenu').dataset.videoId;
    const url = `${window.location.origin}/video/${videoId}`;
    const text = 'Confira este vídeo no MyTube!';
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
    closeShareMenu();
}

function copyLink() {
    const videoId = document.getElementById('shareMenu').dataset.videoId;
    const url = `${window.location.origin}/video/${videoId}`;
    navigator.clipboard.writeText(url).then(() => {
        alert('Link copiado para a área de transferência!');
    });
    closeShareMenu();
}

function closeShareMenu() {
    document.getElementById('shareMenu').classList.remove('active');
}

function toggleProfile() {
    window.location.href = 'profile.php';
}

// Adicionar CSS para animação de like
const style = document.createElement('style');
style.textContent = `
    @keyframes likeFloat {
        0% {
            transform: translateY(0) scale(1);
            opacity: 1;
        }
        100% {
            transform: translateY(-100px) scale(1.5);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Função para mostrar mensagens de feedback
function showMessage(message, type = 'info') {
    // Remover mensagem anterior se existir
    const existingMessage = document.querySelector('.toast-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // Criar nova mensagem
    const messageEl = document.createElement('div');
    messageEl.className = `toast-message toast-${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : '#3b82f6'};
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        font-weight: 600;
        max-width: 300px;
        word-wrap: break-word;
        animation: slideIn 0.3s ease-out;
    `;
    
    document.body.appendChild(messageEl);
    
    // Remover após 3 segundos
    setTimeout(() => {
        if (messageEl.parentNode) {
            messageEl.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => messageEl.remove(), 300);
        }
    }, 3000);
}

// CSS para animações de toast
const toastStyle = document.createElement('style');
toastStyle.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(toastStyle);

// Inicializar quando o DOM estiver pronto - MAS SÓ SE HOUVER VÍDEOS
document.addEventListener('DOMContentLoaded', () => {
    const container = document.querySelector('.tiktok-container');
    if (container) {
        // Verificar se já existem vídeos (não AJAX)
        const existingVideos = container.querySelectorAll('.video-item:not(.initial-loading)');
        
        if (existingVideos.length > 0) {
            console.log('TikTokPlayer: Inicializando com vídeos existentes');
            window.tiktokPlayer = new TikTokPlayer();
        } else {
            console.log('TikTokPlayer: Aguardando vídeos AJAX...');
            // Criar instância mas não inicializar ainda
            window.tiktokPlayer = new TikTokPlayer();
            // Não chamar init() - será chamado quando vídeos carregarem
            window.tiktokPlayer.initialized = false;
        }
    }
});

// Inicializar quando novos vídeos são carregados via AJAX
window.addEventListener('videosLoaded', (event) => {
    const { videoCount, isFirstLoad } = event.detail || {};
    console.log(`TikTokPlayer: Evento videosLoaded - ${videoCount} vídeos, primeira carga: ${isFirstLoad}`);
    
    if (!window.tiktokPlayer) {
        console.log('TikTokPlayer: Criando nova instância');
        window.tiktokPlayer = new TikTokPlayer();
        window.tiktokPlayer.initialized = false;
    }
    
    // Se não foi inicializado ainda, fazer inicialização completa
    if (!window.tiktokPlayer.initialized) {
        console.log('TikTokPlayer: Primeira inicialização completa com vídeos AJAX');
        window.tiktokPlayer.init();
        window.tiktokPlayer.initialized = true;
    } else {
        // Senão, apenas reinicializar as partes necessárias
        console.log('TikTokPlayer: Reinicializando com novos vídeos');
        window.tiktokPlayer.setupVideos();
        window.tiktokPlayer.setupIntersectionObserver();
        
        // CORREÇÃO: Garantir que os controles funcionem nos novos vídeos
        // Os event listeners já estão no document, não precisam ser reaplicados
        
        // Se necessário, recarregar vídeo atual
        if (window.tiktokPlayer.videos.length > 0) {
            window.tiktokPlayer.loadCurrentVideo();
        }
    }
});