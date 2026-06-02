<?php
require_once 'includes/config.php';

// Só permite logout se estiver logado
if (!isLoggedIn()) {
    redirect('login.php');
}

// Destruir sessão
session_unset();
session_destroy();

// Redirecionar para login
redirect('login.php');
?>