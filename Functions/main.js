// Variables globales
let currentUser = null;
let visitas = [];
let editingId = null;

// Configuración global de SweetAlert2 en español
const SwalConfig = {
    confirmButtonColor: '#147c84',
    cancelButtonColor: '#6c757d',
    buttonsStyling: true,
    allowOutsideClick: false,
    customClass: {
        confirmButton: 'swal2-confirm-custom',
        cancelButton: 'swal2-cancel-custom'
    }
};

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// Función de inicialización
async function initializeApp() {
    // Obtener usuario actual
    await getCurrentUser();
    
    // Configurar navegación
    setupNavigation();
    
    // Configurar formulario
    setupForm();
    
    // Configurar tabla
    setupTable();
    
    // Cargar visitas
    await loadVisitas();
}

// Obtener usuario actual
async function getCurrentUser() {
    try {
        const response = await fetch('PHP/api_get_current_user.php');
        const result = await response.json();
        
        if (result.success) {
            currentUser = result.data;
            console.log('Usuario actual:', currentUser);
        } else {
            console.error('Error al obtener usuario:', result.error);
            // No mostrar alerta de error para el usuario, solo log
        }
    } catch (error) {
        console.error('Error al obtener usuario:', error);
        // No mostrar alerta de error para el usuario, solo log
    }
}

// Configurar navegación
function setupNavigation() {
    const btnRegistro = document.getElementById('btnRegistro');
    const btnLista = document.getElementById('btnLista');
    const formRegistro = document.getElementById('formRegistro');
    const tableLista = document.getElementById('tableLista');

    // Función para cambiar el estado activo de los botones y mostrar/ocultar secciones
    function setActiveButton(activeBtn, inactiveBtn) {
        // Remover clase active de ambos botones
        btnRegistro.classList.remove('active');
        btnLista.classList.remove('active');
        
        // Agregar clase active al botón clickeado
        activeBtn.classList.add('active');
        
        // Mostrar u ocultar las secciones según el botón activo
        if (activeBtn === btnRegistro) {
            formRegistro.classList.add('show');
            tableLista.classList.remove('show');
            // Solo resetear el formulario si no estamos editando
            if (!editingId) {
                resetForm();
            }
        } else {
            formRegistro.classList.remove('show');
            tableLista.classList.add('show');
            loadVisitas();
        }
    }

    // Mostrar el formulario por defecto ya que "Registro de Visitas" está activo
    formRegistro.classList.add('show');
    tableLista.classList.remove('show');

    // Event listener para el botón de Lista de Visitas
    btnLista.addEventListener('click', function() {
        setActiveButton(btnLista, btnRegistro);
    });

    // Event listener para el botón de Registro de Visitas
    btnRegistro.addEventListener('click', function() {
        setActiveButton(btnRegistro, btnLista);
    });
}

// Configurar formulario
function setupForm() {
    const formularioRegistro = document.getElementById('formularioRegistro');
    const btnFoto = document.getElementById('btnFoto');
    const btnIdentificacion = document.getElementById('btnIdentificacion');
    const inputFoto = document.getElementById('fotoVisitante');
    const inputIdentificacion = document.getElementById('identificacionVisitante');

    // Event listeners para los botones de adjuntar archivos
    // Modificar para mostrar opciones: Tomar foto o Elegir archivo
    btnFoto.addEventListener('click', function(e) {
        e.preventDefault();
        showCameraOptions('foto', inputFoto, 'btnFoto');
    });

    btnIdentificacion.addEventListener('click', function(e) {
        e.preventDefault();
        showCameraOptions('identificacion', inputIdentificacion, 'btnIdentificacion');
    });

    // Mostrar nombre del archivo seleccionado
    inputFoto.addEventListener('change', function(e) {
        if (e.target.files.length > 0) {
            const fileName = e.target.files[0].name;
            updateAttachmentLabel('btnFoto', fileName);
        }
    });

    inputIdentificacion.addEventListener('change', function(e) {
        if (e.target.files.length > 0) {
            const fileName = e.target.files[0].name;
            updateAttachmentLabel('btnIdentificacion', fileName);
        }
    });

    // Manejar envío del formulario
    formularioRegistro.addEventListener('submit', async function(e) {
        e.preventDefault();
        await submitForm();
    });
}

// Mostrar opciones de cámara o archivo
function showCameraOptions(type, inputElement, buttonId) {
    Swal.fire({
        title: 'Seleccionar imagen',
        text: '¿Cómo deseas agregar la imagen?',
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: 'Tomar foto',
        denyButtonText: 'Elegir archivo',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#147c84',
        denyButtonColor: '#3085d6',
        cancelButtonColor: '#6c757d',
        icon: 'question'
    }).then((result) => {
        if (result.isConfirmed) {
            // Tomar foto con la cámara
            openCamera(type, inputElement, buttonId);
        } else if (result.isDenied) {
            // Elegir archivo del sistema
            inputElement.click();
        }
    });
}

