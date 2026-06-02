<?php
/**
 * Script para atualizar a estrutura da tabela comments
 * Adiciona a coluna parent_comment_id para suporte a respostas de comentários
 */

require_once 'includes/config.php';

echo "Iniciando atualização da base de dados...\n";

try {
    // Verificar se a coluna parent_comment_id já existe
    $stmt = $pdo->query("SHOW COLUMNS FROM comments LIKE 'parent_comment_id'");
    $column_exists = $stmt->rowCount() > 0;
    
    if ($column_exists) {
        echo "✓ A coluna parent_comment_id já existe na tabela comments.\n";
    } else {
        echo "Adicionando coluna parent_comment_id à tabela comments...\n";
        
        // Adicionar a coluna parent_comment_id
        $pdo->exec("ALTER TABLE comments ADD COLUMN parent_comment_id INT NULL AFTER comment_text");
        
        // Adicionar a chave estrangeira
        $pdo->exec("ALTER TABLE comments ADD CONSTRAINT fk_parent_comment 
                   FOREIGN KEY (parent_comment_id) REFERENCES comments(id) ON DELETE CASCADE");
        
        // Adicionar índice para melhor performance
        $pdo->exec("ALTER TABLE comments ADD INDEX idx_parent_comment (parent_comment_id)");
        
        echo "✓ Coluna parent_comment_id adicionada com sucesso!\n";
    }
    
    // Verificar a estrutura atual da tabela
    echo "\nEstrutura atual da tabela comments:\n";
    $stmt = $pdo->query("DESCRIBE comments");
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo "- {$row['Field']}: {$row['Type']} " . 
             ($row['Null'] == 'YES' ? 'NULL' : 'NOT NULL') . 
             ($row['Key'] ? " ({$row['Key']})" : '') . "\n";
    }
    
    echo "\n✓ Atualização da base de dados concluída com sucesso!\n";
    echo "Agora você pode usar a funcionalidade de comentários aninhados.\n";
    
} catch (PDOException $e) {
    echo "✗ Erro ao atualizar a base de dados: " . $e->getMessage() . "\n";
    echo "Detalhes do erro: " . $e->getTraceAsString() . "\n";
}