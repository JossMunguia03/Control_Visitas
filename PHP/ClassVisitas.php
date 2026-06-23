<?php
/**
 * Clase para manejar las operaciones CRUD de visitas
 * Base de datos: J21_CHO_Empalme
 */

require_once 'ClassConexion.php';
require_once 'getCurrentUser.php';

class ClassVisitas
{
    private $databaseName = 'J21_CHO_Empalme';
    
    /**
     * Formatea la hora para SQL Server (convierte HH:mm a HH:mm:ss)
     * @param string $time Hora en formato HH:mm o HH:mm:ss
     * @return string Hora en formato HH:mm:ss
     */
    private static function formatTimeForSQL($time)
    {
        if (empty($time)) {
            return null;
        }
        
        // Si ya viene en formato HH:mm:ss, retornar tal cual
        if (strlen($time) === 8 && substr_count($time, ':') === 2) {
            return $time;
        }
        
        // Si viene en formato HH:mm, agregar :00
        if (strlen($time) === 5 && substr_count($time, ':') === 1) {
            return $time . ':00';
        }
        
        // Si viene en formato HHmm, convertir a HH:mm:ss
        if (strlen($time) === 4 && is_numeric($time)) {
            return substr($time, 0, 2) . ':' . substr($time, 2, 2) . ':00';
        }
        
        return $time;
    }
    
    /**
     * Crea una nueva visita
     * @param array $data Datos de la visita
     * @return array Resultado de la operación
     */
    public function create($data)
    {
        try {
            // Obtener el TE Network ID del usuario actual
            $currentUser = GetCurrentUser::getTENetworkID();
            
            // Si no hay usuario autenticado, usar un valor por defecto para desarrollo
            if (empty($currentUser)) {
                $currentUser = 'TEST_USER'; // Temporal para desarrollo
                // En producción, descomentar la siguiente línea:
                // return ['success' => false, 'error' => 'No se pudo obtener el usuario autenticado'];
            }
            
            // Validar datos requeridos
            $requiredFields = ['Nombre', 'Compania', 'NumeroSerieIdentificacionOficial', 
                              'Contacto', 'DepartamentoVisita', 'NumeroGafete', 'Fecha', 'HoraEntrada'];
            
            foreach ($requiredFields as $field) {
                if (!isset($data[$field]) || empty($data[$field])) {
                    return [
                        'success' => false,
                        'error' => "El campo {$field} es requerido"
                    ];
                }
            }
            
            $connection = DatabaseConnector::connect($this->databaseName);
            
            // Preparar los datos para la inserción
            $nombre = $data['Nombre'];
            $compania = $data['Compania'];
            $numeroSerieIdentificacionOficial = $data['NumeroSerieIdentificacionOficial'];
            $contacto = $data['Contacto'];
            $departamentoVisita = $data['DepartamentoVisita'];
            $numeroGafete = intval($data['NumeroGafete']);
            $entregadoGafete = isset($data['EntregadoGafete']) ? (intval($data['EntregadoGafete']) ? 1 : 0) : 0;
            // Formatear fecha y hora para SQL Server
            $fecha = $data['Fecha']; // Ya debe venir en formato YYYY-MM-DD
            $horaEntrada = self::formatTimeForSQL($data['HoraEntrada']); // Convertir a HH:mm:ss
            $horaSalida = isset($data['HoraSalida']) && !empty($data['HoraSalida']) ? self::formatTimeForSQL($data['HoraSalida']) : null;
            $fotoVisitante = isset($data['FotoVisitante']) ? $data['FotoVisitante'] : null;
            $identificacionVisitante = isset($data['IdentificacionVisitante']) ? $data['IdentificacionVisitante'] : null;
            
            // Query de inserción con OUTPUT para obtener el ID directamente
            $query = "INSERT INTO [dbo].[Visitas] (
                        Nombre, Compania, NumeroSerieIdentificacionOficial, Contacto, 
                        DepartamentoVisita, NumeroGafete, EntregadoGafete, Fecha, 
                        HoraEntrada, HoraSalida, FotoVisitante, IdentificacionVisitante,
                        createdBy, isDeleted
                      )
                      OUTPUT INSERTED.ID
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)";
            
            $params = [
                $nombre, $compania, $numeroSerieIdentificacionOficial, $contacto,
                $departamentoVisita, $numeroGafete, $entregadoGafete, $fecha,
                $horaEntrada, $horaSalida, $fotoVisitante, $identificacionVisitante,
                $currentUser
            ];
            
            $stmt = sqlsrv_query($connection, $query, $params);
            
