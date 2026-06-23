<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'ClassConexion.php';

try {
    $teNetworkId = trim($_GET['te_network_id'] ?? '');
    if (empty($teNetworkId)) { throw new Exception('TE NETWORK ID es requerido'); }

    $connection = DatabaseConnector::connect('MXE40-COMPUTERSTRACKER');
    $userQuery = "SELECT [Nivel] FROM [dbo].[Users] WHERE [TE_User] = ?";
    $userStmt = sqlsrv_query($connection, $userQuery, [$teNetworkId]);
    if ($userStmt === false) { throw new Exception("Error al obtener usuario: " . print_r(sqlsrv_errors(), true)); }
    $userResult = sqlsrv_fetch_array($userStmt, SQLSRV_FETCH_ASSOC);
    DatabaseConnector::disconnect($connection);
    
    if (!$userResult) {
        $nivel = 5; // Default to Guest if not registered
        $isRegistered = false;
    } else {
        $nivel = intval($userResult['Nivel']);
        $isRegistered = true;
    }
    
    $permissions = getPermissionsByLevel($nivel); // Helper function defined below
    echo json_encode([
        'success' => true,
        'user_info' => ['te_network_id' => $teNetworkId, 'nivel' => $nivel, 'is_registered' => $isRegistered],
        'permissions' => $permissions,
        'access_control' => [
            'can_access_registros' => $permissions['registros'] == 1,
            'can_access_movimientos' => $permissions['movimientos'] <= 2,
            'can_access_locaciones' => $permissions['locaciones'] == 1,
            'can_access_admin' => $permissions['registros'] == 1, // Admin module access is tied to Registros Admin level
            'can_register_movements' => $nivel <= 2, // Solo Administrador (1) y Estándar (2) pueden registrar movimientos
            'can_only_scan' => $nivel == 5 || !$isRegistered // Invitados y no registrados solo pueden escanear
        ]
    ], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}

function getPermissionsByLevel($nivel) {
    switch ($nivel) {
        case 1: return ['registros' => 1, 'movimientos' => 1, 'locaciones' => 1]; // Administrador
        case 2: return ['registros' => 5, 'movimientos' => 2, 'locaciones' => 5]; // Estándar
        case 5: return ['registros' => 5, 'movimientos' => 5, 'locaciones' => 5]; // Invitado
        default: return ['registros' => 5, 'movimientos' => 5, 'locaciones' => 5];
    }
}
?>
