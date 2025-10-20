<?php
// NO añadas espacios antes de <?php
require_once 'config.php';

// Permitir CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Manejar preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Verificar método POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['error' => 'Solo se permite método POST'], 405);
}

// Obtener datos JSON
$input = json_decode(file_get_contents('php://input'), true);
if ($input === null) {
    jsonResponse(['error' => 'JSON inválido'], 400);
}

$action = $input['action'] ?? '';

try {
    $db = getDB();

    switch ($action) {
        case 'login':
            // Validar campos
            if (empty($input['username']) || empty($input['password'])) {
                jsonResponse(['error' => 'Usuario y contraseña requeridos'], 400);
            }

            $username = sanitizeInput($input['username']);
            $password = $input['password'];

            // Buscar usuario
            $stmt = $db->prepare("
                SELECT id, nombre_usuario, email, password, nombre_completo 
                FROM usuarios 
                WHERE (nombre_usuario = ? OR email = ?) AND activo = 1
            ");
            $stmt->execute([$username, $username]);
            $user = $stmt->fetch();

            if ($user && verifyPassword($password, $user['password'])) {
                // Login exitoso
                $_SESSION['user_id'] = $user['id'];
                $_SESSION['username'] = $user['nombre_usuario'];
                $_SESSION['email'] = $user['email'];
                $_SESSION['nombre_completo'] = $user['nombre_completo'];
                $_SESSION['login_time'] = time();

                jsonResponse([
                    'success' => true,
                    'message' => 'Login exitoso',
                    'user' => [
                        'id' => $user['id'],
                        'username' => $user['nombre_usuario'],
                        'email' => $user['email'],
                        'nombre_completo' => $user['nombre_completo']
                    ]
                ]);
            } else {
                jsonResponse([
                    'success' => false,
                    'message' => 'Credenciales incorrectas'
                ], 401);
            }
            break;

        case 'logout':
            session_destroy();
            jsonResponse([
                'success' => true,
                'message' => 'Sesión cerrada correctamente'
            ]);
            break;

        case 'check_session':
            if (isset($_SESSION['user_id'])) {
                // Verificar si la sesión ha expirado
                if (time() - $_SESSION['login_time'] > SESSION_LIFETIME) {
                    session_destroy();
                    jsonResponse(['logged_in' => false]);
                }

                // Obtener datos del usuario
                $stmt = $db->prepare("
                    SELECT id, nombre_usuario, email, nombre_completo 
                    FROM usuarios 
                    WHERE id = ? AND activo = 1
                ");
                $stmt->execute([$_SESSION['user_id']]);
                $user = $stmt->fetch();

                if ($user) {
                    jsonResponse([
                        'logged_in' => true,
                        'user' => $user
                    ]);
                } else {
                    session_destroy();
                    jsonResponse(['logged_in' => false]);
                }
            } else {
                jsonResponse(['logged_in' => false]);
            }
            break;

        case 'register':
            // Validar campos requeridos
            $required = ['username', 'email', 'password', 'nombre_completo'];
            foreach ($required as $field) {
                if (empty($input[$field])) {
                    jsonResponse(['error' => "El campo {$field} es requerido"], 400);
                }
            }

            $username = sanitizeInput($input['username']);
            $email = sanitizeInput($input['email']);
            $password = $input['password'];
            $nombre_completo = sanitizeInput($input['nombre_completo']);

            // Validaciones
            if (strlen($username) < 3) {
                jsonResponse(['error' => 'El usuario debe tener al menos 3 caracteres'], 400);
            }

            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                jsonResponse(['error' => 'Email inválido'], 400);
            }

            if (strlen($password) < 6) {
                jsonResponse(['error' => 'La contraseña debe tener al menos 6 caracteres'], 400);
            }

            // Verificar si existe
            $stmt = $db->prepare("SELECT id FROM usuarios WHERE nombre_usuario = ? OR email = ?");
            $stmt->execute([$username, $email]);

            if ($stmt->fetch()) {
                jsonResponse(['error' => 'El usuario o email ya existe'], 409);
            }

            // Crear usuario
            $hashedPassword = hashPassword($password);
            $stmt = $db->prepare("
                INSERT INTO usuarios (nombre_usuario, email, password, nombre_completo)
                VALUES (?, ?, ?, ?)
            ");

            if ($stmt->execute([$username, $email, $hashedPassword, $nombre_completo])) {
                jsonResponse([
                    'success' => true,
                    'message' => 'Usuario registrado exitosamente',
                    'user_id' => $db->lastInsertId()
                ]);
            } else {
                jsonResponse(['error' => 'Error al registrar usuario'], 500);
            }
            break;

        default:
            jsonResponse(['error' => 'Acción no válida'], 400);
    }
} catch (Exception $e) {
    jsonResponse([
        'error' => 'Error del servidor: ' . $e->getMessage()
    ], 500);
}
?>
