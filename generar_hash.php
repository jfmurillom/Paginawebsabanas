<?php
// Generar hash para la contraseña
$password = 'password123';
$hash = password_hash($password, PASSWORD_BCRYPT);

echo "<h1>🔐 Hash Generado</h1>";
echo "<p>Copia este hash completo:</p>";
echo "<textarea style='width: 100%; height: 100px; font-family: monospace;'>{$hash}</textarea>";
echo "<br><br>";
echo "<p><strong>Contraseña original:</strong> {$password}</p>";
?>