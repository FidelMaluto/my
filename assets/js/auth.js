// Funções para alternar entre login e cadastro
function showLogin() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabs = document.querySelectorAll('.tab-btn');
    
    // Alternar formulários
    loginForm.classList.add('active');
    registerForm.classList.remove('active');
    
    // Alternar abas
    tabs[0].classList.add('active');
    tabs[1].classList.remove('active');
}

function showRegister() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabs = document.querySelectorAll('.tab-btn');
    
    // Alternar formulários
    loginForm.classList.remove('active');
    registerForm.classList.add('active');
    
    // Alternar abas
    tabs[0].classList.remove('active');
    tabs[1].classList.add('active');
}

// Validação em tempo real
document.addEventListener('DOMContentLoaded', function() {
    const forms = document.querySelectorAll('.auth-form');
    
    forms.forEach(form => {
        const inputs = form.querySelectorAll('input');
        const submitBtn = form.querySelector('button[type="submit"]');
        
        // Adicionar efeito de loading no submit
        form.addEventListener('submit', function(e) {
            // Validação básica antes de permitir o envio
            const requiredInputs = form.querySelectorAll('input[required]');
            let isValid = true;
            
            requiredInputs.forEach(input => {
                if (input.value.trim() === '') {
                    isValid = false;
                }
            });
            
            if (!isValid) {
                e.preventDefault();
                alert('Por favor, preencha todos os campos obrigatórios.');
                return;
            }
            
            // Efeito visual de loading
            submitBtn.classList.add('loading');
            
            // Guardar o texto original
            if (!submitBtn.dataset.originalText) {
                submitBtn.dataset.originalText = submitBtn.textContent;
            }
            
            submitBtn.textContent = 'Processando...';
            
            // Não desabilitar o botão para permitir o envio do formulário
            // O reset será feito apenas se houver erro (página recarregar)
            setTimeout(() => {
                if (document.contains(submitBtn)) {
                    submitBtn.classList.remove('loading');
                    submitBtn.textContent = submitBtn.dataset.originalText;
                }
            }, 3000);
        });
        
        // Validação dos campos
        inputs.forEach(input => {
            input.addEventListener('input', function() {
                validateField(input);
            });
            
            input.addEventListener('blur', function() {
                validateField(input);
            });
        });
    });
    
    // Verificar se há parâmetros na URL (ex: ?register=1)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('register') === '1') {
        showRegister();
    }
});

function validateField(field) {
    const value = field.value.trim();
    const type = field.type;
    const name = field.name;
    
    // Remover classes de validação anteriores
    field.classList.remove('valid', 'invalid');
    
    // Validações específicas
    let isValid = true;
    
    if (name === 'reg_username') {
        isValid = value.length >= 3 && /^[a-zA-Z0-9_]+$/.test(value);
    } else if (name === 'reg_email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        isValid = emailRegex.test(value);
    } else if (name === 'reg_password') {
        isValid = value.length >= 6;
    } else if (name === 'reg_confirm_password') {
        const passwordField = document.querySelector('input[name="reg_password"]');
        isValid = value === passwordField.value && value.length >= 6;
    } else if (type === 'email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        isValid = emailRegex.test(value);
    }
    
    // Aplicar classe de validação
    if (value.length > 0) {
        field.classList.add(isValid ? 'valid' : 'invalid');
    }
}

// Animação suave para mudança de altura do card
function adjustCardHeight() {
    const card = document.querySelector('.auth-card');
    const activeForm = document.querySelector('.auth-form.active');
    
    if (activeForm) {
        const height = activeForm.scrollHeight;
        card.style.minHeight = height + 'px';
    }
}

// Efeitos visuais adicionais
document.addEventListener('DOMContentLoaded', function() {
    // Efeito parallax no fundo
    document.addEventListener('mousemove', function(e) {
        const mouseX = e.clientX / window.innerWidth;
        const mouseY = e.clientY / window.innerHeight;
        
        const card = document.querySelector('.auth-card');
        if (card) {
            const rotateX = (mouseY - 0.5) * 10;
            const rotateY = (mouseX - 0.5) * -10;
            
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        }
    });
    
    // Reset da rotação quando o mouse sai da tela
    document.addEventListener('mouseleave', function() {
        const card = document.querySelector('.auth-card');
        if (card) {
            card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
        }
    });
    
    // Efeito de digitação no placeholder
    const inputs = document.querySelectorAll('input');
    inputs.forEach(input => {
        const originalPlaceholder = input.placeholder;
        
        input.addEventListener('focus', function() {
            this.placeholder = '';
            typeEffect(this, originalPlaceholder);
        });
        
        input.addEventListener('blur', function() {
            if (this.value === '') {
                this.placeholder = originalPlaceholder;
            }
        });
    });
});

function typeEffect(element, text) {
    let i = 0;
    const speed = 50;
    
    function type() {
        if (i < text.length && document.activeElement === element) {
            element.placeholder += text.charAt(i);
            i++;
            setTimeout(type, speed);
        }
    }
    
    setTimeout(type, 200);
}

// Detecção de dispositivo móvel
function isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

// Ajustes específicos para mobile
if (isMobile()) {
    document.body.classList.add('mobile');
    
    // Evitar zoom no iOS quando o input é focado
    const inputs = document.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            if (parseFloat(getComputedStyle(input).fontSize) < 16) {
                input.style.fontSize = '16px';
            }
        });
    });
}

// Funcionalidade de mostrar/ocultar senha
function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const type = field.getAttribute('type') === 'password' ? 'text' : 'password';
    field.setAttribute('type', type);
}

// Feedback visual melhorado
function showMessage(message, type = 'info') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message message-${type}`;
    messageDiv.textContent = message;
    
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 16px 24px;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        z-index: 9999;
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
            document.body.removeChild(messageDiv);
        }, 300);
    }, 3000);
}