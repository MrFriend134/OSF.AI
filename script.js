// ==========================================
// CONFIGURACIÓN DE LA API DE GOOGLE
// ==========================================
// ¡IMPORTANTE! REEMPLAZA 'AQUI_TU_API_KEY' CON LA CLAVE REAL QUE OB TUVISTE EN GOOGLE AI STUDIO.
const API_KEY = 'AIzaSyArPJnOwzeDJme45H5Kf56ObUPI4LWx_5E'; 

// Usamos el modelo Gemini Pro, optimizado para texto y código.
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${API_KEY}`;

// Referencias a los elementos del HTML
const chatBox = document.getElementById('chat-box');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');

// ==========================================
// FUNCIONES DE LA INTERFAZ
// ==========================================

/**
 * Agrega un mensaje al chat.
 * @param {string} text - El contenido del mensaje.
 * @param {string} sender - 'user' o 'bot'.
 * @param {boolean} isLoading - Si es verdadero, muestra la animación de carga.
 */
function addMessage(text, sender, isLoading = false) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', `${sender}-message`);
    
    if (isLoading) {
        messageDiv.innerHTML = '<div class="loading"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>';
        messageDiv.id = 'loading-message';
    } else if (sender === 'bot') {
        // FORMATEO BÁSICO DE CÓDIGO:
        // La IA devuelve el código entre triple comilla invertida (```).
        // Usamos una expresión regular (Regex) para envolver eso en etiquetas <pre><code> HTML.
        let formattedText = text.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
        
        // Convertimos los saltos de línea normales en etiquetas <br> para el texto que no es código.
        // Nota: Esto es una implementación simple. Para un resaltado de sintaxis real (colores en el código),
        // se necesitarían librerías externas como Prism.js o Highlight.js.
        formattedText = formattedText.replace(/\n/g, '<br>');
        
        messageDiv.innerHTML = formattedText;
    } else {
        // Mensaje del usuario (texto plano para seguridad)
        messageDiv.textContent = text;
    }
    
    chatBox.appendChild(messageDiv);
    // Hace scroll automático hacia abajo para ver el último mensaje
    scrollToBottom();
}

function scrollToBottom() {
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Elimina el mensaje de animación de carga
function removeLoadingMessage() {
    const loadingMessage = document.getElementById('loading-message');
    if (loadingMessage) {
        loadingMessage.remove();
    }
}

// Habilita o deshabilita el input y el botón mientras la IA piensa
function setInputState(enabled) {
    userInput.disabled = !enabled;
    sendBtn.disabled = !enabled;
    if (enabled) {
        userInput.focus();
    }
}

// ==========================================
// LÓGICA PRINCIPAL Y CONEXIÓN A LA API
// ==========================================

async function handleSend() {
    const text = userInput.value.trim();
    if (!text) return; // No enviar si está vacío

    // 1. Mostrar el mensaje del usuario en el chat
    addMessage(text, 'user');
    userInput.value = '';
    setInputState(false); // Bloquear input

    // 2. Mostrar indicador de "Escribiendo..."
    addMessage('', 'bot', true);

    try {
        // 3. Preparar el "prompt" (la instrucción) para Google Gemini
        // Le damos una "personalidad" para que se enfoque en generar buen código.
        const systemPrompt = "Eres OSF AI, un asistente de programación de alto nivel. Tu tarea principal es generar código robusto, limpio y profesional basado en las peticiones del usuario. Si la respuesta requiere código, utiliza siempre bloques de código con triple comilla invertida (```lenguaje ... ```). Proporciona explicaciones concisas.";
        
        const requestBody = {
            contents: [{
                parts: [{
                    text: `${systemPrompt}\n\nPetición del usuario: ${text}`
                }]
            }],
            generationConfig: {
                // maxOutputTokens alto para permitir respuestas largas (código extenso)
                maxOutputTokens: 8192, 
                // Temperature baja (0.2) hace que la IA sea más precisa y menos "creativa", ideal para código.
                temperature: 0.2 
            }
        };

        // 4. Conectar con la API de Google (fetch)
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`Error del servidor: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        
        // 5. Extraer la respuesta de la estructura JSON de Google
        let botResponse = "Lo siento, no pude generar el código solicitado.";
        if (data.candidates && data.candidates.length > 0 && data.candidates[0].content.parts.length > 0) {
            botResponse = data.candidates[0].content.parts[0].text;
        }
        
        // 6. Mostrar la respuesta final en el chat
        removeLoadingMessage();
        addMessage(botResponse, 'bot');

    } catch (error) {
        console.error("Error en la comunicación con la API:", error);
        removeLoadingMessage();
        addMessage(`Error: No pude conectar con el cerebro de OSF AI. Verifica tu conexión o tu API Key. Detalles: ${error.message}`, 'bot');
    } finally {
        // Siempre desbloquear el input al finalizar, haya error o no.
        setInputState(true);
    }
}

// ==========================================
// EVENT LISTENERS
// ==========================================
// Escuchar el clic en el botón "Enviar"
sendBtn.addEventListener('click', handleSend);

// Escuchar la tecla "Enter" en el campo de texto
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !sendBtn.disabled) {
        handleSend();
    }
});