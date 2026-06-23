<?php
/**
 * Endpoint para subir archivos (foto e identificación del visitante)
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Manejar preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);
        echo json_encode([
            'success' => false,
            'error' => 'Método no permitido'
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }
    
    // Verificar que se subió un archivo
    if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Error al subir el archivo'
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }
    
    $file = $_FILES['file'];
    $type = $_POST['type'] ?? ''; // 'foto' o 'identificacion'
    $visitaId = isset($_POST['visita_id']) ? intval($_POST['visita_id']) : null;
    
    // Validar tipo
    if (!in_array($type, ['foto', 'identificacion'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Tipo de archivo inválido'
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }
    
    // Validar que sea una imagen
    $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);
    
    if (!in_array($mimeType, $allowedTypes)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Solo se permiten archivos de imagen (JPG, PNG, GIF)'
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }
    
    // Validar tamaño (máximo 5MB)
    $maxSize = 5 * 1024 * 1024; // 5MB
    if ($file['size'] > $maxSize) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'El archivo es demasiado grande (máximo 5MB)'
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }
    
    // Si hay visita_id, organizar por ID de visita
    // Estructura: uploads/{visita_id}/foto.jpg y uploads/{visita_id}/identificacion.jpg
    if ($visitaId && $visitaId > 0) {
        $uploadDir = __DIR__ . '/../uploads/' . $visitaId . '/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
        
        // Nombre del archivo basado en el tipo
        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $fileName = $type . '.' . strtolower($extension);
        $filePath = $uploadDir . $fileName;
        
        // Si ya existe un archivo del mismo tipo, eliminarlo antes de guardar el nuevo
        if (file_exists($filePath)) {
            unlink($filePath);
        }
        
        // Retornar la ruta relativa
        $relativePath = 'uploads/' . $visitaId . '/' . $fileName;
    } else {
        // Si no hay visita_id, guardar temporalmente (para ediciones que aún no tienen ID)
        $uploadDir = __DIR__ . '/../uploads/temp/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
        
        // Generar nombre único temporal
        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $fileName = uniqid('temp_' . $type . '_', true) . '_' . time() . '.' . $extension;
        $filePath = $uploadDir . $fileName;
        
        // Retornar la ruta relativa temporal
        $relativePath = 'uploads/temp/' . $fileName;
    }
    
    // Mover el archivo
    if (!move_uploaded_file($file['tmp_name'], $filePath)) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => 'Error al guardar el archivo'
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }
    
    echo json_encode([
        'success' => true,
        'message' => 'Archivo subido exitosamente',
        'path' => $relativePath,
        'type' => $type
    ], JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>

