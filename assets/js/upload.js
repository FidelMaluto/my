// JavaScript para upload de vídeos - Versão Simples e Funcional
document.addEventListener('DOMContentLoaded', function() {
    console.log('Upload.js iniciando...');
    
    const fileDropArea = document.getElementById('fileDropArea');
    const videoInput = document.getElementById('videoInput');
    const fileInfo = document.getElementById('fileInfo');
    const videoPreview = document.getElementById('videoPreview');
    const uploadForm = document.getElementById('uploadForm');
    const uploadProgress = document.getElementById('uploadProgress');
    const submitBtn = document.getElementById('submitBtn');
    
    if (!fileDropArea || !videoInput || !fileInfo || !videoPreview) {
        console.error('Elementos não encontrados!');
        return;
    }
    
    console.log('Elementos encontrados com sucesso!');
    
    // Contadores de caracteres
    const titleInput = document.getElementById('title');
    const titleCount = document.getElementById('titleCount');
    const descTextarea = document.getElementById('description');
    const descCount = document.getElementById('descCount');
    
    if (titleInput && titleCount) {
        titleInput.addEventListener('input', function() {
            titleCount.textContent = this.value.length;
        });
    }
    
    if (descTextarea && descCount) {
        descTextarea.addEventListener('input', function() {
            descCount.textContent = this.value.length;
        });
    }
    
    // Sistema de clique simples e direto
    fileDropArea.addEventListener('click', function() {
        console.log('Clique na área - abrindo seletor');
        videoInput.click();
    });
    
    // Drag and Drop básico
    fileDropArea.addEventListener('dragover', function(e) {
        e.preventDefault();
        fileDropArea.classList.add('dragover');
    });
    
    fileDropArea.addEventListener('dragleave', function(e) {
        e.preventDefault();
        fileDropArea.classList.remove('dragover');
    });
    
    fileDropArea.addEventListener('drop', function(e) {
        e.preventDefault();
        fileDropArea.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            processFile(files[0]);
        }
    });
    
    // Quando arquivo é selecionado
    videoInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            console.log('Arquivo selecionado:', file.name);
            processFile(file);
        }
    });
    
    // Envio do formulário
    uploadForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        if (!videoInput.files[0]) {
            alert('Por favor, selecione um vídeo.');
            return;
        }
        
        const titleInput = document.getElementById('title');
        if (!titleInput.value.trim()) {
            alert('Título é obrigatório.');
            titleInput.focus();
            return;
        }
        
        // Mostrar progresso e enviar
        showProgress();
        setTimeout(() => {
            uploadForm.submit();
        }, 1000);
    });
});

// Função para processar arquivo selecionado
function processFile(file) {
    console.log('Processando arquivo:', file.name);
    
    // Validações básicas
    const allowedTypes = ['mp4', 'avi', 'mov', 'wmv', 'webm', 'mkv'];
    const fileExtension = file.name.split('.').pop().toLowerCase();
    
    if (!allowedTypes.includes(fileExtension)) {
        alert('Tipo de arquivo não suportado. Use: ' + allowedTypes.join(', '));
        return;
    }
    
    if (file.size > 100 * 1024 * 1024) { // 100MB
        alert('Arquivo muito grande. Máximo: 100MB');
        return;
    }
    
    // Mostrar informações do arquivo
    showFileInfo(file);
    
    // Criar preview
    createPreview(file);
    
    // Auto-preencher título se vazio
    const titleInput = document.getElementById('title');
    const titleCount = document.getElementById('titleCount');
    
    if (titleInput && !titleInput.value) {
        titleInput.value = file.name.replace(/\.[^/.]+$/, "");
        if (titleCount) titleCount.textContent = titleInput.value.length;
    }
}

// Mostrar informações do arquivo
function showFileInfo(file) {
    const fileInfo = document.getElementById('fileInfo');
    const fileDropArea = document.getElementById('fileDropArea');
    
    if (fileInfo && fileDropArea) {
        fileInfo.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px; padding: 15px; background: rgba(16, 185, 129, 0.1); border-radius: 8px; margin: 10px 0;">
                <i class="fas fa-file-video" style="color: #10b981; font-size: 1.2rem;"></i>
                <div style="flex: 1;">
                    <div style="font-weight: 600; margin-bottom: 5px;">${file.name}</div>
                    <div style="color: #94a3b8; font-size: 0.9rem;">${formatFileSize(file.size)}</div>
                </div>
                <button type="button" onclick="removeFile()" style="background: #ef4444; color: white; border: none; border-radius: 4px; padding: 8px 12px; cursor: pointer;">
                    <i class="fas fa-times"></i> Remover
                </button>
            </div>
        `;
        
        fileInfo.style.display = 'block';
        fileDropArea.style.display = 'none';
    }
}

// Criar preview do vídeo
function createPreview(file) {
    const videoPreview = document.getElementById('videoPreview');
    
    if (videoPreview) {
        const video = videoPreview.querySelector('video');
        if (video) {
            const url = URL.createObjectURL(file);
            video.src = url;
            videoPreview.style.display = 'block';
        }
    }
}

// Remover arquivo
function removeFile() {
    const videoInput = document.getElementById('videoInput');
    const fileInfo = document.getElementById('fileInfo');
    const videoPreview = document.getElementById('videoPreview');
    const fileDropArea = document.getElementById('fileDropArea');
    
    if (videoInput) videoInput.value = '';
    if (fileInfo) fileInfo.style.display = 'none';
    if (videoPreview) videoPreview.style.display = 'none';
    if (fileDropArea) fileDropArea.style.display = 'block';
    
    console.log('Arquivo removido');
}

// Mostrar progresso de upload
function showProgress() {
    const uploadProgress = document.getElementById('uploadProgress');
    const submitBtn = document.getElementById('submitBtn');
    
    if (uploadProgress) {
        uploadProgress.style.display = 'block';
        uploadProgress.innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <i class="fas fa-spinner fa-spin" style="font-size: 2rem; color: #3b82f6; margin-bottom: 10px;"></i>
                <div style="font-weight: 600;">Enviando vídeo...</div>
                <div style="color: #94a3b8; font-size: 0.9rem;">Por favor, aguarde...</div>
            </div>
        `;
    }
    
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
    }
}

// Formatar tamanho do arquivo
function formatFileSize(bytes) {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
}