            if ($stmt === false) {
                $errors = sqlsrv_errors();
                DatabaseConnector::disconnect($connection);
                return [
                    'success' => false,
                    'error' => 'Error al crear la visita: ' . print_r($errors, true)
                ];
            }
            
            // Obtener el ID directamente del resultado del OUTPUT
            $newId = null;
            if (sqlsrv_has_rows($stmt)) {
                $row = sqlsrv_fetch_array($stmt, SQLSRV_FETCH_ASSOC);
                if ($row && isset($row['ID'])) {
                    $newId = intval($row['ID']);
                }
            }
            
            // Si aún no tenemos el ID, intentar con SCOPE_IDENTITY() como respaldo
            if ($newId === null) {
                $queryId = "SELECT SCOPE_IDENTITY() as ID";
                $stmtId = sqlsrv_query($connection, $queryId);
                if ($stmtId !== false) {
                    $resultId = sqlsrv_fetch_array($stmtId, SQLSRV_FETCH_ASSOC);
                    if ($resultId && isset($resultId['ID'])) {
                        $newId = intval($resultId['ID']);
                    }
                }
            }
            
            DatabaseConnector::disconnect($connection);
            
            if ($newId === null) {
                return [
                    'success' => false,
                    'error' => 'No se pudo obtener el ID de la visita creada. La visita puede haberse creado correctamente.'
                ];
            }
            