// Abrir cámara y capturar foto
async function openCamera(type, inputElement, buttonId) {
    try {
        // Verificar si estamos en un contexto seguro (HTTPS o localhost)
        const isSecureContext = window.isSecureContext || 
                                window.location.protocol === 'https:' || 
                                window.location.hostname === 'localhost' || 
                                window.location.hostname === '127.0.0.1';
        
        if (!isSecureContext) {
            await Swal.fire({
                icon: 'error',
                title: 'Conexión no segura',
                html: `
                    <p>El acceso a la cámara requiere una conexión segura (HTTPS).</p>
                    <p><strong>Actualmente estás usando HTTP.</strong></p>
                    <hr style="margin: 15px 0;">
                    <p style="font-size: 14px; color: #666;">
                        <strong>Solución:</strong><br>
                        Accede a la aplicación mediante HTTPS:<br>
                        <code style="background: #f0f0f0; padding: 2px 6px; border-radius: 3px;">https://${window.location.hostname}${window.location.pathname}</code>
                    </p>
                    <p style="font-size: 12px; color: #999; margin-top: 10px;">
                        Nota: Si aún no está configurado HTTPS en el servidor, contacta al administrador del sistema.
                    </p>
                `,
                confirmButtonColor: '#147c84',
                confirmButtonText: 'Elegir archivo',
                showCancelButton: true,
                cancelButtonText: 'Cancelar',
                cancelButtonColor: '#6c757d',
                width: '600px'
            }).then((result) => {
                if (result.isConfirmed) {
                    inputElement.click();
                }
            });
            return;
        }

        // Verificar si el navegador soporta getUserMedia
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            await Swal.fire({
                icon: 'error',
                title: 'No disponible',
                text: 'Tu navegador no soporta el acceso a la cámara. Por favor, elige un archivo.',
                confirmButtonColor: '#147c84',
                confirmButtonText: 'Aceptar'
            });
            inputElement.click();
            return;
        }

        // Determinar qué cámara usar (user = frontal, environment = trasera)
        const facingMode = type === 'foto' ? 'user' : 'environment';
        
        // Solicitar acceso a la cámara
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: facingMode,
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        });

        // Crear modal para mostrar la cámara
        const cameraModal = document.createElement('div');
        cameraModal.className = 'camera-modal';
        cameraModal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.9);
            z-index: 10000;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
        `;

        const video = document.createElement('video');
        video.autoplay = true;
        video.playsInline = true;
        video.srcObject = stream;
        video.style.cssText = `
            max-width: 90%;
            max-height: 70vh;
            border: 3px solid #147c84;
            border-radius: 10px;
        `;

        const buttonContainer = document.createElement('div');
        buttonContainer.style.cssText = `
            margin-top: 20px;
            display: flex;
            gap: 15px;
        `;

        const captureButton = document.createElement('button');
        captureButton.textContent = 'Capturar foto';
        captureButton.style.cssText = `
            padding: 12px 30px;
            background-color: #147c84;
            color: white;
            border: none;
            border-radius: 5px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
        `;

        const cancelButton = document.createElement('button');
        cancelButton.textContent = 'Cancelar';
        cancelButton.style.cssText = `
            padding: 12px 30px;
            background-color: #6c757d;
            color: white;
            border: none;
            border-radius: 5px;
            font-size: 16px;
            cursor: pointer;
        `;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Crear contenedor para la vista previa de la foto capturada
        const previewContainer = document.createElement('div');
        previewContainer.style.cssText = `
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
        `;

        const capturedImage = document.createElement('img');
        capturedImage.style.cssText = `
            max-width: 90%;
            max-height: 70vh;
            border: 3px solid #147c84;
            border-radius: 10px;
            background: white;
        `;

        const previewButtonContainer = document.createElement('div');
        previewButtonContainer.style.cssText = `
            margin-top: 20px;
            display: flex;
            gap: 15px;
        `;

        const confirmButton = document.createElement('button');
        confirmButton.textContent = 'Confirmar foto';
        confirmButton.style.cssText = `
            padding: 12px 30px;
            background-color: #28a745;
            color: white;
            border: none;
            border-radius: 5px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
        `;

        const retakeButton = document.createElement('button');
        retakeButton.textContent = 'Volver a tomar';
        retakeButton.style.cssText = `
            padding: 12px 30px;
            background-color: #ffc107;
            color: #333;
            border: none;
            border-radius: 5px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
        `;

        const cancelPreviewButton = document.createElement('button');
        cancelPreviewButton.textContent = 'Cancelar';
        cancelPreviewButton.style.cssText = `
            padding: 12px 30px;
            background-color: #6c757d;
            color: white;
            border: none;
            border-radius: 5px;
            font-size: 16px;
            cursor: pointer;
        `;

        // Variable para almacenar el blob de la foto capturada
        let capturedBlob = null;
        let currentStream = stream; // Guardar referencia al stream actual

        // Capturar foto
        captureButton.addEventListener('click', () => {
            // Ajustar canvas al tamaño del video
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            
            // Dibujar frame actual del video en el canvas
            ctx.drawImage(video, 0, 0);
            
            // Detener el stream de la cámara temporalmente (se puede reiniciar)
            currentStream.getTracks().forEach(track => track.stop());
            
            // Convertir canvas a blob y mostrar vista previa
            canvas.toBlob((blob) => {
                capturedBlob = blob;
                const imageUrl = URL.createObjectURL(blob);
                capturedImage.src = imageUrl;
                
                // Ocultar video y botones de captura
                video.style.display = 'none';
                buttonContainer.style.display = 'none';
                
                // Mostrar vista previa
                previewContainer.style.display = 'flex';
            }, 'image/jpeg', 0.9);
        });

        // Confirmar foto
        confirmButton.addEventListener('click', () => {
            if (capturedBlob) {
                const fileName = type === 'foto' ? 'foto.jpg' : 'identificacion.jpg';
                const file = new File([capturedBlob], fileName, { type: 'image/jpeg' });
                
                // Crear un DataTransfer para asignar el archivo al input
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(file);
                inputElement.files = dataTransfer.files;
                
                // Disparar evento change para actualizar la etiqueta
                inputElement.dispatchEvent(new Event('change', { bubbles: true }));
                
                // Liberar URL del objeto
                if (capturedImage.src && capturedImage.src.startsWith('blob:')) {
                    URL.revokeObjectURL(capturedImage.src);
                }
                
                // Asegurar que el stream esté detenido
                if (currentStream) {
                    currentStream.getTracks().forEach(track => track.stop());
                }
                
                // Cerrar modal
                cameraModal.remove();
            }
        });

        // Volver a tomar foto
        retakeButton.addEventListener('click', async () => {
            // Liberar URL del objeto anterior
            if (capturedImage.src && capturedImage.src.startsWith('blob:')) {
                URL.revokeObjectURL(capturedImage.src);
                capturedImage.src = '';
            }
            
            // Limpiar blob anterior
            capturedBlob = null;
            
            // Ocultar vista previa
            previewContainer.style.display = 'none';
            
            // Reiniciar cámara
            try {
                // Detener stream anterior si existe
                if (currentStream) {
                    currentStream.getTracks().forEach(track => track.stop());
                }
                
                // Obtener nuevo stream
                const newStream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: facingMode,
                        width: { ideal: 1280 },
                        height: { ideal: 720 }
                    }
                });
                
                // Actualizar referencia al stream
                currentStream = newStream;
                video.srcObject = newStream;
                
                // Mostrar video y botones de captura
                video.style.display = 'block';
                buttonContainer.style.display = 'flex';
            } catch (error) {
                console.error('Error al reiniciar la cámara:', error);
                // Si falla, cerrar el modal y ofrecer elegir archivo
                cameraModal.remove();
                await Swal.fire({
                    icon: 'warning',
                    title: 'Error al reiniciar',
                    text: 'No se pudo reiniciar la cámara. Puedes elegir un archivo en su lugar.',
                    confirmButtonColor: '#147c84',
                    confirmButtonText: 'Elegir archivo'
                });
                inputElement.click();
            }
        });

        // Cancelar desde la vista previa
        cancelPreviewButton.addEventListener('click', () => {
            // Liberar URL del objeto
            if (capturedImage.src && capturedImage.src.startsWith('blob:')) {
                URL.revokeObjectURL(capturedImage.src);
            }
            // Detener stream si existe
            if (currentStream) {
                currentStream.getTracks().forEach(track => track.stop());
            }
            cameraModal.remove();
        });

        // Cancelar desde la cámara
        cancelButton.addEventListener('click', () => {
            if (currentStream) {
                currentStream.getTracks().forEach(track => track.stop());
            }
            cameraModal.remove();
        });

        // Ensamblar elementos
        previewButtonContainer.appendChild(confirmButton);
        previewButtonContainer.appendChild(retakeButton);
        previewButtonContainer.appendChild(cancelPreviewButton);
        previewContainer.appendChild(capturedImage);
        previewContainer.appendChild(previewButtonContainer);
        
        buttonContainer.appendChild(captureButton);
        buttonContainer.appendChild(cancelButton);
        
        cameraModal.appendChild(video);
        cameraModal.appendChild(buttonContainer);
        cameraModal.appendChild(previewContainer);
        document.body.appendChild(cameraModal);

    } catch (error) {
        console.error('Error al acceder a la cámara:', error);
        
        let errorMessage = 'No se pudo acceder a la cámara.';
        let errorDetails = '';
        
        // Detectar tipo específico de error
        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
            errorMessage = 'Permiso denegado';
            errorDetails = 'No se otorgaron los permisos para acceder a la cámara. Por favor, permite el acceso en la configuración de tu navegador.';
        } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
            errorMessage = 'Cámara no encontrada';
            errorDetails = 'No se encontró ninguna cámara conectada a tu dispositivo.';
        } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
            errorMessage = 'Cámara en uso';
            errorDetails = 'La cámara está siendo usada por otra aplicación. Cierra otras aplicaciones que puedan estar usando la cámara.';
        } else if (error.name === 'OverconstrainedError' || error.name === 'ConstraintNotSatisfiedError') {
            errorMessage = 'Configuración no soportada';
            errorDetails = 'Tu cámara no soporta las configuraciones requeridas.';
        } else if (error.message && error.message.includes('secure context')) {
            errorMessage = 'Conexión no segura';
            errorDetails = 'El acceso a la cámara requiere HTTPS. Por favor, accede a la aplicación mediante: <code>https://' + window.location.hostname + window.location.pathname + '</code>';
        } else {
            errorDetails = 'Asegúrate de otorgar los permisos necesarios y que la cámara esté disponible.';
        }
        
        await Swal.fire({
            icon: 'error',
            title: errorMessage,
            html: `
                <p>${errorDetails}</p>
                ${error.name === 'NotAllowedError' ? '<p style="font-size: 12px; color: #999; margin-top: 10px;"><strong>Ayuda:</strong> Haz clic en el ícono de candado o información en la barra de direcciones y permite el acceso a la cámara.</p>' : ''}
            `,
            confirmButtonColor: '#147c84',
            confirmButtonText: 'Elegir archivo',
            showCancelButton: true,
            cancelButtonText: 'Cerrar',
            cancelButtonColor: '#6c757d'
        }).then((result) => {
            if (result.isConfirmed) {
                inputElement.click();
            }
        });
    }
}

// Actualizar etiqueta de adjunto
function updateAttachmentLabel(buttonId, fileName) {
    const button = document.getElementById(buttonId);
    const parent = button.closest('.attachment-group');
    const label = parent.querySelector('.attachment-label');
    
    if (label && fileName) {
        const originalText = label.textContent;
        label.textContent = fileName.length > 30 ? fileName.substring(0, 30) + '...' : fileName;
        label.title = fileName;
    }
}

// Enviar formulario
async function submitForm() {
    try {
        const form = document.getElementById('formularioRegistro');
        const formData = new FormData(form);
        
        // Obtener datos del formulario
        // Usar fecha local para evitar problemas de zona horaria
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const fecha = `${year}-${month}-${day}`; // YYYY-MM-DD (fecha local)
        const hora = now.toTimeString().split(' ')[0].substring(0, 8); // HH:mm:ss
        
        const data = {
            Nombre: document.getElementById('nombre').value.trim(),
            Compania: document.getElementById('compania').value.trim(),
            NumeroSerieIdentificacionOficial: document.getElementById('identificacion').value.trim(),
            Contacto: document.getElementById('contacto').value.trim(),
            DepartamentoVisita: document.getElementById('departamento').value.trim(),
            NumeroGafete: parseInt(document.getElementById('gafete').value.trim()) || 0,
            Fecha: fecha,
            HoraEntrada: hora
        };
        
        // Validar datos requeridos
        if (!data.Nombre || !data.Compania || !data.NumeroSerieIdentificacionOficial || 
            !data.Contacto || !data.DepartamentoVisita || !data.NumeroGafete) {
            await Swal.fire({
                icon: 'warning',
                title: 'Campos requeridos',
                text: 'Por favor, complete todos los campos requeridos',
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Entendido'
            });
            return;
        }
        
        let response;
        let result;
        let visitaId = editingId; // Si estamos editando, usar el ID existente
        
        // Si estamos editando, actualizar visita (los archivos se subirán después con el ID)
        if (editingId) {
            // Obtener archivos
            const fotoFile = document.getElementById('fotoVisitante').files[0];
            const identificacionFile = document.getElementById('identificacionVisitante').files[0];
            
            // Subir archivos si existen (usando el ID de la visita)
            if (fotoFile) {
                const fotoPath = await uploadFile(fotoFile, 'foto', editingId);
                if (fotoPath) {
                    data.FotoVisitante = fotoPath;
                }
            }
            
            if (identificacionFile) {
                const identificacionPath = await uploadFile(identificacionFile, 'identificacion', editingId);
                if (identificacionPath) {
                    data.IdentificacionVisitante = identificacionPath;
                }
            }
            
            // Actualizar visita
            response = await fetch(`PHP/api_visitas.php?id=${editingId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            result = await response.json();
            
            if (result.success) {
                await Swal.fire({
                    icon: 'success',
                    title: '¡Éxito!',
                    text: 'Visita actualizada exitosamente',
                    confirmButtonColor: SwalConfig.confirmButtonColor,
                    confirmButtonText: 'Aceptar'
                });
                resetForm();
                // Cambiar a la lista de visitas
                document.getElementById('btnLista').click();
            } else {
                await Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'Error al actualizar la visita: ' + result.error,
                    confirmButtonColor: SwalConfig.confirmButtonColor,
                    confirmButtonText: 'Aceptar'
                });
            }
        } else {
            // Crear visita PRIMERO (sin archivos todavía)
            response = await fetch('PHP/api_visitas.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            result = await response.json();
            
            if (!result.success) {
                await Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'Error al registrar la visita: ' + result.error,
                    confirmButtonColor: SwalConfig.confirmButtonColor,
                    confirmButtonText: 'Aceptar'
                });
                return;
            }
            
            // Obtener el ID de la visita creada
            visitaId = result.id;
            
            if (!visitaId) {
                await Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'No se pudo obtener el ID de la visita creada',
                    confirmButtonColor: SwalConfig.confirmButtonColor,
                    confirmButtonText: 'Aceptar'
                });
                return;
            }
            
            // Ahora subir los archivos asociados al ID de la visita
            const fotoFile = document.getElementById('fotoVisitante').files[0];
            const identificacionFile = document.getElementById('identificacionVisitante').files[0];
            
            let fotoPath = null;
            let identificacionPath = null;
            
            if (fotoFile) {
                fotoPath = await uploadFile(fotoFile, 'foto', visitaId);
            }
            
            if (identificacionFile) {
                identificacionPath = await uploadFile(identificacionFile, 'identificacion', visitaId);
            }
            
            // Si se subieron archivos, actualizar la visita con las rutas
            if (fotoPath || identificacionPath) {
                const updateData = {};
                if (fotoPath) updateData.FotoVisitante = fotoPath;
                if (identificacionPath) updateData.IdentificacionVisitante = identificacionPath;
                
                const updateResponse = await fetch(`PHP/api_visitas.php?id=${visitaId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(updateData)
                });
                
                const updateResult = await updateResponse.json();
                if (!updateResult.success) {
                    console.error('Error al actualizar rutas de archivos:', updateResult.error);
                }
            }
            
            await Swal.fire({
                icon: 'success',
                title: '¡Éxito!',
                text: 'Visita registrada exitosamente',
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Aceptar'
            });
            resetForm();
            // Cambiar a la lista de visitas
            document.getElementById('btnLista').click();
        }
        
    } catch (error) {
        console.error('Error al enviar formulario:', error);
        await Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Error al procesar la visita: ' + error.message,
            confirmButtonColor: SwalConfig.confirmButtonColor,
            confirmButtonText: 'Aceptar'
        });
    }
}

// Subir archivo
async function uploadFile(file, type, visitaId = null) {
    try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', type);
        if (visitaId) {
            formData.append('visita_id', visitaId);
        }
        
        const response = await fetch('PHP/upload_file.php', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            return result.path;
        } else {
            console.error('Error al subir archivo:', result.error);
            return null;
        }
    } catch (error) {
        console.error('Error al subir archivo:', error);
        return null;
    }
}

// Resetear formulario
function resetForm() {
    const form = document.getElementById('formularioRegistro');
    form.reset();
    editingId = null;
    
    // Restaurar texto del botón de submit
    const submitButton = document.querySelector('.btn-submit');
    if (submitButton) {
        submitButton.textContent = 'Registrar';
    }
    
    // Limpiar etiquetas de adjuntos
    const attachmentLabels = document.querySelectorAll('.attachment-label');
    attachmentLabels.forEach(label => {
        // Restaurar el texto original
        if (label.previousElementSibling && label.previousElementSibling.id === 'btnFoto') {
            label.textContent = 'Adjuntar Foto Visitante';
        } else if (label.previousElementSibling && label.previousElementSibling.id === 'btnIdentificacion') {
            label.textContent = 'Adjuntar Identificación Visitante';
        }
        label.title = '';
    });
}

// Configurar tabla
function setupTable() {
    // Los event listeners se agregarán dinámicamente cuando se carguen las visitas
}

// Cargar visitas
async function loadVisitas() {
    try {
        const response = await fetch('PHP/api_visitas.php');
        const result = await response.json();
        
        if (result.success) {
            visitas = result.data;
            renderTable(visitas);
        } else {
            console.error('Error al cargar visitas:', result.error);
            await Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'Error al cargar visitas: ' + result.error,
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Aceptar'
            });
        }
    } catch (error) {
        console.error('Error al cargar visitas:', error);
        await Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Error al cargar visitas: ' + error.message,
            confirmButtonColor: SwalConfig.confirmButtonColor,
            confirmButtonText: 'Aceptar'
        });
    }
}

// Renderizar tabla
function renderTable(visitasData) {
    const tbody = document.querySelector('.visitas-table tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (visitasData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="12" style="text-align: center; padding: 20px;">No hay visitas registradas</td></tr>';
        return;
    }
    
    visitasData.forEach(visita => {
        const row = createTableRow(visita);
        tbody.appendChild(row);
    });
}

// Crear fila de tabla
function createTableRow(visita) {
    const tr = document.createElement('tr');
    
    // Formatear fecha
    const fecha = formatDate(visita.Fecha);
    
    // Formatear horas
    const horaEntrada = formatTime(visita.HoraEntrada);
    const horaSalida = visita.HoraSalida ? formatTime(visita.HoraSalida) : '-';
    
    // Formatear entregado gafete
    const entregadoGafete = visita.EntregadoGafete ? 'Sí' : 'No';
    
    // Nombre del contacto
    const nombreContacto = visita.NombreContacto || visita.Contacto || '-';
    
    tr.innerHTML = `
        <td>${visita.ID}</td>
        <td>${fecha}</td>
        <td>
            <div class="nombre-cell">
                ${visita.Nombre}
                <button class="btn-ver" onclick="viewVisita(${visita.ID})">Ver</button>
            </div>
        </td>
        <td>${visita.Compania}</td>
        <td>${visita.NumeroSerieIdentificacionOficial}</td>
        <td>${visita.DepartamentoVisita}</td>
        <td>${nombreContacto}</td>
        <td>${visita.NumeroGafete}</td>
        <td>${horaEntrada}</td>
        <td>${horaSalida}</td>
        <td>${entregadoGafete}</td>
        <td>
            <div class="actions-cell">
                ${!visita.HoraSalida ? `
                    <button class="btn-action" title="Marcar Salida" onclick="marcarSalida(${visita.ID})">
                        <img src="IMG/Salida.png" alt="Salida">
                    </button>
                ` : ''}
                <button class="btn-action" title="Editar" onclick="editVisita(${visita.ID})">
                    <img src="IMG/Editar.png" alt="Editar">
                </button>
                <button class="btn-action" title="Eliminar" onclick="deleteVisita(${visita.ID})">
                    <img src="IMG/Eliminar.png" alt="Eliminar">
                </button>
            </div>
        </td>
    `;
    
    return tr;
}

// Formatear fecha
function formatDate(dateString) {
    if (!dateString) return '-';
    
    // Si viene en formato YYYY-MM-DD, parsearlo correctamente para evitar problemas de zona horaria
    if (dateString.includes('-') && dateString.length === 10) {
        const parts = dateString.split('-');
        const year = parts[0];
        const month = parts[1];
        const day = parts[2];
        return `${day}/${month}/${year}`;
    }
    
    // Si viene en otro formato, usar Date normal
    const date = new Date(dateString);
    // Verificar que la fecha sea válida
    if (isNaN(date.getTime())) {
        return dateString; // Retornar el string original si no es una fecha válida
    }
    
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

// Formatear hora
function formatTime(timeString) {
    if (!timeString) return '-';
    // Si viene como HH:mm:ss, tomar solo HH:mm
    if (timeString.includes(':')) {
        const parts = timeString.split(':');
        const hours = parseInt(parts[0]);
        const minutes = parts[1];
        const ampm = hours >= 12 ? 'p.m' : 'a.m';
        const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);
        return `${displayHours}:${minutes} ${ampm}`;
    }
    return timeString;
}

// Ver visita
function viewVisita(id) {
    const visita = visitas.find(v => v.ID === id);
    if (!visita) {
        Swal.fire({
            icon: 'warning',
            title: 'Visita no encontrada',
            text: 'No se pudo encontrar la visita solicitada',
            confirmButtonColor: SwalConfig.confirmButtonColor,
            confirmButtonText: 'Aceptar'
        });
        return;
    }
    
    // Crear modal para mostrar los detalles y las imágenes
    const modal = document.createElement('div');
    modal.className = 'modal-visita';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.7);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
    `;
    
    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
        background-color: white;
        padding: 30px;
        border-radius: 10px;
        max-width: 800px;
        max-height: 90vh;
        overflow-y: auto;
        position: relative;
    `;
    
    let contentHTML = `
        <button onclick="this.closest('.modal-visita').remove()" style="position: absolute; top: 10px; right: 10px; background: #147c84; color: white; border: none; border-radius: 5px; padding: 5px 10px; cursor: pointer; font-size: 18px;">&times;</button>
        <h2 style="color: #147c84; margin-bottom: 20px;">Detalles de la Visita #${visita.ID}</h2>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
            <div><strong>Nombre:</strong> ${visita.Nombre}</div>
            <div><strong>Compañía:</strong> ${visita.Compania}</div>
            <div><strong>N. de Identificación:</strong> ${visita.NumeroSerieIdentificacionOficial}</div>
            <div><strong>Contacto:</strong> ${visita.NombreContacto || visita.Contacto || '-'}</div>
            <div><strong>Departamento:</strong> ${visita.DepartamentoVisita}</div>
            <div><strong>Número de Gafete:</strong> ${visita.NumeroGafete}</div>
            <div><strong>Fecha:</strong> ${formatDate(visita.Fecha)}</div>
            <div><strong>Hora de Entrada:</strong> ${formatTime(visita.HoraEntrada)}</div>
            ${visita.HoraSalida ? `<div><strong>Hora de Salida:</strong> ${formatTime(visita.HoraSalida)}</div>` : ''}
            <div><strong>Entregó Gafete:</strong> ${visita.EntregadoGafete ? 'Sí' : 'No'}</div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 20px;">
    `;
    
    // Mostrar foto si existe
    if (visita.FotoVisitante) {
        contentHTML += `
            <div>
                <h3 style="color: #147c84; margin-bottom: 10px;">Foto del Visitante</h3>
                <div style="width: 300px; height: 300px; border: 2px solid #147c84; border-radius: 5px; overflow: hidden; display: flex; align-items: center; justify-content: center; background: #f5f5f5; cursor: pointer;" onclick="window.open('${visita.FotoVisitante}', '_blank')">
                    <img src="${visita.FotoVisitante}" alt="Foto del visitante" 
                         style="max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain;">
                </div>
            </div>
        `;
    } else {
        contentHTML += `
            <div>
                <h3 style="color: #147c84; margin-bottom: 10px;">Foto del Visitante</h3>
                <div style="width: 300px; height: 300px; display: flex; align-items: center; justify-content: center; border: 2px dashed #ccc; border-radius: 5px; color: #999; background: #f5f5f5;">
                    No hay foto disponible
                </div>
            </div>
        `;
    }
    
    // Mostrar identificación si existe
    if (visita.IdentificacionVisitante) {
        contentHTML += `
            <div>
                <h3 style="color: #147c84; margin-bottom: 10px;">Identificación del Visitante</h3>
                <div style="width: 300px; height: 300px; border: 2px solid #147c84; border-radius: 5px; overflow: hidden; display: flex; align-items: center; justify-content: center; background: #f5f5f5; cursor: pointer;" onclick="window.open('${visita.IdentificacionVisitante}', '_blank')">
                    <img src="${visita.IdentificacionVisitante}" alt="Identificación del visitante" 
                         style="max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain;">
                </div>
            </div>
        `;
    } else {
        contentHTML += `
            <div>
                <h3 style="color: #147c84; margin-bottom: 10px;">Identificación del Visitante</h3>
                <div style="width: 300px; height: 300px; display: flex; align-items: center; justify-content: center; border: 2px dashed #ccc; border-radius: 5px; color: #999; background: #f5f5f5;">
                    No hay identificación disponible
                </div>
            </div>
        `;
    }
    
    contentHTML += `</div>`;
    
    modalContent.innerHTML = contentHTML;
    modal.appendChild(modalContent);
    
    // Cerrar modal al hacer clic fuera
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
    document.body.appendChild(modal);
}

// Editar visita - Modal
function editVisita(id) {
    const visita = visitas.find(v => v.ID === id);
    if (!visita) {
        Swal.fire({
            icon: 'warning',
            title: 'Visita no encontrada',
            text: 'No se pudo encontrar la visita solicitada',
            confirmButtonColor: SwalConfig.confirmButtonColor,
            confirmButtonText: 'Aceptar'
        });
        return;
    }
    
    // Crear modal de edición
    const modal = document.createElement('div');
    modal.className = 'modal-edit-visita';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(0, 0, 0, 0.7);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
        overflow-y: auto;
    `;
    
    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
        background-color: white;
        padding: 30px;
        border-radius: 10px;
        max-width: 800px;
        width: 90%;
        max-height: 90vh;
        overflow-y: auto;
        position: relative;
        margin: 20px;
    `;
    
    modalContent.innerHTML = `
        <button class="btn-close-modal" style="position: absolute; top: 10px; right: 10px; background: #147c84; color: white; border: none; border-radius: 5px; padding: 5px 15px; cursor: pointer; font-size: 20px; font-weight: bold;">&times;</button>
        <h2 style="color: #147c84; margin-bottom: 20px;">Editar Visita #${visita.ID}</h2>
        <form id="formEditVisita" style="display: grid; gap: 15px;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Nombre *</label>
                    <input type="text" id="editNombre" value="${visita.Nombre || ''}" required
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                </div>
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Compañía *</label>
                    <input type="text" id="editCompania" value="${visita.Compania || ''}" required
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                </div>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">N. de Identificación Oficial *</label>
                    <input type="text" id="editIdentificacion" value="${visita.NumeroSerieIdentificacionOficial || ''}" required
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                </div>
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Contacto *</label>
                    <input type="text" id="editContacto" value="${visita.Contacto || ''}" required
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                </div>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Dpto. al que visita *</label>
                    <input type="text" id="editDepartamento" value="${visita.DepartamentoVisita || ''}" required
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                </div>
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Número de Gafete *</label>
                    <input type="number" id="editGafete" value="${visita.NumeroGafete || ''}" required
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                </div>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Fecha</label>
                    <input type="date" id="editFecha" value="${visita.Fecha || ''}" required
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                </div>
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Hora de Entrada</label>
                    <input type="time" id="editHoraEntrada" value="${visita.HoraEntrada ? visita.HoraEntrada.substring(0, 5) : ''}" required
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                </div>
            </div>
            
            ${visita.HoraSalida ? `
            <div>
                <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Hora de Salida</label>
                <input type="time" id="editHoraSalida" value="${visita.HoraSalida ? visita.HoraSalida.substring(0, 5) : ''}"
                       style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
            </div>
            ` : ''}
            
            <div>
                <label style="display: block; margin-bottom: 10px; color: #333; font-weight: 500;">¿Entregó gafete? *</label>
                <div style="display: flex; gap: 20px; align-items: center;">
                    <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 16px; color: #333;">
                        <input type="radio" name="editEntregadoGafete" value="1" ${visita.EntregadoGafete ? 'checked' : ''}
                               style="width: 20px; height: 20px; cursor: pointer; accent-color: #147c84;">
                        Sí
                    </label>
                    <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 16px; color: #333;">
                        <input type="radio" name="editEntregadoGafete" value="0" ${!visita.EntregadoGafete ? 'checked' : ''}
                               style="width: 20px; height: 20px; cursor: pointer; accent-color: #147c84;">
                        No
                    </label>
                </div>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 10px;">
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Foto Visitante</label>
                    <input type="file" id="editFotoVisitante" accept="image/*"
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                    ${visita.FotoVisitante ? `<small style="color: #666; display: block; margin-top: 5px;">Archivo actual: ${visita.FotoVisitante.split('/').pop()}</small>` : ''}
                    <button type="button" id="btnEditFotoCamara" 
                            style="margin-top: 5px; padding: 6px 12px; background: #147c84; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 14px;">
                        📷 Tomar foto
                    </button>
                </div>
                <div>
                    <label style="display: block; margin-bottom: 5px; color: #333; font-weight: 500;">Identificación Visitante</label>
                    <input type="file" id="editIdentificacionVisitante" accept="image/*"
                           style="width: 100%; padding: 8px; border: 2px solid #147c84; border-radius: 5px; box-sizing: border-box;">
                    ${visita.IdentificacionVisitante ? `<small style="color: #666; display: block; margin-top: 5px;">Archivo actual: ${visita.IdentificacionVisitante.split('/').pop()}</small>` : ''}
                    <button type="button" id="btnEditIdentificacionCamara"
                            style="margin-top: 5px; padding: 6px 12px; background: #147c84; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 14px;">
                        📷 Tomar foto
                    </button>
                </div>
            </div>
            
            <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px;">
                <button type="button" class="btn-cancel-edit" 
                        style="padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;">
                    Cancelar
                </button>
                <button type="submit" 
                        style="padding: 10px 20px; background: #147c84; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; font-weight: bold;">
                    Guardar Cambios
                </button>
            </div>
        </form>
    `;
    
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
    
    // Event listeners
    const btnClose = modal.querySelector('.btn-close-modal');
    const btnCancel = modal.querySelector('.btn-cancel-edit');
    const formEdit = modal.querySelector('#formEditVisita');
    
    const closeModal = () => {
        modal.remove();
    };
    
    btnClose.addEventListener('click', closeModal);
    btnCancel.addEventListener('click', closeModal);
    
    // Cerrar modal al hacer clic fuera
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeModal();
        }
    });
    
    // No se necesita manejo especial para los radio buttons, funcionan de forma nativa
    
    // Event listeners para los botones de cámara en el modal de edición
    const btnEditFotoCamara = modal.querySelector('#btnEditFotoCamara');
    const btnEditIdentificacionCamara = modal.querySelector('#btnEditIdentificacionCamara');
    const editFotoInput = modal.querySelector('#editFotoVisitante');
    const editIdentificacionInput = modal.querySelector('#editIdentificacionVisitante');

    if (btnEditFotoCamara) {
        btnEditFotoCamara.addEventListener('click', function() {
            openCamera('foto', editFotoInput, 'btnEditFoto');
        });
    }

    if (btnEditIdentificacionCamara) {
        btnEditIdentificacionCamara.addEventListener('click', function() {
            openCamera('identificacion', editIdentificacionInput, 'btnEditIdentificacion');
        });
    }
    
    // Manejar envío del formulario
    formEdit.addEventListener('submit', async function(e) {
        e.preventDefault();
        await updateVisitaFromModal(id, modal);
    });
    
    // Enfocar el primer campo
    modal.querySelector('#editNombre').focus();
}

// Actualizar visita desde el modal
async function updateVisitaFromModal(id, modal) {
    try {
        const data = {
            Nombre: document.getElementById('editNombre').value.trim(),
            Compania: document.getElementById('editCompania').value.trim(),
            NumeroSerieIdentificacionOficial: document.getElementById('editIdentificacion').value.trim(),
            Contacto: document.getElementById('editContacto').value.trim(),
            DepartamentoVisita: document.getElementById('editDepartamento').value.trim(),
            NumeroGafete: parseInt(document.getElementById('editGafete').value.trim()) || 0,
            Fecha: document.getElementById('editFecha').value,
            HoraEntrada: document.getElementById('editHoraEntrada').value + ':00',
            EntregadoGafete: parseInt(modal.querySelector('input[name="editEntregadoGafete"]:checked')?.value || '0') || 0
        };
        
        // Agregar hora de salida si existe
        const horaSalida = document.getElementById('editHoraSalida');
        if (horaSalida && horaSalida.value) {
            data.HoraSalida = horaSalida.value + ':00';
        }
        
        // Validar datos requeridos
        if (!data.Nombre || !data.Compania || !data.NumeroSerieIdentificacionOficial || 
            !data.Contacto || !data.DepartamentoVisita || !data.NumeroGafete) {
            await Swal.fire({
                icon: 'warning',
                title: 'Campos requeridos',
                text: 'Por favor, complete todos los campos requeridos',
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Entendido'
            });
            return;
        }
        
        // Subir archivos si existen
        const fotoFile = document.getElementById('editFotoVisitante').files[0];
        const identificacionFile = document.getElementById('editIdentificacionVisitante').files[0];
        
        if (fotoFile) {
            const fotoPath = await uploadFile(fotoFile, 'foto', id);
            if (fotoPath) {
                data.FotoVisitante = fotoPath;
            }
        }
        
        if (identificacionFile) {
            const identificacionPath = await uploadFile(identificacionFile, 'identificacion', id);
            if (identificacionPath) {
                data.IdentificacionVisitante = identificacionPath;
            }
        }
        
        // Enviar actualización
        const response = await fetch(`PHP/api_visitas.php?id=${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        // Cerrar el modal ANTES de mostrar la alerta
        modal.remove();
        
        // Esperar un pequeño delay para asegurar que el modal se cierre completamente
        await new Promise(resolve => setTimeout(resolve, 300));
        
        if (result.success) {
            await Swal.fire({
                icon: 'success',
                title: '¡Éxito!',
                text: 'Visita actualizada exitosamente',
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Aceptar'
            });
            
            // Recargar visitas
            await loadVisitas();
        } else {
            await Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'Error al actualizar la visita: ' + result.error,
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Aceptar'
            });
        }
    } catch (error) {
        console.error('Error al actualizar visita:', error);
        
        // Cerrar el modal ANTES de mostrar la alerta de error
        if (modal && modal.parentNode) {
            modal.remove();
            // Esperar un pequeño delay para asegurar que el modal se cierre completamente
            await new Promise(resolve => setTimeout(resolve, 300));
        }
        
        await Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Error al actualizar la visita: ' + error.message,
            confirmButtonColor: SwalConfig.confirmButtonColor,
            confirmButtonText: 'Aceptar'
        });
    }
}

