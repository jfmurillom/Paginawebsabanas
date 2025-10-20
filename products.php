<?php
// NO añadas espacios antes de <?php
require_once 'config.php';

// Permitir CORS para desarrollo
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Manejar preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Obtener acción
$action = '';
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $action = $_GET['action'] ?? 'list';
} else if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $action = $input['action'] ?? 'list';
}

try {
    $db = getDB();

    switch ($action) {
        case 'list':
            // Obtener todos los productos
            $sql = "SELECT 
                        id,
                        nombre,
                        descripcion,
                        marca,
                        tamaño as tamano,
                        material,
                        color,
                        precio,
                        precio_descuento,
                        CASE 
                            WHEN precio_descuento IS NOT NULL 
                            THEN precio_descuento 
                            ELSE precio 
                        END as precio_final,
                        CASE 
                            WHEN precio_descuento IS NOT NULL 
                            THEN ROUND(((precio - precio_descuento) / precio) * 100, 0)
                            ELSE 0 
                        END as porcentaje_descuento,
                        stock,
                        imagen_url
                    FROM productos 
                    WHERE activo = 1 AND stock > 0
                    ORDER BY fecha_creacion DESC";

            $stmt = $db->query($sql);
            $products = $stmt->fetchAll();

            // Formatear precios
            foreach ($products as &$product) {
                $product['precio_formatted'] = number_format($product['precio'], 0, ',', '.');
                $product['precio_final_formatted'] = number_format($product['precio_final'], 0, ',', '.');
                if ($product['precio_descuento']) {
                    $product['precio_descuento_formatted'] = number_format($product['precio_descuento'], 0, ',', '.');
                }
            }

            jsonResponse([
                'success' => true,
                'products' => $products,
                'count' => count($products)
            ]);
            break;

        case 'get':
            // Obtener producto por ID
            $id = $_GET['id'] ?? null;
            if (!$id) {
                jsonResponse(['error' => 'ID requerido'], 400);
            }

            $stmt = $db->prepare("SELECT * FROM productos WHERE id = ? AND activo = 1");
            $stmt->execute([$id]);
            $product = $stmt->fetch();

            if (!$product) {
                jsonResponse(['error' => 'Producto no encontrado'], 404);
            }

            jsonResponse([
                'success' => true,
                'product' => $product
            ]);
            break;

        case 'filters':
            // Obtener filtros disponibles
            $filters = [];

            $stmt = $db->query("SELECT DISTINCT marca FROM productos WHERE activo = 1 ORDER BY marca");
            $filters['marcas'] = $stmt->fetchAll(PDO::FETCH_COLUMN);

            $stmt = $db->query("SELECT DISTINCT tamaño FROM productos WHERE activo = 1 ORDER BY tamaño");
            $filters['tamanos'] = $stmt->fetchAll(PDO::FETCH_COLUMN);

            $stmt = $db->query("SELECT DISTINCT material FROM productos WHERE activo = 1 ORDER BY material");
            $filters['materiales'] = $stmt->fetchAll(PDO::FETCH_COLUMN);

            $stmt = $db->query("SELECT DISTINCT color FROM productos WHERE activo = 1 ORDER BY color");
            $filters['colores'] = $stmt->fetchAll(PDO::FETCH_COLUMN);

            jsonResponse([
                'success' => true,
                'filters' => $filters
            ]);
            break;

        case 'featured':
            // Productos destacados
            $limit = $_GET['limit'] ?? 6;

            $stmt = $db->prepare("
                SELECT * FROM productos 
                WHERE activo = 1 AND precio_descuento IS NOT NULL
                ORDER BY precio_descuento DESC
                LIMIT ?
            ");
            $stmt->execute([$limit]);
            $products = $stmt->fetchAll();

            jsonResponse([
                'success' => true,
                'products' => $products,
                'count' => count($products)
            ]);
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