            return [
                'success' => true,
                'message' => 'Visita creada exitosamente',
                'id' => $newId
            ];
            
        } catch (Exception $e) {
            error_log("Error al crear visita: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Lee las visitas (solo activas por defecto)
     * @param bool $includeDeleted Si incluir visitas eliminadas
     * @return array Lista de visitas
     */
    public function read($includeDeleted = false)
    {
        try {
            $connection = DatabaseConnector::connect($this->databaseName);
            
            // Query para obtener visitas con el nombre del contacto
            $query = "SELECT 
                        v.ID,
                        v.Fecha,
                        v.Nombre,
                        v.Compania,
                        v.NumeroSerieIdentificacionOficial,
                        v.DepartamentoVisita,
                        v.Contacto,
                        ghc.NOMBRE AS NombreContacto,
                        v.NumeroGafete,
                        v.HoraEntrada,
                        v.HoraSalida,
                        v.EntregadoGafete,
                        v.FotoVisitante,
                        v.IdentificacionVisitante,
                        v.createdBy,
                        v.updatedBy,
                        v.updatedAt,
                        v.isDeleted,
                        v.deletedBy,
                        v.deletedAt
                      FROM [dbo].[Visitas] v
                      LEFT JOIN [dbo].[hc_directory_rel] hdr ON v.Contacto = hdr.[TE Network ID]
                      LEFT JOIN [dbo].[Gemba_HC] ghc ON hdr.[Supplier Internal ID] = ghc.NUMERO";
            
            $params = [];
            
            if (!$includeDeleted) {
                $query .= " WHERE v.isDeleted = 0";
            }
            
            $query .= " ORDER BY v.Fecha DESC, v.HoraEntrada DESC";
            
            $stmt = sqlsrv_query($connection, $query, $params);
            
            if ($stmt === false) {
                $errors = sqlsrv_errors();
                DatabaseConnector::disconnect($connection);
                return [
                    'success' => false,
                    'error' => 'Error al leer las visitas: ' . print_r($errors, true)
                ];
            }
            
            $visitas = [];
            while ($row = sqlsrv_fetch_array($stmt, SQLSRV_FETCH_ASSOC)) {
                // Formatear fechas y horas (SQL Server puede devolver objetos DateTime)
                if (isset($row['Fecha']) && $row['Fecha'] instanceof DateTime) {
                    $row['Fecha'] = $row['Fecha']->format('Y-m-d');
                } elseif (isset($row['Fecha'])) {
                    // Si viene como string, mantenerlo
                    $row['Fecha'] = (string)$row['Fecha'];
                }
                
                if (isset($row['HoraEntrada']) && $row['HoraEntrada'] instanceof DateTime) {
                    $row['HoraEntrada'] = $row['HoraEntrada']->format('H:i:s');
                } elseif (isset($row['HoraEntrada'])) {
                    $row['HoraEntrada'] = (string)$row['HoraEntrada'];
                }
                
                if (isset($row['HoraSalida']) && $row['HoraSalida'] instanceof DateTime) {
                    $row['HoraSalida'] = $row['HoraSalida']->format('H:i:s');
                } elseif (isset($row['HoraSalida']) && $row['HoraSalida'] !== null) {
                    $row['HoraSalida'] = (string)$row['HoraSalida'];
                } else {
                    $row['HoraSalida'] = null;
                }
                
                if (isset($row['updatedAt']) && $row['updatedAt'] instanceof DateTime) {
                    $row['updatedAt'] = $row['updatedAt']->format('Y-m-d H:i:s');
                } elseif (isset($row['updatedAt']) && $row['updatedAt'] !== null) {
                    $row['updatedAt'] = (string)$row['updatedAt'];
                } else {
                    $row['updatedAt'] = null;
                }
                
                if (isset($row['deletedAt']) && $row['deletedAt'] instanceof DateTime) {
                    $row['deletedAt'] = $row['deletedAt']->format('Y-m-d H:i:s');
                } elseif (isset($row['deletedAt']) && $row['deletedAt'] !== null) {
                    $row['deletedAt'] = (string)$row['deletedAt'];
                } else {
                    $row['deletedAt'] = null;
                }
                
                // Convertir bit a boolean
                $row['EntregadoGafete'] = isset($row['EntregadoGafete']) ? (bool)$row['EntregadoGafete'] : false;
                $row['isDeleted'] = isset($row['isDeleted']) ? (bool)$row['isDeleted'] : false;
                
                $visitas[] = $row;
            }
            
            DatabaseConnector::disconnect($connection);
            
            return [
                'success' => true,
                'data' => $visitas
            ];
            
        } catch (Exception $e) {
            error_log("Error al leer visitas: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Lee una visita por ID
     * @param int $id ID de la visita
     * @return array Datos de la visita
     */
    public function readById($id)
    {
        try {
            if (empty($id)) {
                return [
                    'success' => false,
                    'error' => 'ID de visita requerido'
                ];
            }
            
            $connection = DatabaseConnector::connect($this->databaseName);
            
            $query = "SELECT 
                        v.ID,
                        v.Fecha,
                        v.Nombre,
                        v.Compania,
                        v.NumeroSerieIdentificacionOficial,
                        v.DepartamentoVisita,
                        v.Contacto,
                        ghc.NOMBRE AS NombreContacto,
                        v.NumeroGafete,
                        v.HoraEntrada,
                        v.HoraSalida,
                        v.EntregadoGafete,
                        v.FotoVisitante,
                        v.IdentificacionVisitante,
                        v.createdBy,
                        v.updatedBy,
                        v.updatedAt,
                        v.isDeleted,
                        v.deletedBy,
                        v.deletedAt
                      FROM [dbo].[Visitas] v
                      LEFT JOIN [dbo].[hc_directory_rel] hdr ON v.Contacto = hdr.[TE Network ID]
                      LEFT JOIN [dbo].[Gemba_HC] ghc ON hdr.[Supplier Internal ID] = ghc.NUMERO
                      WHERE v.ID = ?";
            
            $stmt = sqlsrv_query($connection, $query, [$id]);
            
            if ($stmt === false) {
                $errors = sqlsrv_errors();
                DatabaseConnector::disconnect($connection);
                return [
                    'success' => false,
                    'error' => 'Error al leer la visita: ' . print_r($errors, true)
                ];
            }
            
            $row = sqlsrv_fetch_array($stmt, SQLSRV_FETCH_ASSOC);
            DatabaseConnector::disconnect($connection);
            
            if (!$row) {
                return [
                    'success' => false,
                    'error' => 'Visita no encontrada'
                ];
            }
            
            // Formatear fechas y horas (igual que en read())
            if (isset($row['Fecha']) && $row['Fecha'] instanceof DateTime) {
                $row['Fecha'] = $row['Fecha']->format('Y-m-d');
            } elseif (isset($row['Fecha'])) {
                $row['Fecha'] = (string)$row['Fecha'];
            }
            
            if (isset($row['HoraEntrada']) && $row['HoraEntrada'] instanceof DateTime) {
                $row['HoraEntrada'] = $row['HoraEntrada']->format('H:i:s');
            } elseif (isset($row['HoraEntrada'])) {
                $row['HoraEntrada'] = (string)$row['HoraEntrada'];
            }
            
            if (isset($row['HoraSalida']) && $row['HoraSalida'] instanceof DateTime) {
                $row['HoraSalida'] = $row['HoraSalida']->format('H:i:s');
            } elseif (isset($row['HoraSalida']) && $row['HoraSalida'] !== null) {
                $row['HoraSalida'] = (string)$row['HoraSalida'];
            } else {
                $row['HoraSalida'] = null;
            }
            
            if (isset($row['updatedAt']) && $row['updatedAt'] instanceof DateTime) {
                $row['updatedAt'] = $row['updatedAt']->format('Y-m-d H:i:s');
            } elseif (isset($row['updatedAt']) && $row['updatedAt'] !== null) {
                $row['updatedAt'] = (string)$row['updatedAt'];
            } else {
                $row['updatedAt'] = null;
            }
            
            if (isset($row['deletedAt']) && $row['deletedAt'] instanceof DateTime) {
                $row['deletedAt'] = $row['deletedAt']->format('Y-m-d H:i:s');
            } elseif (isset($row['deletedAt']) && $row['deletedAt'] !== null) {
                $row['deletedAt'] = (string)$row['deletedAt'];
            } else {
                $row['deletedAt'] = null;
            }
            
            // Convertir bit a boolean
            $row['EntregadoGafete'] = isset($row['EntregadoGafete']) ? (bool)$row['EntregadoGafete'] : false;
            $row['isDeleted'] = isset($row['isDeleted']) ? (bool)$row['isDeleted'] : false;
            
            return [
                'success' => true,
                'data' => $row
            ];
            
        } catch (Exception $e) {
            error_log("Error al leer visita por ID: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Actualiza una visita
     * @param int $id ID de la visita
     * @param array $data Datos a actualizar
     * @return array Resultado de la operación
     */
    public function update($id, $data)
    {
        try {
            if (empty($id)) {
                return [
                    'success' => false,
                    'error' => 'ID de visita requerido'
                ];
            }
            
            // Obtener el TE Network ID del usuario actual
            $currentUser = GetCurrentUser::getTENetworkID();
            
            // Si no hay usuario autenticado, usar un valor por defecto para desarrollo
            if (empty($currentUser)) {
                $currentUser = 'TEST_USER'; // Temporal para desarrollo
                // En producción, descomentar la siguiente línea:
                // return ['success' => false, 'error' => 'No se pudo obtener el usuario autenticado'];
            }
            
            // Verificar que la visita existe y no está eliminada
            $visita = $this->readById($id);
            if (!$visita['success']) {
                return $visita;
            }
            
            if ($visita['data']['isDeleted']) {
                return [
                    'success' => false,
                    'error' => 'No se puede actualizar una visita eliminada'
                ];
            }
            
            $connection = DatabaseConnector::connect($this->databaseName);
            
            // Construir la query de actualización dinámicamente
            $updateFields = [];
            $params = [];
            
            $allowedFields = [
                'Nombre', 'Compania', 'NumeroSerieIdentificacionOficial', 'Contacto',
                'DepartamentoVisita', 'NumeroGafete', 'EntregadoGafete', 'Fecha',
                'HoraEntrada', 'HoraSalida', 'FotoVisitante', 'IdentificacionVisitante'
            ];
            
            foreach ($allowedFields as $field) {
                if (isset($data[$field])) {
                    $updateFields[] = "{$field} = ?";
                    if ($field === 'EntregadoGafete' || $field === 'NumeroGafete') {
                        $params[] = intval($data[$field]);
                    } elseif ($field === 'HoraEntrada' || $field === 'HoraSalida') {
                        // Formatear hora para SQL Server
                        $params[] = self::formatTimeForSQL($data[$field]);
                    } else {
                        $params[] = $data[$field];
                    }
                }
            }
            
            if (empty($updateFields)) {
                DatabaseConnector::disconnect($connection);
                return [
                    'success' => false,
                    'error' => 'No hay campos para actualizar'
                ];
            }
            
            // Agregar updatedBy y updatedAt
            $updateFields[] = "updatedBy = ?";
            $params[] = $currentUser;
            $updateFields[] = "updatedAt = GETDATE()";
            
            // Agregar el ID al final de los parámetros
            $params[] = $id;
            
            $query = "UPDATE [dbo].[Visitas] 
                      SET " . implode(', ', $updateFields) . "
                      WHERE ID = ? AND isDeleted = 0";
            
            $stmt = sqlsrv_query($connection, $query, $params);
            
            if ($stmt === false) {
                $errors = sqlsrv_errors();
                DatabaseConnector::disconnect($connection);
                return [
                    'success' => false,
                    'error' => 'Error al actualizar la visita: ' . print_r($errors, true)
                ];
            }
            
            DatabaseConnector::disconnect($connection);
            
            return [
                'success' => true,
                'message' => 'Visita actualizada exitosamente'
            ];
            
        } catch (Exception $e) {
            error_log("Error al actualizar visita: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Marca la salida de una visita
     * @param int $id ID de la visita
     * @param string $horaSalida Hora de salida (opcional, usa la hora actual si no se proporciona)
     * @param bool $entregadoGafete Si el visitante entregó el gafete
     * @return array Resultado de la operación
     */
    public function marcarSalida($id, $horaSalida = null, $entregadoGafete = false)
    {
        try {
            if (empty($id)) {
                return [
                    'success' => false,
                    'error' => 'ID de visita requerido'
                ];
            }
            
            // Obtener el TE Network ID del usuario actual
            $currentUser = GetCurrentUser::getTENetworkID();
            
            // Si no hay usuario autenticado, usar un valor por defecto para desarrollo
            if (empty($currentUser)) {
                $currentUser = 'TEST_USER'; // Temporal para desarrollo
                // En producción, descomentar la siguiente línea:
                // return ['success' => false, 'error' => 'No se pudo obtener el usuario autenticado'];
            }
            
            // Verificar que la visita existe y no está eliminada
            $visita = $this->readById($id);
            if (!$visita['success']) {
                return $visita;
            }
            
            if ($visita['data']['isDeleted']) {
                return [
                    'success' => false,
                    'error' => 'No se puede marcar salida de una visita eliminada'
                ];
            }
            
            if (!empty($visita['data']['HoraSalida'])) {
                return [
                    'success' => false,
                    'error' => 'La visita ya tiene una hora de salida registrada'
                ];
            }
            
            $connection = DatabaseConnector::connect($this->databaseName);
            
            // Si no se proporciona hora de salida, usar la hora actual
            if (empty($horaSalida)) {
                $horaSalida = date('H:i:s');
            } else {
                $horaSalida = self::formatTimeForSQL($horaSalida);
            }
            
            $query = "UPDATE [dbo].[Visitas] 
                      SET HoraSalida = ?, 
                          EntregadoGafete = ?,
                          updatedBy = ?,
                          updatedAt = GETDATE()
                      WHERE ID = ? AND isDeleted = 0";
            
            $params = [$horaSalida, $entregadoGafete ? 1 : 0, $currentUser, $id];
            
            $stmt = sqlsrv_query($connection, $query, $params);
            
            if ($stmt === false) {
                $errors = sqlsrv_errors();
                DatabaseConnector::disconnect($connection);
                return [
                    'success' => false,
                    'error' => 'Error al marcar salida: ' . print_r($errors, true)
                ];
            }
            
            DatabaseConnector::disconnect($connection);
            
            return [
                'success' => true,
                'message' => 'Salida marcada exitosamente'
            ];
            
        } catch (Exception $e) {
            error_log("Error al marcar salida: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
    
    /**
     * Elimina una visita (soft delete)
     * @param int $id ID de la visita
     * @return array Resultado de la operación
     */
    public function delete($id)
    {
        try {
            if (empty($id)) {
                return [
                    'success' => false,
                    'error' => 'ID de visita requerido'
                ];
            }
            
            // Obtener el TE Network ID del usuario actual
            $currentUser = GetCurrentUser::getTENetworkID();
            
            // Si no hay usuario autenticado, usar un valor por defecto para desarrollo
            if (empty($currentUser)) {
                $currentUser = 'TEST_USER'; // Temporal para desarrollo
                // En producción, descomentar la siguiente línea:
                // return ['success' => false, 'error' => 'No se pudo obtener el usuario autenticado'];
            }
            
            // Verificar que la visita existe y no está ya eliminada
            $visita = $this->readById($id);
            if (!$visita['success']) {
                return $visita;
            }
            
            if ($visita['data']['isDeleted']) {
                return [
                    'success' => false,
                    'error' => 'La visita ya está eliminada'
                ];
            }
            
            $connection = DatabaseConnector::connect($this->databaseName);
            
            // Soft delete: marcar como eliminado
            $query = "UPDATE [dbo].[Visitas] 
                      SET isDeleted = 1,
                          deletedBy = ?,
                          deletedAt = GETDATE(),
                          updatedBy = ?
                      WHERE ID = ?";
            
            $params = [$currentUser, $currentUser, $id];
            
            $stmt = sqlsrv_query($connection, $query, $params);
            
            if ($stmt === false) {
                $errors = sqlsrv_errors();
                DatabaseConnector::disconnect($connection);
                return [
                    'success' => false,
                    'error' => 'Error al eliminar la visita: ' . print_r($errors, true)
                ];
            }
            
            DatabaseConnector::disconnect($connection);
            
            return [
                'success' => true,
                'message' => 'Visita eliminada exitosamente'
            ];
            
        } catch (Exception $e) {
            error_log("Error al eliminar visita: " . $e->getMessage());
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
}
?>

