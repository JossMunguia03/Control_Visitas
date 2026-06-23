<?php
/**
 * Clase para obtener el TE Network ID del usuario autenticado por Windows Authentication
 * Base de datos: J21_CHO_Empalme
 */

require_once 'ClassConexion.php';

class GetCurrentUser
{
    /**
     * Obtiene el TE Network ID del usuario autenticado por Windows Authentication
     * @return string|null TE Network ID del usuario o null si no se puede obtener
     */
    public static function getTENetworkID()
    {
        try {
            // Obtener el usuario de Windows Authentication
            // En IIS con Windows Authentication, $_SERVER['AUTH_USER'] contiene el usuario
            // Formato típico: DOMINIO\usuario o usuario@dominio.com
            $authUser = $_SERVER['AUTH_USER'] ?? $_SERVER['REMOTE_USER'] ?? null;
            
            if (empty($authUser)) {
                // Si no hay autenticación Windows, intentar obtener del header
                $authUser = $_SERVER['HTTP_AUTH_USER'] ?? $_SERVER['HTTP_X_FORWARDED_USER'] ?? null;
            }
            
            if (empty($authUser)) {
                return null;
            }
            
            // Extraer el TE Network ID del formato de autenticación
            // Puede venir como: DOMINIO\usuario o usuario@dominio.com
            // El TE Network ID generalmente es el nombre de usuario
            $teNetworkID = self::extractTENetworkID($authUser);
            
            return $teNetworkID;
            
        } catch (Exception $e) {
            error_log("Error al obtener TE Network ID: " . $e->getMessage());
            return null;
        }
    }
    
    /**
     * Extrae el TE Network ID del string de autenticación
     * @param string $authUser Usuario autenticado
     * @return string TE Network ID
     */
    private static function extractTENetworkID($authUser)
    {
        // Si viene como DOMINIO\usuario, tomar solo el usuario
        if (strpos($authUser, '\\') !== false) {
            $parts = explode('\\', $authUser);
            return end($parts);
        }
        
        // Si viene como usuario@dominio.com, tomar solo el usuario
        if (strpos($authUser, '@') !== false) {
            $parts = explode('@', $authUser);
            return $parts[0];
        }
        
        // Si ya viene solo el usuario, retornarlo directamente
        return $authUser;
    }
    
    /**
     * Verifica si el TE Network ID existe en la base de datos
     * @param string $teNetworkID TE Network ID a verificar
     * @return bool true si existe, false si no
     */
    public static function verifyTENetworkID($teNetworkID)
    {
        try {
            if (empty($teNetworkID)) {
                return false;
            }
            
            $connection = DatabaseConnector::connect('J21_CHO_Empalme');
            
            // Verificar en hc_directory_rel
            $query = "SELECT COUNT(*) as count 
                      FROM [dbo].[hc_directory_rel] 
                      WHERE [TE Network ID] = ?";
            
            $stmt = sqlsrv_query($connection, $query, [$teNetworkID]);
            
            if ($stmt === false) {
                DatabaseConnector::disconnect($connection);
                return false;
            }
            
            $result = sqlsrv_fetch_array($stmt, SQLSRV_FETCH_ASSOC);
            DatabaseConnector::disconnect($connection);
            
            return ($result && $result['count'] > 0);
            
        } catch (Exception $e) {
            error_log("Error al verificar TE Network ID: " . $e->getMessage());
            return false;
        }
    }
    
    /**
     * Obtiene la información del usuario actual
     * @return array Información del usuario o null si no se encuentra
     */
    public static function getCurrentUserInfo()
    {
        try {
            $teNetworkID = self::getTENetworkID();
            
            if (empty($teNetworkID)) {
                return null;
            }
            
            // Intentar conectar a la base de datos, si falla retornar null
            try {
                $connection = DatabaseConnector::connect('J21_CHO_Empalme');
            } catch (Exception $e) {
                error_log("Error al conectar a la base de datos en getCurrentUserInfo: " . $e->getMessage());
                return null;
            }
            
            // Obtener información del usuario desde hc_directory_rel y Gemba_HC
            // Relación: hc_directory_rel.TE Network ID → Gemba_HC.NUMERO (a través de Supplier Internal ID)
            $query = "SELECT 
                        hdr.[TE Network ID],
                        hdr.[Supplier Internal ID],
                        ghc.NOMBRE,
                        ghc.DEPTO,
                        ghc.PUESTO
                      FROM [dbo].[hc_directory_rel] hdr
                      LEFT JOIN [dbo].[Gemba_HC] ghc ON hdr.[Supplier Internal ID] = ghc.NUMERO
                      WHERE hdr.[TE Network ID] = ?";
            
            $stmt = sqlsrv_query($connection, $query, [$teNetworkID]);
            
            if ($stmt === false) {
                $errors = sqlsrv_errors();
                DatabaseConnector::disconnect($connection);
                error_log("Error al obtener información del usuario: " . print_r($errors, true));
                return null;
            }
            
            $result = sqlsrv_fetch_array($stmt, SQLSRV_FETCH_ASSOC);
            DatabaseConnector::disconnect($connection);
            
            if ($result) {
                return [
                    'te_network_id' => $result['TE Network ID'],
                    'supplier_internal_id' => $result['Supplier Internal ID'],
                    'nombre' => $result['NOMBRE'],
                    'departamento' => $result['DEPTO'],
                    'puesto' => $result['PUESTO']
                ];
            }
            
            return null;
            
        } catch (Exception $e) {
            error_log("Error al obtener información del usuario: " . $e->getMessage());
            return null;
        }
    }
}
?>

