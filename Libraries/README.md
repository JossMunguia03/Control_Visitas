# Librerías JavaScript

## SweetAlert2

Si tienes problemas de conexión a Internet o tu red corporativa bloquea los CDN externos, puedes descargar SweetAlert2 localmente:

### Instrucciones:

1. **Descarga el archivo:**
   - Visita: https://unpkg.com/sweetalert2@11/dist/sweetalert2.all.min.js
   - O descarga directamente desde: https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.all.min.js

2. **Guarda el archivo:**
   - Guarda el archivo descargado como: `sweetalert2.all.min.js`
   - Colócalo en esta carpeta: `Libraries/`

3. **Verifica:**
   - El archivo debe estar en: `Libraries/sweetalert2.all.min.js`
   - La aplicación intentará cargarlo automáticamente desde aquí primero
   - Si no existe, intentará cargarlo desde los CDN externos

### Nota:
La aplicación está configurada para intentar cargar primero desde esta carpeta local, lo que es más rápido y confiable para entornos corporativos sin acceso a Internet.

