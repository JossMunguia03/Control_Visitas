<?php
/**
 * API endpoint para obtener el usuario actual autenticado
 */

// Activar reporte de errores solo para desarrollo (comentar en producción)
error_reporting(E_ALL);
ini_set('display_errors', 0); // No mostrar errores directamente, los manejaremos nosotros
ini_set('log_errors', 1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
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
} catch (Exception $e) {
    handleError('Error al cargar archivos requeridos: ' . $e->getMessage());
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    handleError('Método no permitido', 405);
}

// Obtener información del usuario actual
try {
    $userInfo = GetCurrentUser::getCurrentUserInfo();
    
    if ($userInfo === null) {
        // Si no se encuentra en la BD, al menos retornar el TE Network ID
        $teNetworkID = GetCurrentUser::getTENetworkID();
        
        if (empty($teNetworkID)) {
            // En desarrollo, podemos permitir continuar sin usuario
            // En producción deberías requerir autenticación
            echo json_encode([
                'success' => true,
                'data' => [
                    'te_network_id' => 'TEST_USER', // Temporal para desarrollo
                    'nombre' => null,
                    'departamento' => null,
                    'puesto' => null
                ]
            ], JSON_UNESCAPED_UNICODE);
        } else {
            echo json_encode([
                'success' => true,
                'data' => [
                    'te_network_id' => $teNetworkID,
                    'nombre' => null,
                    'departamento' => null,
                    'puesto' => null
                ]
            ], JSON_UNESCAPED_UNICODE);
        }
    } else {
        echo json_encode([
            'success' => true,
            'data' => $userInfo
        ], JSON_UNESCAPED_UNICODE);
    }
    
} catch (Exception $e) {
    handleError('Error al obtener usuario: ' . $e->getMessage());
}
?>

