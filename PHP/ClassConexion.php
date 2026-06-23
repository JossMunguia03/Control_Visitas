<?php

class DatabaseConnector
{
    private static $envCache = [];

    private static function loadEnv()
    {
        // Buscar el archivo .env en la carpeta PHP
        $envPath = __DIR__ . DIRECTORY_SEPARATOR . '.env';
        if (!file_exists($envPath)) {
            throw new Exception('.env file does not exist at the path: ' . $envPath . '. Please create the .env file in the PHP folder with the database credentials.');
        }

        $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            throw new Exception('Failed to read the .env file at the path: ' . $envPath);
        }

        foreach ($lines as $line) {
            if (strpos(trim($line), '#') === 0) {
                continue; // Skip comments
            }

            list($name, $value) = explode('=', $line, 2);
            $name = trim($name);
            $value = trim($value);

            // Remove quotes if present
            if (preg_match('/^("(.)"|\'(.)\')$/', $value, $matches)) {
                $value = $matches[2] ?? $matches[3];
            }

            self::$envCache[$name] = $value;
        }
    }

    private static function getEnv($var)
    {
        if (empty(self::$envCache)) {
            self::loadEnv();
        }

        return self::$envCache[$var] ?? null;
    }

    public static function connect($databaseName)
    {
        try {
            self::loadEnv();
        } catch (Exception $e) {
            throw new Exception("Error loading environment: " . $e->getMessage());
        }

        // Normalizar el nombre de la base de datos para buscar en .env
        // Convierte 'J21_CHO_Empalme' a 'J21_CHO_EMPALME'
        $envKey = str_replace(' ', '_', strtoupper($databaseName));
        
        $server = self::getEnv($envKey . '_SERVER');
        $database = self::getEnv($envKey . '_DATABASE');
        $username = self::getEnv($envKey . '_USERNAME');
        $password = self::getEnv($envKey . '_PASSWORD');
        
        // Validar que todas las variables estén definidas
        if (empty($server) || empty($database) || empty($username) || empty($password)) {
            throw new Exception("Missing database configuration. Please check your .env file. Expected variables: {$envKey}_SERVER, {$envKey}_DATABASE, {$envKey}_USERNAME, {$envKey}_PASSWORD");
        }

        try {
            $con = array('Database' => $database, 'UID' => $username, 'PWD' => $password, 'CharacterSet' => 'UTF-8');
            $Connection = sqlsrv_connect($server, $con);
            if (!$Connection) {
                $errors = sqlsrv_errors();
                $errorMsg = is_array($errors) ? json_encode($errors) : print_r($errors, true);
                throw new Exception("Failed to connect to database '{$database}' on server '{$server}'. Error: " . $errorMsg);
            }
            return $Connection;
        } catch (Exception $e) {
            throw new Exception("Database connection error: " . $e->getMessage());
        }
    }

    // ... Rest of your DatabaseConnector methods ...
    public static function disconnect($Connection)
    {
        // close the connection to the database
        sqlsrv_close($Connection);
        $Connection = null;
    }


    public static function jsonTableReturn($databaseName, $query)
    {
        // establish a connection to the specified database
        $Connection = self::connect($databaseName);

        // execute the query and fetch the results
        $Datos = sqlsrv_query($Connection, $query);

        //Fetch the results
        $mats = array();
        while ($mat = sqlsrv_fetch_array($Datos, SQLSRV_FETCH_ASSOC)) {
            $mats[] = array('User' => $mat);

        }
        self::disconnect($Connection);
        //Return encoded json
        echo json_encode(array('Usersx' => $mats));
        return json_encode(array('Usersx' => $mats));

    }
    public static function executeQuery($databaseName, $query)
    {
        $Connection = self::connect($databaseName);
        $result = sqlsrv_query($Connection, $query);

        if ($result === false) {
            $errors = sqlsrv_errors();
            file_put_contents('debug_log.txt', "SQL ERROR:\n" . print_r($errors, true), FILE_APPEND);
        }

        self::disconnect($Connection);
        return ($result !== false);
    }

}



// The rest of your DatabaseConnector methods would go here...

?>