// Marcar salida
async function marcarSalida(id) {
    const confirmResult = await Swal.fire({
        icon: 'question',
        title: 'Marcar Salida',
        text: '¿Desea marcar la salida de esta visita?',
        showCancelButton: true,
        confirmButtonColor: SwalConfig.confirmButtonColor,
        cancelButtonColor: SwalConfig.cancelButtonColor,
        confirmButtonText: 'Sí, marcar salida',
        cancelButtonText: 'Cancelar'
    });
    
    if (!confirmResult.isConfirmed) {
        return;
    }
    
    const entregadoGafeteResult = await Swal.fire({
        icon: 'question',
        title: 'Entrega de Gafete',
        text: '¿El visitante entregó el gafete?',
        showCancelButton: true,
        confirmButtonColor: SwalConfig.confirmButtonColor,
        cancelButtonColor: SwalConfig.cancelButtonColor,
        confirmButtonText: 'Sí, entregó',
        cancelButtonText: 'No entregó'
    });
    
    const entregadoGafete = entregadoGafeteResult.isConfirmed;
    
    try {
        const response = await fetch('PHP/api_visitas.php?action=marcar_salida', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                id: id,
                entregado_gafete: entregadoGafete
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            await Swal.fire({
                icon: 'success',
                title: '¡Éxito!',
                text: 'Salida marcada exitosamente',
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Aceptar'
            });
            await loadVisitas();
        } else {
            await Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'Error al marcar salida: ' + result.error,
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Aceptar'
            });
        }
    } catch (error) {
        console.error('Error al marcar salida:', error);
        await Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Error al marcar salida: ' + error.message,
            confirmButtonColor: SwalConfig.confirmButtonColor,
            confirmButtonText: 'Aceptar'
        });
    }
}

// Eliminar visita
async function deleteVisita(id) {
    const confirmResult = await Swal.fire({
        icon: 'warning',
        title: '¿Está seguro?',
        text: 'Esta acción eliminará permanentemente esta visita. ¿Desea continuar?',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: SwalConfig.cancelButtonColor,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });
    
    if (!confirmResult.isConfirmed) {
        return;
    }
    
    try {
        const response = await fetch(`PHP/api_visitas.php?id=${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            await Swal.fire({
                icon: 'success',
                title: '¡Éxito!',
                text: 'Visita eliminada exitosamente',
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Aceptar'
            });
            await loadVisitas();
        } else {
            await Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'Error al eliminar visita: ' + result.error,
                confirmButtonColor: SwalConfig.confirmButtonColor,
                confirmButtonText: 'Aceptar'
            });
        }
    } catch (error) {
        console.error('Error al eliminar visita:', error);
        await Swal.fire({
            icon: 'error',
            title: 'Error',
            text: 'Error al eliminar visita: ' + error.message,
            confirmButtonColor: SwalConfig.confirmButtonColor,
            confirmButtonText: 'Aceptar'
        });
    }
}
