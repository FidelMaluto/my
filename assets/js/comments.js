// Sistema de Comentários - MyTube (Versão Simplificada)
class CommentsSystem {
    constructor() {
        try {
            this.currentVideoId = null;
            this.isLoading = false;
            this.isMobile = window.innerWidth <= 768;
            
            console.log('CommentsSystem construído');
            this.init();
        } catch (error) {
            console.error('Erro no construtor CommentsSystem:', error);
        }
    }
    
    init() {
        console.log('Inicializando CommentsSystem...');
        this.setupCommentButtons();
        this.setupModalEvents();
        
        // Detectar mudanças de orientação/tamanho de tela
        window.addEventListener('resize', () => {
            this.isMobile = window.innerWidth <= 768;
        });
    }
    
    setupCommentButtons() {
        try {
            console.log('Configurando botões de comentários...');
            const commentBtns = document.querySelectorAll('.comment-btn');
            console.log('Botões encontrados:', commentBtns.length);
            
            if (commentBtns.length === 0) {
                console.log('Nenhum botão de comentário encontrado - aguardando...');
                return;
            }
            
            commentBtns.forEach((btn, index) => {
                if (!btn.dataset.videoId) {
                    console.warn(`Botão ${index} não tem videoId`);
                    return;
                }
                
                console.log(`Configurando botão ${index}, videoId: ${btn.dataset.videoId}`);
                
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    const videoId = btn.dataset.videoId;
                    console.log('Abrindo comentários para vídeo:', videoId);
                    this.openComments(videoId);
                });
            });
        } catch (error) {
            console.error('Erro ao configurar botões de comentários:', error);
        }
    }
    
    setupModalEvents() {
        // Fechar sidebar desktop
        const closeComments = document.getElementById('closeComments');
        if (closeComments) {
            closeComments.addEventListener('click', () => this.closeComments());
        }
        
        // Fechar modal mobile
        const closeModal = document.getElementById('closeModal');
        const modalBackdrop = document.querySelector('.modal-backdrop');
        
        if (closeModal) {
            closeModal.addEventListener('click', () => this.closeComments());
        }
        
        if (modalBackdrop) {
            modalBackdrop.addEventListener('click', () => this.closeComments());
        }
        
        // Submit comentários
        const submitComment = document.getElementById('submitComment');
        const submitCommentMobile = document.getElementById('submitCommentMobile');
        
        if (submitComment) {
            submitComment.addEventListener('click', () => this.submitComment('desktop'));
        }
        
        if (submitCommentMobile) {
            submitCommentMobile.addEventListener('click', () => this.submitComment('mobile'));
        }
    }
    

    
    bindCommentButtons() {
        const commentBtns = document.querySelectorAll('.comment-btn');
        commentBtns.forEach(btn => this.bindCommentButton(btn));
    }
    
    bindCommentButton(button) {
        if (button.dataset.commentsbound) return; // Evitar duplicação
        
        button.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Botão de comentário clicado!');
            const videoId = button.dataset.videoId;
            console.log('Video ID:', videoId);
            this.openComments(videoId);
        });
        
        button.dataset.commentsbound = 'true';
    }
    
    openComments(videoId) {
        console.log('openComments chamado com videoId:', videoId);
        this.currentVideoId = videoId;
        
        if (this.isMobile) {
            console.log('Abrindo modal mobile...');
            const modal = document.getElementById('commentsModal');
            if (modal) {
                modal.classList.add('open');
                document.body.style.overflow = 'hidden';
                console.log('Modal mobile aberto');
            } else {
                console.error('Modal mobile não encontrado!');
            }
        } else {
            console.log('Abrindo sidebar desktop...');
            const sidebar = document.getElementById('commentsSidebar');
            if (sidebar) {
                sidebar.classList.add('open');
                console.log('Sidebar desktop aberta');
            } else {
                console.error('Sidebar desktop não encontrada!');
            }
        }
        
        // Carregar comentários
        this.loadComments();
    }
    
    closeComments() {
        if (this.isMobile) {
            const modal = document.getElementById('commentsModal');
            if (modal) {
                modal.classList.remove('open');
                document.body.style.overflow = 'auto';
            }
        } else {
            const sidebar = document.getElementById('commentsSidebar');
            if (sidebar) {
                sidebar.classList.remove('open');
            }
        }
        
        // Limpar campos de entrada
        const inputs = ['commentInput', 'commentInputMobile'];
        inputs.forEach(id => {
            const input = document.getElementById(id);
            if (input) {
                input.value = '';
                input.style.height = 'auto';
            }
        });
    }
    
    loadComments() {
        if (!this.currentVideoId || this.isLoading) return;
        
        console.log('Carregando comentários para vídeo:', this.currentVideoId);
        this.isLoading = true;
        
        const containerSelector = this.isMobile ? '#commentsListMobile' : '#commentsList';
        const container = document.querySelector(containerSelector);
        
        if (!container) {
            console.error('Container de comentários não encontrado:', containerSelector);
            return;
        }
        
        // Limpar eventos anteriores se existirem
        if (container.dataset.eventsbound === 'true') {
            container.dataset.eventsbound = 'false';
        }
        
        // Mostrar loading
        container.innerHTML = '<div class="comment-loading"></div>';
        
        fetch(`api/get_comments.php?video_id=${this.currentVideoId}&_t=${Date.now()}`)
            .then(response => {
                console.log('Resposta da API:', response);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                console.log('Dados recebidos:', data);
                if (data.success) {
                    this.renderComments(data.comments, container);
                } else {
                    container.innerHTML = `
                        <div class="empty-comments">
                            <i class="fas fa-comment"></i>
                            <p>Erro: ${data.message || 'Erro desconhecido'}</p>
                        </div>
                    `;
                }
            })
            .catch(error => {
                console.error('Erro ao carregar comentários:', error);
                container.innerHTML = `
                    <div class="empty-comments">
                        <i class="fas fa-exclamation-triangle"></i>
                        <p>Erro de conexão: ${error.message}</p>
                    </div>
                `;
            })
            .finally(() => {
                this.isLoading = false;
            });
    }
    
    renderComments(comments, container) {
        if (!comments || comments.length === 0) {
            container.innerHTML = `
                <div class="empty-comments">
                    <i class="fas fa-comment"></i>
                    <p>Seja o primeiro a comentar!</p>
                </div>
            `;
            return;
        }
        
        const html = comments.map(comment => this.createCommentHTML(comment)).join('');
        container.innerHTML = html;
        
        // Bind events para os novos comentários
        this.bindCommentEvents(container);
        
        // Iniciar timer de edição se há botões de edição
        const hasEditButtons = container.querySelectorAll('.comment-edit-btn[data-time-left]').length > 0;
        if (hasEditButtons) {
            this.startEditTimer();
        }
    }
    
    createCommentHTML(comment) {
        // Criar HTML sem template strings para evitar erros de sintaxe
        let html = '<div class="comment-item" data-comment-id="' + comment.id + '">';
        html += '<img src="assets/images/avatars/' + (comment.profile_picture || 'default.svg') + '" alt="' + comment.full_name + '" class="comment-avatar">';
        html += '<div class="comment-content">';
        html += '<div class="comment-header">';
        html += '<a href="perfil.php?id=' + comment.user_id + '" class="comment-username">' + (comment.full_name || comment.username) + '</a>';
        if (comment.is_verified) {
            html += '<i class="fas fa-check-circle verified-badge"></i>';
        }
        html += '<span class="comment-time">' + comment.time_ago + '</span>';
        html += '</div>';
        html += '<div class="comment-text">' + this.escapeHtml(comment.comment_text) + '</div>';
        html += '<div class="comment-actions">';
        html += '<button class="comment-like-btn ' + (comment.user_liked ? 'liked' : '') + '" data-comment-id="' + comment.id + '">';
        html += '<i class="fas fa-heart"></i>';
        html += '<span class="like-count">' + (comment.likes_count || 0) + '</span>';
        html += '</button>';
        html += '<button class="comment-reply-btn" data-comment-id="' + comment.id + '">';
        html += '<i class="fas fa-reply"></i> Responder';
        html += '</button>';
        // Botão Editar - apenas para o autor do comentário e dentro de 2 minutos
        if (comment.can_edit) {
            const timeLeft = comment.edit_time_left || 0;
            const isExpiringSoon = timeLeft <= 30; // Últimos 30 segundos
            
            html += '<button class="comment-edit-btn' + (isExpiringSoon ? ' expiring' : '') + '" data-comment-id="' + comment.id + '" data-time-left="' + timeLeft + '">';
            html += '<i class="fas fa-edit"></i> Editar';
            if (isExpiringSoon && timeLeft > 0) {
                html += ' (' + timeLeft + 's)';
            }
            html += '</button>';
        }
        html += '</div>';
        html += '<div class="reply-form" data-comment-id="' + comment.id + '" style="display: none;">';
        html += '<div class="reply-input-container">';
        html += '<textarea class="reply-input" placeholder="Escreva uma resposta..." maxlength="500"></textarea>';
        html += '<div class="reply-form-actions">';
        html += '<button class="reply-cancel-btn">Cancelar</button>';
        html += '<button class="reply-submit-btn">Responder</button>';
        html += '</div>';
        html += '</div>';
        html += '</div>';
        
        // Botão "Ver respostas" se existirem respostas
        if (comment.replies && comment.replies.length > 0) {
            const repliesText = comment.replies.length === 1 ? 'resposta' : 'respostas';
            html += '<div class="replies-toggle-container">';
            html += '<button class="replies-toggle-btn" data-comment-id="' + comment.id + '" data-expanded="false">';
            html += '<i class="fas fa-chevron-down"></i>';
            html += '<span class="replies-count">Ver ' + comment.replies.length + ' ' + repliesText + '</span>';
            html += '</button>';
            html += '</div>';
        }
        
        // Adicionar respostas (ocultas por padrão)
        if (comment.replies && comment.replies.length > 0) {
            html += '<div class="comment-replies" data-comment-id="' + comment.id + '" style="display: none;">';
            
            // Armazenar todas as respostas na memória da instância para carregamento posterior
            if (!this.allRepliesCache) {
                this.allRepliesCache = {};
            }
            this.allRepliesCache[comment.id] = comment.replies;
            
            // Mostrar apenas as primeiras 3 respostas inicialmente
            const maxVisible = 3;
            const totalReplies = comment.replies.length;
            
            for (let i = 0; i < Math.min(maxVisible, totalReplies); i++) {
                html += this.createReplyHTML(comment.replies[i]);
            }
            
            // Se há mais respostas, adicionar botão "Ver mais"
            if (totalReplies > maxVisible) {
                html += '<div class="load-more-replies">';
                html += '<button class="load-more-replies-btn" data-comment-id="' + comment.id + '" data-loaded="' + maxVisible + '" data-total="' + totalReplies + '">';
                html += 'Ver mais ' + (totalReplies - maxVisible) + ' respostas';
                html += '</button>';
                html += '</div>';
            }
            
            html += '</div>';
        }
        
        html += '</div>';
        html += '</div>';
        
        return html;
    }
    
    createReplyHTML(reply) {
        let html = '<div class="reply-item" data-comment-id="' + reply.id + '">';
        html += '<img src="assets/images/avatars/' + (reply.profile_picture || 'default.svg') + '" alt="' + reply.full_name + '" class="reply-avatar">';
        html += '<div class="comment-content">';
        html += '<div class="comment-header">';
        html += '<a href="perfil.php?id=' + reply.user_id + '" class="comment-username">' + (reply.full_name || reply.username) + '</a>';
        if (reply.is_verified) {
            html += '<i class="fas fa-check-circle verified-badge"></i>';
        }
        html += '<span class="comment-time">' + reply.time_ago + '</span>';
        html += '</div>';
        html += '<div class="comment-text">' + this.escapeHtml(reply.comment_text) + '</div>';
        html += '<div class="comment-actions">';
        html += '<button class="comment-like-btn ' + (reply.user_liked ? 'liked' : '') + '" data-comment-id="' + reply.id + '">';
        html += '<i class="fas fa-heart"></i>';
        html += '<span class="like-count">' + (reply.likes_count || 0) + '</span>';
        html += '</button>';
        // Botão Editar - apenas para o autor da resposta e dentro de 2 minutos
        if (reply.can_edit) {
            const timeLeft = reply.edit_time_left || 0;
            const isExpiringSoon = timeLeft <= 30; // Últimos 30 segundos
            
            html += '<button class="comment-edit-btn' + (isExpiringSoon ? ' expiring' : '') + '" data-comment-id="' + reply.id + '" data-time-left="' + timeLeft + '">';
            html += '<i class="fas fa-edit"></i> Editar';
            if (isExpiringSoon && timeLeft > 0) {
                html += ' (' + timeLeft + 's)';
            }
            html += '</button>';
        }
        html += '</div>';
        html += '</div>';
        html += '</div>';
        
        return html;
    }
    
    bindCommentEvents(container) {
        console.log('bindCommentEvents chamado para container:', container);
        
        // Verificar se já tem event listener para evitar duplicação
        if (container.dataset.eventsbound === 'true') {
            console.log('Container já tem events bound, pulando...');
            return;
        }
        
        // Marcar como tendo events
        container.dataset.eventsbound = 'true';
        
        // Event listener único para o container
        container.addEventListener('click', async (e) => {
            console.log('Click no container:', e.target);
            
            // Curtir comentários
            if (e.target.closest('.comment-like-btn')) {
                e.stopPropagation();
                const button = e.target.closest('.comment-like-btn');
                const commentId = button.dataset.commentId;
                await this.toggleCommentLike(button, commentId);
                return;
            }
            
            // Responder comentários
            if (e.target.closest('.comment-reply-btn')) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Botão responder clicado no bindCommentEvents');
                
                const button = e.target.closest('.comment-reply-btn');
                const commentId = button.dataset.commentId;
                console.log('CommentId capturado:', commentId);
                
                this.showReplyForm(commentId);
                return;
            }

            // Editar comentários
            if (e.target.closest('.comment-edit-btn')) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Botão editar clicado');
                
                const button = e.target.closest('.comment-edit-btn');
                const commentId = button.dataset.commentId;
                console.log('CommentId para editar:', commentId);
                
                this.startEditComment(commentId);
                return;
            }
            
            // Cancelar resposta
            if (e.target.closest('.reply-cancel-btn')) {
                e.preventDefault();
                const form = e.target.closest('.reply-form');
                this.hideReplyForm(form);
                return;
            }
            
            // Enviar resposta
            if (e.target.closest('.reply-submit-btn')) {
                e.preventDefault();
                const form = e.target.closest('.reply-form');
                const commentId = form.dataset.commentId;
                const textarea = form.querySelector('.reply-input');
                this.submitReply(commentId, textarea.value, form);
                return;
            }
            
            // Toggle respostas (expandir/colapsar)
            if (e.target.closest('.replies-toggle-btn')) {
                e.preventDefault();
                e.stopPropagation();
                const button = e.target.closest('.replies-toggle-btn');
                const commentId = button.dataset.commentId;
                
                console.log('Botão "Ver respostas" clicado:', commentId);
                console.log('Estado do botão:', button.dataset);
                
                // Verificar se não está sendo processado
                if (button.dataset.toggling !== 'true') {
                    console.log('Chamando toggleReplies...');
                    this.toggleReplies(commentId, button);
                } else {
                    console.log('Toggle já em andamento, ignorando clique');
                }
                return;
            }
            
            // Carregar mais respostas
            if (e.target.closest('.load-more-replies-btn')) {
                e.preventDefault();
                e.stopPropagation();
                const button = e.target.closest('.load-more-replies-btn');
                const commentId = button.dataset.commentId;
                
                // Verificar se não está carregando
                if (!button.disabled) {
                    this.loadMoreReplies(commentId, button);
                }
                return;
            }
        });
    }
    
    async toggleCommentLike(button, commentId) {
        if (button.classList.contains('loading')) return;
        
        button.classList.add('loading');
        
        try {
            const response = await fetch('api/toggle_comment_like.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ comment_id: commentId })
            });
            
            const data = await response.json();
            
            if (data.success) {
                const likeCountSpan = button.querySelector('.like-count');
                likeCountSpan.textContent = data.likes_count;
                
                if (data.liked) {
                    button.classList.add('liked');
                } else {
                    button.classList.remove('liked');
                }
            } else {
                console.error('Erro ao curtir comentário:', data.message);
                this.showToast('Erro ao curtir comentário', 'error');
            }
        } catch (error) {
            console.error('Erro de conexão:', error);
            this.showToast('Erro de conexão', 'error');
        } finally {
            button.classList.remove('loading');
        }
    }
    
    submitComment(platform) {
        console.log('submitComment chamado para:', platform);
        const inputId = platform === 'mobile' ? 'commentInputMobile' : 'commentInput';
        const submitId = platform === 'mobile' ? 'submitCommentMobile' : 'submitComment';
        
        const input = document.getElementById(inputId);
        const submitBtn = document.getElementById(submitId);
        
        console.log('Elementos:', { input, submitBtn, videoId: this.currentVideoId });
        
        if (!input || !submitBtn || !this.currentVideoId) {
            console.error('Elementos não encontrados');
            return;
        }
        
        const text = input.value.trim();
        console.log('Texto:', text);
        
        if (!text) {
            console.warn('Texto vazio');
            return;
        }
        
        console.log('Enviando comentário...');
        submitBtn.disabled = true;
        
        const payload = {
            video_id: parseInt(this.currentVideoId),
            comment_text: text
        };
        
        console.log('Payload:', payload);
        
        fetch('api/add_comment.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        })
        .then(response => {
            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);
            
            return response.text(); // Primeiro como texto para debug
        })
        .then(text => {
            console.log('Response text:', text);
            
            try {
                const data = JSON.parse(text);
                console.log('Parsed data:', data);
                
                if (data.success) {
                    input.value = '';
                    this.loadComments();
                    this.showToast('Comentário adicionado!', 'success');
                } else {
                    this.showToast(`Erro: ${data.message}`, 'error');
                }
            } catch (e) {
                console.error('Erro ao fazer parse do JSON:', e);
                console.error('Resposta recebida:', text);
                this.showToast('Erro na resposta do servidor', 'error');
            }
        })
        .catch(error => {
            console.error('Erro na requisição:', error);
            this.showToast('Erro de conexão', 'error');
        })
        .finally(() => {
            submitBtn.disabled = false;
        });
    }
    
    updateCommentCount() {
        // Atualizar contador no botão de comentários atual
        const commentBtn = document.querySelector(`.comment-btn[data-video-id="${this.currentVideoId}"]`);
        if (commentBtn) {
            const countElement = commentBtn.querySelector('.action-count');
            if (countElement) {
                let currentCount = parseInt(countElement.textContent.replace(/[^0-9]/g, '')) || 0;
                countElement.textContent = this.formatCount(currentCount + 1);
            }
        }
    }
    
    setupAutoResize() {
        const inputs = ['commentInput', 'commentInputMobile'];
        inputs.forEach(id => {
            const input = document.getElementById(id);
            if (input) {
                input.addEventListener('input', () => {
                    input.style.height = 'auto';
                    input.style.height = input.scrollHeight + 'px';
                });
            }
        });
    }
    
    setupSwipeGestures() {
        const modal = document.getElementById('commentsModal');
        const modalContent = modal?.querySelector('.modal-content');
        
        if (!modal || !modalContent) return;
        
        let startY = 0;
        let currentY = 0;
        let isDragging = false;
        
        modalContent.addEventListener('touchstart', (e) => {
            startY = e.touches[0].clientY;
            isDragging = true;
        }, { passive: true });
        
        modalContent.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            
            currentY = e.touches[0].clientY;
            const deltaY = currentY - startY;
            
            if (deltaY > 0) {
                modalContent.style.transform = `translateY(${deltaY}px)`;
            }
        }, { passive: true });
        
        modalContent.addEventListener('touchend', () => {
            if (!isDragging) return;
            
            const deltaY = currentY - startY;
            
            if (deltaY > 100) {
                this.closeComments();
            } else {
                modalContent.style.transform = 'translateY(0)';
            }
            
            isDragging = false;
            modalContent.style.transform = '';
        }, { passive: true });
    }
    
    formatCount(count) {
        if (count >= 1000000) {
            return (count / 1000000).toFixed(1) + 'M';
        } else if (count >= 1000) {
            return (count / 1000).toFixed(1) + 'K';
        }
        return count.toString();
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    showToast(message, type = 'info') {
        // Criar toast notification simples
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
    
    showReplyForm(commentId) {
        console.log('showReplyForm chamado para commentId:', commentId);
        
        // Debug: mostrar todos os formulários disponíveis
        const allForms = document.querySelectorAll('.reply-form');
        console.log('Todos os formulários de resposta:', allForms);
        allForms.forEach((form, index) => {
            console.log(`Formulário ${index}:`, form, 'data-comment-id:', form.dataset.commentId);
        });
        
        // Esconder outros formulários de resposta abertos
        document.querySelectorAll('.reply-form').forEach(form => {
            if (form.dataset.commentId !== commentId) {
                form.style.display = 'none';
                form.querySelector('.reply-input').value = '';
            }
        });
        
        // Mostrar formulário para este comentário
        const form = document.querySelector('.reply-form[data-comment-id="' + commentId + '"]');
        console.log('Formulário encontrado:', form);
        console.log('Seletor usado:', '.reply-form[data-comment-id="' + commentId + '"]');
        
        if (form) {
            console.log('Estilo antes:', form.style.display);
            form.style.display = 'block';
            form.style.visibility = 'visible'; // Forçar visibilidade
            console.log('Estilo depois:', form.style.display);
            
            const input = form.querySelector('.reply-input');
            if (input) {
                input.focus();
                console.log('Input focado');
            } else {
                console.error('Input não encontrado no formulário');
            }
            console.log('Formulário mostrado');
        } else {
            console.error('Formulário de resposta não encontrado para commentId:', commentId);
            console.log('Tentando encontrar por outra forma...');
            
            // Tentar encontrar o comentário pai e verificar se o formulário está lá
            const commentItem = document.querySelector(`.comment-item[data-comment-id="${commentId}"]`);
            console.log('Comentário item encontrado:', commentItem);
            
            if (commentItem) {
                const formInside = commentItem.querySelector('.reply-form');
                console.log('Formulário dentro do comentário:', formInside);
            }
        }
    }
    
    hideReplyForm(form) {
        form.style.display = 'none';
        form.querySelector('.reply-input').value = '';
    }
    
    async submitReply(parentCommentId, text, form) {
        if (!text.trim()) {
            this.showToast('Resposta não pode estar vazia', 'error');
            return;
        }
        
        const submitBtn = form.querySelector('.reply-submit-btn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';
        
        try {
            const response = await fetch('api/add_comment.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    video_id: parseInt(this.currentVideoId),
                    comment_text: text.trim(),
                    parent_comment_id: parseInt(parentCommentId)
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Adicionar resposta à lista
                this.addReplyToComment(parentCommentId, data.comment);
                this.hideReplyForm(form);
                this.showToast('Resposta enviada!', 'success');
            } else {
                this.showToast(data.message || 'Erro ao enviar resposta', 'error');
            }
        } catch (error) {
            console.error('Erro ao enviar resposta:', error);
            this.showToast('Erro de conexão', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Responder';
        }
    }
    
    addReplyToComment(parentCommentId, reply) {
        const commentItem = document.querySelector('.comment-item[data-comment-id="' + parentCommentId + '"]');
        if (!commentItem) return;
        
        let repliesContainer = commentItem.querySelector('.comment-replies[data-comment-id="' + parentCommentId + '"]');
        let toggleContainer = commentItem.querySelector('.replies-toggle-container');
        
        // Se não existe container de respostas, criar
        if (!repliesContainer) {
            // Criar botão toggle se não existe
            if (!toggleContainer) {
                toggleContainer = document.createElement('div');
                toggleContainer.className = 'replies-toggle-container';
                toggleContainer.innerHTML = '<button class="replies-toggle-btn" data-comment-id="' + parentCommentId + '" data-expanded="false">' +
                    '<i class="fas fa-chevron-down"></i>' +
                    '<span class="replies-count">Ver 1 resposta</span>' +
                    '</button>';
                    
                const replyForm = commentItem.querySelector('.reply-form');
                replyForm.parentNode.insertBefore(toggleContainer, replyForm.nextSibling);
            }
            
            // Criar container de respostas
            repliesContainer = document.createElement('div');
            repliesContainer.className = 'comment-replies';
            repliesContainer.setAttribute('data-comment-id', parentCommentId);
            repliesContainer.style.display = 'none';
            toggleContainer.parentNode.insertBefore(repliesContainer, toggleContainer.nextSibling);
        }
        
        // Adicionar nova resposta
        const replyHTML = this.createReplyHTML(reply);
        repliesContainer.insertAdjacentHTML('afterbegin', replyHTML); // Adicionar no topo
        
        // Atualizar contador no botão
        const toggleBtn = toggleContainer.querySelector('.replies-toggle-btn');
        const countSpan = toggleBtn.querySelector('.replies-count');
        
        // Contar apenas elementos de resposta reais (não incluir botões "Ver mais")
        const replyElements = repliesContainer.querySelectorAll('.reply-item, .comment-item[data-comment-id]');
        const currentCount = replyElements.length;
        const repliesText = currentCount === 1 ? 'resposta' : 'respostas';
        
        console.log('Atualizando contador de respostas:', currentCount, 'para comentário', parentCommentId);
        
        if (toggleBtn.dataset.expanded === 'true') {
            countSpan.textContent = 'Ocultar ' + currentCount + ' ' + repliesText;
        } else {
            countSpan.textContent = 'Ver ' + currentCount + ' ' + repliesText;
        }
        
        // Atualizar cache se existe
        if (this.allRepliesCache && this.allRepliesCache[parentCommentId]) {
            this.allRepliesCache[parentCommentId].push(reply);
        }
        
        // Se as respostas estão expandidas, mostrar a nova resposta com animação
        if (toggleBtn.dataset.expanded === 'true') {
            const newReply = repliesContainer.firstElementChild;
            newReply.style.opacity = '0';
            newReply.style.transform = 'translateY(-10px)';
            
            setTimeout(() => {
                newReply.style.transition = 'all 0.3s ease';
                newReply.style.opacity = '1';
                newReply.style.transform = 'translateY(0)';
            }, 50);
        }
        
        // Bind events para a nova resposta
        this.bindCommentEvents(repliesContainer);
        
        // Iniciar timer de edição se a nova resposta tem botão de editar
        const hasEditButton = repliesContainer.querySelector('.comment-edit-btn[data-time-left]');
        if (hasEditButton) {
            this.startEditTimer();
        }
    }
    
    toggleReplies(commentId, button) {
        // Evitar execução múltipla rápida
        if (button.dataset.toggling === 'true') {
            console.log('Toggle já em andamento, ignorando...');
            return;
        }
        
        // Verificar se o botão ainda existe no DOM
        if (!document.body.contains(button)) {
            console.log('Botão removido do DOM, cancelando toggle');
            return;
        }
        
        button.dataset.toggling = 'true';
        
        const repliesContainer = document.querySelector('.comment-replies[data-comment-id="' + commentId + '"]');
        const icon = button.querySelector('i');
        const text = button.querySelector('.replies-count');
        const isExpanded = button.dataset.expanded === 'true';
        
        console.log('Toggle replies - CommentId:', commentId, 'IsExpanded:', isExpanded);
        console.log('RepliesContainer found:', repliesContainer);
        console.log('Container innerHTML:', repliesContainer ? repliesContainer.innerHTML : 'null');
        console.log('Icon:', icon, 'Text:', text);
        console.log('Button expanded state:', button.dataset.expanded);
        
        if (!repliesContainer) {
            console.error('Container de respostas não encontrado para comentário:', commentId);
            button.dataset.toggling = 'false';
            return;
        }
        
        // Verificar se o container tem conteúdo
        if (!repliesContainer.innerHTML.trim() || repliesContainer.innerHTML === '') {
            console.error('Container de respostas está vazio. Recarregando...');
            // Tentar recriar as respostas do cache
            if (this.allRepliesCache && this.allRepliesCache[commentId]) {
                const replies = this.allRepliesCache[commentId];
                const maxVisible = 3;
                let repliesHTML = '';
                
                for (let i = 0; i < Math.min(maxVisible, replies.length); i++) {
                    repliesHTML += this.createReplyHTML(replies[i]);
                }
                
                if (replies.length > maxVisible) {
                    repliesHTML += '<div class="load-more-replies">';
                    repliesHTML += '<button class="load-more-replies-btn" data-comment-id="' + commentId + '" data-loaded="' + maxVisible + '" data-total="' + replies.length + '">';
                    repliesHTML += 'Ver mais ' + (replies.length - maxVisible) + ' respostas';
                    repliesHTML += '</button>';
                    repliesHTML += '</div>';
                }
                
                repliesContainer.innerHTML = repliesHTML;
                this.bindCommentEvents(repliesContainer);
                console.log('Respostas recriadas do cache');
            } else {
                console.error('Cache de respostas não encontrado');
                button.dataset.toggling = 'false';
                return;
            }
        }
        
        if (!icon || !text) {
            console.error('Elementos do botão não encontrados:', { icon, text });
            button.dataset.toggling = 'false';
            return;
        }
        
        if (isExpanded) {
            // Colapsar respostas
            repliesContainer.style.maxHeight = repliesContainer.scrollHeight + 'px';
            repliesContainer.offsetHeight; // Force reflow
            repliesContainer.style.maxHeight = '0px';
            repliesContainer.style.opacity = '0';
            
            setTimeout(() => {
                repliesContainer.style.display = 'none';
            }, 300);
            
            // Atualizar botão
            icon.className = 'fas fa-chevron-down';
            const repliesCount = text.textContent.match(/\d+/)?.[0] || '0';
            const repliesText = repliesCount === '1' ? 'resposta' : 'respostas';
            text.textContent = `Ver ${repliesCount} ${repliesText}`;
            button.dataset.expanded = 'false';
            
        } else {
            // Expandir respostas
            console.log('Expandindo respostas...');
            console.log('Respostas no cache:', this.allRepliesCache ? this.allRepliesCache[commentId] : 'sem cache');
            
            repliesContainer.style.display = 'block';
            repliesContainer.style.maxHeight = '0px';
            repliesContainer.style.opacity = '0';
            
            // Força o cálculo da altura
            const height = repliesContainer.scrollHeight;
            console.log('Altura calculada:', height);
            
            repliesContainer.style.maxHeight = height + 'px';
            repliesContainer.style.opacity = '1';
            
            setTimeout(() => {
                repliesContainer.style.maxHeight = 'none';
            }, 300);
            
            // Atualizar botão
            icon.className = 'fas fa-chevron-up';
            const repliesCount = text.textContent.match(/\d+/)?.[0] || '0';
            const repliesText = repliesCount === '1' ? 'resposta' : 'respostas';
            text.textContent = `Ocultar ${repliesCount} ${repliesText}`;
            button.dataset.expanded = 'true';
        }
        
        // Liberar o lock após a animação
        setTimeout(() => {
            button.dataset.toggling = 'false';
        }, 350);
    }
    
    loadMoreReplies(commentId, button) {
        const repliesContainer = document.querySelector('.comment-replies[data-comment-id="' + commentId + '"]');
        if (!repliesContainer) return;
        
        const loaded = parseInt(button.dataset.loaded);
        const total = parseInt(button.dataset.total);
        const remaining = total - loaded;
        const toLoad = Math.min(5, remaining); // Carregar mais 5 por vez
        
        console.log('Carregando mais respostas:', { commentId, loaded, total, toLoad });
        
        // Obter todas as respostas do cache em memória
        if (!this.allRepliesCache || !this.allRepliesCache[commentId]) {
            console.error('Cache de respostas não encontrado para comentário:', commentId);
            return;
        }
        
        const allReplies = this.allRepliesCache[commentId];
        console.log('Respostas no cache:', allReplies.length);
        
        // Mostrar loading
        button.textContent = 'Carregando...';
        button.disabled = true;
        
        // Simular um pequeno delay para feedback visual
        setTimeout(() => {
            // Carregar as próximas respostas
            const loadMoreContainer = button.closest('.load-more-replies');
            
            if (!loadMoreContainer) {
                console.error('Container "Ver mais" não encontrado');
                return;
            }
            
            for (let i = loaded; i < loaded + toLoad && i < total; i++) {
                const replyHTML = this.createReplyHTML(allReplies[i]);
                
                // Inserir antes do container "Ver mais"
                loadMoreContainer.insertAdjacentHTML('beforebegin', replyHTML);
            }
            
            const newLoaded = loaded + toLoad;
            button.dataset.loaded = newLoaded;
            
            if (newLoaded >= total) {
                // Todas as respostas carregadas
                console.log('Todas as respostas carregadas, removendo botão');
                button.remove();
            } else {
                // Ainda há mais respostas
                const stillRemaining = total - newLoaded;
                button.textContent = 'Ver mais ' + stillRemaining + ' respostas';
                button.disabled = false;
                console.log(`Carregadas ${toLoad} respostas. Restam ${stillRemaining}`);
            }
            
            // Bind events para as novas respostas carregadas
            this.bindCommentEvents(repliesContainer);
        }, 300);
    }

    // Funções para edição de comentários
    startEditComment(commentId) {
        console.log('Iniciando edição do comentário:', commentId);
        
        const commentItem = document.querySelector(`[data-comment-id="${commentId}"]`);
        if (!commentItem) {
            console.error('Comentário não encontrado:', commentId);
            return;
        }
        
        // Verificar se já está em modo de edição
        if (commentItem.classList.contains('editing')) {
            console.log('Comentário já está em modo de edição');
            return;
        }
        
        // Limpar outros comentários sendo editados
        this.clearAllEditModes();
        
        // Marcar como sendo editado
        commentItem.classList.add('editing');
        
        const textElement = commentItem.querySelector('.comment-text');
        const actionsElement = commentItem.querySelector('.comment-actions');
        
        if (!textElement || !actionsElement) {
            console.error('Elementos do comentário não encontrados');
            return;
        }
        
        // Salvar texto original
        const originalText = textElement.textContent.trim();
        textElement.dataset.originalText = originalText;
        
        // Criar textarea para edição
        const textarea = document.createElement('textarea');
        textarea.className = 'edit-comment-textarea';
        textarea.value = originalText;
        textarea.maxLength = 500;
        textarea.rows = 3;
        
        // Criar botões de ação
        const editActions = document.createElement('div');
        editActions.className = 'edit-comment-actions';
        editActions.innerHTML = `
            <button class="edit-cancel-btn" data-comment-id="${commentId}">
                <i class="fas fa-times"></i> Cancelar
            </button>
            <button class="edit-save-btn" data-comment-id="${commentId}">
                <i class="fas fa-check"></i> Salvar
            </button>
        `;
        
        // Substituir texto por textarea
        textElement.style.display = 'none';
        textElement.parentNode.insertBefore(textarea, textElement.nextSibling);
        
        // Substituir ações normais por ações de edição
        actionsElement.style.display = 'none';
        actionsElement.parentNode.insertBefore(editActions, actionsElement.nextSibling);
        
        // Focar no textarea
        textarea.focus();
        textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        
        // Adicionar event listeners para os botões de edição
        this.bindEditEvents(commentId);
    }
    
    bindEditEvents(commentId) {
        const commentItem = document.querySelector(`[data-comment-id="${commentId}"]`);
        if (!commentItem) return;
        
        // Botão Cancelar
        const cancelBtn = commentItem.querySelector('.edit-cancel-btn');
        if (cancelBtn && !cancelBtn.dataset.bound) {
            cancelBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.cancelEditComment(commentId);
            });
            cancelBtn.dataset.bound = 'true';
        }
        
        // Botão Salvar
        const saveBtn = commentItem.querySelector('.edit-save-btn');
        if (saveBtn && !saveBtn.dataset.bound) {
            saveBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.saveEditComment(commentId);
            });
            saveBtn.dataset.bound = 'true';
        }
        
        // Esc para cancelar
        const textarea = commentItem.querySelector('.edit-comment-textarea');
        if (textarea) {
            textarea.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    this.cancelEditComment(commentId);
                }
            });
        }
    }
    
    clearAllEditModes() {
        // Encontrar todos os comentários em modo de edição
        const editingComments = document.querySelectorAll('.comment-item.editing, .reply-item.editing');
        
        editingComments.forEach(item => {
            const commentId = item.dataset.commentId;
            if (commentId) {
                this.cancelEditComment(commentId);
            }
        });
    }
    
    cancelEditComment(commentId) {
        console.log('Cancelando edição do comentário:', commentId);
        
        const commentItem = document.querySelector(`[data-comment-id="${commentId}"]`);
        if (!commentItem) return;
        
        const textElement = commentItem.querySelector('.comment-text');
        const actionsElement = commentItem.querySelector('.comment-actions');
        const textarea = commentItem.querySelector('.edit-comment-textarea');
        const editActions = commentItem.querySelector('.edit-comment-actions');
        
        // Remover elementos de edição
        if (textarea) textarea.remove();
        if (editActions) editActions.remove();
        
        // Restaurar elementos originais
        if (textElement) textElement.style.display = '';
        if (actionsElement) actionsElement.style.display = '';
        
        // Remover classe de edição
        commentItem.classList.remove('editing');
    }
    
    async saveEditComment(commentId) {
        console.log('Salvando edição do comentário:', commentId);
        
        const commentItem = document.querySelector(`[data-comment-id="${commentId}"]`);
        if (!commentItem) return;
        
        const textarea = commentItem.querySelector('.edit-comment-textarea');
        const textElement = commentItem.querySelector('.comment-text');
        const saveBtn = commentItem.querySelector('.edit-save-btn');
        
        if (!textarea || !textElement) {
            console.error('Elementos necessários não encontrados');
            return;
        }
        
        const newText = textarea.value.trim();
        const originalText = textElement.dataset.originalText;
        
        // Validar texto
        if (newText.length < 1 || newText.length > 500) {
            alert('O comentário deve ter entre 1 e 500 caracteres.');
            return;
        }
        
        // Se não houve mudança, apenas cancelar
        if (newText === originalText) {
            this.cancelEditComment(commentId);
            return;
        }
        
        // Desabilitar botão e mostrar loading
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
        }
        
        try {
            const response = await fetch('api/edit_comment.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    comment_id: commentId,
                    comment_text: newText
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Atualizar texto no DOM
                textElement.textContent = newText;
                
                // Adicionar indicação de edição se houver updated_at
                if (data.comment.updated_at) {
                    const timeElement = commentItem.querySelector('.comment-time');
                    if (timeElement) {
                        timeElement.innerHTML = data.comment.time_ago + ' <span class="edited-indicator">(editado)</span>';
                    }
                }
                
                // Restaurar visualização normal
                this.cancelEditComment(commentId);
                
                console.log('Comentário atualizado com sucesso');
            } else {
                alert(data.message || 'Erro ao salvar comentário');
                
                // Reabilitar botão
                if (saveBtn) {
                    saveBtn.disabled = false;
                    saveBtn.innerHTML = '<i class="fas fa-check"></i> Salvar';
                }
            }
        } catch (error) {
            console.error('Erro ao salvar comentário:', error);
            alert('Erro de conexão. Tente novamente.');
            
            // Reabilitar botão
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = '<i class="fas fa-check"></i> Salvar';
            }
        }
    }

    // Função para iniciar o timer de edição
    startEditTimer() {
        // Limpar timer anterior se existir
        if (this.editTimer) {
            clearInterval(this.editTimer);
        }

        this.editTimer = setInterval(() => {
            this.updateEditButtons();
        }, 1000); // Atualizar a cada segundo
    }

    // Função para atualizar botões de edição
    updateEditButtons() {
        const editButtons = document.querySelectorAll('.comment-edit-btn[data-time-left]');
        
        editButtons.forEach(button => {
            let timeLeft = parseInt(button.dataset.timeLeft);
            
            if (timeLeft <= 0) {
                // Tempo expirado - remover botão
                button.remove();
                return;
            }
            
            // Decrementar tempo
            timeLeft--;
            button.dataset.timeLeft = timeLeft;
            
            // Atualizar visual se está expirando
            if (timeLeft <= 30) {
                button.classList.add('expiring');
                // Atualizar texto do botão para mostrar countdown
                const icon = button.querySelector('i');
                button.innerHTML = '';
                button.appendChild(icon);
                button.innerHTML += ' Editar (' + timeLeft + 's)';
            }
        });
    }

    // Parar timer quando não houver mais botões de edição
    stopEditTimer() {
        if (this.editTimer) {
            clearInterval(this.editTimer);
            this.editTimer = null;
        }
    }
}

// Event delegation removido - agora está no bindCommentEvents

// Função global para forçar refresh dos comentários (chamada após likes do feed)
function refreshCommentsIfOpen() {
    if (window.commentsSystem && window.commentsSystem.currentVideoId) {
        console.log('Refresh forçado dos comentários após interação no feed');
        setTimeout(() => {
            window.commentsSystem.loadComments();
        }, 200);
    }
}

// Inicializar sistema de comentários
console.log('Script comments.js carregado');

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM carregado, aguardando inicialização...');
    
    setTimeout(() => {
        try {
            console.log('Inicializando sistema de comentários...');
            window.commentsSystem = new CommentsSystem();
            console.log('Sistema de comentários pronto!');
        } catch (error) {
            console.error('Erro ao inicializar sistema de comentários:', error);
        }
    }, 1000);
});

// Estilos movidos para comments.css