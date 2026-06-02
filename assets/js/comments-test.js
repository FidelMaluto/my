// Teste simples para comentários
console.log('Script de comentários carregado!');

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM carregado - testando comentários');
    
    // Aguardar um pouco e testar
    setTimeout(function() {
        const commentBtns = document.querySelectorAll('.comment-btn');
        console.log('Botões encontrados:', commentBtns.length);
        
        commentBtns.forEach(function(btn, index) {
            console.log('Configurando botão', index, 'videoId:', btn.dataset.videoId);
            
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                console.log('BOTÃO CLICADO! Video ID:', btn.dataset.videoId);
                alert('Botão de comentários clicado! Video: ' + btn.dataset.videoId);
            });
        });
        
        console.log('Todos os botões configurados!');
    }, 1000);
});