<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Debug MyTube</title>
    <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        .debug-section { margin: 20px 0; padding: 15px; border: 1px solid #ccc; border-radius: 5px; }
        .success { background: #d4edda; border-color: #c3e6cb; }
        .error { background: #f8d7da; border-color: #f5c6cb; }
        .info { background: #d1ecf1; border-color: #bee5eb; }
    </style>
</head>
<body>
    <h1>Debug MyTube - Sistema</h1>

    <div class="debug-section info">
        <h3>1. Verificar Sessão</h3>
        <?php
        session_start();
        require_once 'includes/config.php';
        
        echo "<p><strong>Sessão ativa:</strong> " . (session_id() ? "Sim" : "Não") . "</p>";
        echo "<p><strong>Usuário logado:</strong> " . (isset($_SESSION['user_id']) ? "Sim (ID: " . $_SESSION['user_id'] . ")" : "Não") . "</p>";
        
        if (isset($_SESSION['user_id'])) {
            echo "<p><strong>Username:</strong> " . ($_SESSION['username'] ?? 'N/A') . "</p>";
            echo "<p><strong>Email:</strong> " . ($_SESSION['email'] ?? 'N/A') . "</p>";
        }
        ?>
    </div>

    <div class="debug-section info">
        <h3>2. Verificar Banco de Dados</h3>
        <?php
        try {
            $stmt = $pdo->query("SELECT COUNT(*) as total FROM videos");
            $result = $stmt->fetch();
            echo "<p class='success'><strong>Conexão DB:</strong> OK</p>";
            echo "<p><strong>Total de vídeos:</strong> " . $result['total'] . "</p>";
            
            $stmt = $pdo->query("SELECT COUNT(*) as total FROM users");
            $result = $stmt->fetch();
            echo "<p><strong>Total de usuários:</strong> " . $result['total'] . "</p>";
        } catch (Exception $e) {
            echo "<p class='error'><strong>Erro DB:</strong> " . $e->getMessage() . "</p>";
        }
        ?>
    </div>

    <div class="debug-section info">
        <h3>3. Verificar Arquivos</h3>
        <?php
        $files = [
            'api/get_feed.php',
            'assets/js/feed-ajax.js',
            'assets/js/feed.js',
            'assets/css/feed.css'
        ];
        
        foreach ($files as $file) {
            $exists = file_exists($file);
            echo "<p " . ($exists ? "class='success'" : "class='error'") . "><strong>$file:</strong> " . ($exists ? "Existe" : "Não encontrado") . "</p>";
        }
        ?>
    </div>

    <div class="debug-section info">
        <h3>4. Testar API</h3>
        <button onclick="testAPI()">Testar API Feed</button>
        <div id="apiResult"></div>
    </div>

    <div class="debug-section info">
        <h3>5. Testar JavaScript</h3>
        <button onclick="testJS()">Testar FeedManager</button>
        <div id="jsResult"></div>
    </div>

    <script>
        async function testAPI() {
            const result = document.getElementById('apiResult');
            result.innerHTML = '<p>Testando...</p>';
            
            try {
                const response = await fetch('api/get_feed.php');
                const data = await response.json();
                
                result.innerHTML = `
                    <p><strong>Status:</strong> ${response.status}</p>
                    <p><strong>Success:</strong> ${data.success}</p>
                    <p><strong>Message:</strong> ${data.message || 'N/A'}</p>
                    <p><strong>Videos:</strong> ${data.videos ? data.videos.length : 0}</p>
                    <pre>${JSON.stringify(data, null, 2)}</pre>
                `;
            } catch (error) {
                result.innerHTML = `<p class="error"><strong>Erro:</strong> ${error.message}</p>`;
            }
        }
        
        function testJS() {
            const result = document.getElementById('jsResult');
            
            try {
                // Verificar se FeedManager existe
                if (typeof FeedManager !== 'undefined') {
                    result.innerHTML = '<p class="success">FeedManager encontrado</p>';
                    
                    // Verificar containers
                    const container = document.getElementById('videoContainer');
                    result.innerHTML += container ? 
                        '<p class="success">Container videoContainer encontrado</p>' : 
                        '<p class="error">Container videoContainer NÃO encontrado</p>';
                    
                } else {
                    result.innerHTML = '<p class="error">FeedManager NÃO encontrado</p>';
                }
            } catch (error) {
                result.innerHTML = `<p class="error">Erro JS: ${error.message}</p>`;
            }
        }
    </script>
    
    <!-- Container de teste -->
    <div id="videoContainer"></div>
    
    <!-- Incluir scripts para teste -->
    <script src="assets/js/feed-ajax.js"></script>
</body>
</html>