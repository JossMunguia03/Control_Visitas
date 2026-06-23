<?php
/**
 * API endpoint para operaciones CRUD de visitas
 * Base de datos: J21_CHO_Empalme
 */

// Activar reporte de errores solo para desarrollo (comentar en producción)
error_reporting(E_ALL);
ini_set('display_errors', 0); // No mostrar errores directamente, los manejaremos nosotros
ini_set('log_errors', 1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Manejar preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Función para manejar errores y excepciones
function handleError($message, $code = 500) {
    http_response_code($code);
    echo json_encode([
        'success' => false,
        'error' => $message
    ], JSON_UNESCAPED_UNICODE);
    exit();
}

try {
    require_once 'ClassConexion.php';
    require_once 'getCurrentUser.php';
    require_once 'ClassVisitas.php';
} catch (Exception $e) {
    handleError('Error al cargar archivos requeridos: ' . $e->getMessage());
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    
    // Obtener el path de la URL
    $requestUri = $_SERVER['REQUEST_URI'];
    $scriptName = $_SERVER['SCRIPT_NAME'];
    $path = str_replace(dirname($scriptName), '', $requestUri);
    $path = str_replace('\\', '/', $path);
    $path = parse_url($path, PHP_URL_PATH);
    $path = trim($path, '/');
    
    // Extraer el ID si existe en el path (ej: /api_visitas.php/123)
    $pathParts = explode('/', $path);
    $id = null;
    if (count($pathParts) > 1 && is_numeric($pathParts[count($pathParts) - 1])) {
        $id = intval(end($pathParts));
    }
    
    // También verificar si viene como parámetro GET
    if (!$id && isset($_GET['id']) && is_numeric($_GET['id'])) {
        $id = intval($_GET['id']);
    }
    
    $visitas = new ClassVisitas();
    
    switch ($method) {
        case 'GET':
            // Leer visitas
            if ($id) {
                // Obtener visita por ID
                $result = $visitas->readById($id);
                echo json_encode($result, JSON_UNESCAPED_UNICODE);
            } else {
                // Obtener todas las visitas
                $includeDeleted = isset($_GET['include_deleted']) && $_GET['include_deleted'] === '1';
                $result = $visitas->read($includeDeleted);
                echo json_encode($result, JSON_UNESCAPED_UNICODE);
            }
            break;
            
        case 'POST':
            // Crear visita o marcar salida
            $action = $_GET['action'] ?? '';
            
            if ($action === 'marcar_salida') {
                // Marcar salida
                $data = json_decode(file_get_contents('php://input'), true);
                $id = isset($data['id']) ? intval($data['id']) : 0;
                $horaSalida = $data['hora_salida'] ?? null;
                $entregadoGafete = isset($data['entregado_gafete']) ? (bool)$data['entregado_gafete'] : false;
                
                if ($id <= 0) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'error' => 'ID de visita requerido'
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                }
                
                $result = $visitas->marcarSalida($id, $horaSalida, $entregadoGafete);
                
                if (!$result['success']) {
                    http_response_code(400);
                }
                
                echo json_encode($result, JSON_UNESCAPED_UNICODE);
            } else {
                // Crear visita
                $data = json_decode(file_get_contents('php://input'), true);
                
                if (empty($data)) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'error' => 'Datos requeridos'
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                }
                
                $result = $visitas->create($data);
                
                if (!$result['success']) {
                    http_response_code(400);
                }
                
                echo json_encode($result, JSON_UNESCAPED_UNICODE);
            }
            break;
            
        case 'PUT':
            // Actualizar visita
            if (!$id || $id <= 0) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'error' => 'ID de visita requerido'
                ], JSON_UNESCAPED_UNICODE);
                break;
            }
            
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (empty($data)) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'error' => 'Datos requeridos'
                ], JSON_UNESCAPED_UNICODE);
                break;
            }
            
            $result = $visitas->update($id, $data);
            
            if (!$result['success']) {
                http_response_code(400);
            }
            
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        case 'DELETE':
            // Eliminar visita (soft delete)
            if (!$id || $id <= 0) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'error' => 'ID de visita requerido'
                ], JSON_UNESCAPED_UNICODE);
                break;
            }
            
            $result = $visitas->delete($id);
            
            if (!$result['success']) {
                http_response_code(400);
            }
            
            echo json_encode($result, JSON_UNESCAPED_UNICODE);
            break;
            
        default:
            http_response_code(405);
            echo json_encode([
                'success' => false,
                'error' => 'Método no permitido'
            ], JSON_UNESCAPED_UNICODE);
            break;
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>

