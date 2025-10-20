<?php
// Configuración de Base de Datos para C&C Sábanas
// NO añadas espacios antes de <?php

// Configuración de errores
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Configuración de la base de datos
define('DB_HOST', 'localhost');
define('DB_NAME', 'sabanas_cc');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

// Función para obtener conexión
function getDB()
{
    static $pdo = null;

    if ($pdo === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            ];

            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            http_response_code(500);
            header('Content-Type: application/json');
            echo json_encode(['error' => 'Error de conexión: ' . $e->getMessage()]);
            exit;
        }
    }

    return $pdo;
}

// Función para sanitizar datos
function sanitizeInput($data)
{
    $data = trim($data);
    $data = stripslashes($data);
    $data = htmlspecialchars($data, ENT_QUOTES, 'UTF-8');
    return $data;
}

// Función para hash de contraseña
function hashPassword($password)
{
    return password_hash($password, PASSWORD_BCRYPT);
}

// Función para verificar contraseña
function verifyPassword($password, $hash)
{
    return password_verify($password, $hash);
}

// Función para respuesta JSON
function jsonResponse($data, $status = 200)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Configurar zona horaria
date_default_timezone_set('America/Bogota');

// Iniciar sesión si no está iniciada
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Constantes
define('SESSION_LIFETIME', 3600);
define('MAX_LOGIN_ATTEMPTS', 3);
define('LOGIN_TIMEOUT', 300);
?>