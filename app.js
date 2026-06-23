// App State Configuration
const DEFAULT_STATE = {
    weight: 70,
    height: 175,
    fitnessLevel: 'beginner',
    trainingEnv: 'outdoor', // 'outdoor' | 'gym'
    stamina: 35,
    cardio: 30,
    streak: 0,
    xp: 0,
    level: 1,
    lastCheckInDate: null, // YYYY-MM-DD
    penaltyActive: false,
    personality: 'strict',
    geminiKey: '',
    chatHistory: [
        {
            role: 'coach',
            text: '¡Hola recluta! Soy Ares, tu entrenador personal de IA. Escuché que quieres mejorar tu estamina, resistencia y fuerza cardiovascular para rendir al máximo con tu novia.\n\nConmigo no hay excusas. Te daré rutinas específicas según entrenes al Aire Libre o en el Gimnasio. Pero ojo: si aflojas o no haces nada, te castigaré sin piedad.\n\nCuéntame, ¿cuál es tu nivel actual y tu mayor obstáculo para entrenar hoy?',
            time: '19:30'
        }
    ],
    workouts: []
};

let state = { ...DEFAULT_STATE };

// Elements Cache
const DOM = {
    tabs: document.querySelectorAll('.nav-item'),
    sections: document.querySelectorAll('.tab-content'),
    welcomeTitle: document.getElementById('welcome-title'),
    streakVal: document.getElementById('streak-val'),
    
    // Stats
    statStamina: document.getElementById('stat-stamina'),
    statCardio: document.getElementById('stat-cardio'),
    statPerformance: document.getElementById('stat-performance'),
    statXp: document.getElementById('stat-xp'),
    barStamina: document.getElementById('bar-stamina'),
    barCardio: document.getElementById('bar-cardio'),
    
    // Coach status
    coachMood: document.getElementById('coach-mood'),
    chatCoachStatusSub: document.getElementById('chat-coach-status-sub'),
    
    // Profiles
    profileForm: document.getElementById('profile-form'),
    weightInput: document.getElementById('weight'),
    heightInput: document.getElementById('height'),
    fitnessLevelSelect: document.getElementById('fitness-level'),
    trainingEnvSelect: document.getElementById('training-env'),
    
    // Check In
    checkInFormContainer: document.getElementById('check-in-form-container'),
    penaltyDisplay: document.getElementById('penalty-display'),
    penaltyText: document.getElementById('penalty-text'),
    checkInSuccessMsg: document.getElementById('check-in-success-msg'),
    btnCheckYes: document.getElementById('btn-check-yes'),
    btnCheckNo: document.getElementById('btn-check-no'),
    btnResolvePenalty: document.getElementById('btn-resolve-penalty'),
    
    // Chat
    chatMessagesContainer: document.getElementById('chat-messages-container'),
    chatInputField: document.getElementById('chat-input-field'),
    btnSendMessage: document.getElementById('btn-send-message'),
    btnResetChat: document.getElementById('btn-reset-chat'),
    chatAlert: document.getElementById('chat-alert'),
    
    // Workouts
    workoutCardsContainer: document.getElementById('workout-cards-container'),
    btnGenerateWorkout: document.getElementById('btn-generate-workout'),
    
    // Settings
    geminiKeyInput: document.getElementById('gemini-key'),
    btnSaveKey: document.getElementById('btn-save-key'),
    btnRemoveKey: document.getElementById('btn-remove-key'),
    coachPersonalityRadios: document.getElementsByName('coach-personality'),
    
    // Modal
    explanationModal: document.getElementById('explanation-modal'),
    modalTitle: document.getElementById('modal-exercise-title'),
    modalDesc: document.getElementById('modal-exercise-desc'),
    modalExample: document.getElementById('modal-exercise-example'),
    modalBreathing: document.getElementById('modal-exercise-breathing'),
    btnCloseModal: document.getElementById('btn-close-modal')
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    setupNavigation();
    setupProfileForm();
    setupCheckInEvents();
    setupChatEvents();
    setupWorkoutEvents();
    setupSettingsEvents();
    setupModalEvents();
    
    updateUI();
    if (state.workouts.length === 0) {
        generateDefaultWorkouts();
    } else {
        renderWorkouts();
    }
});

// Load state from LocalStorage
function loadState() {
    const saved = localStorage.getItem('ares_ai_state');
    if (saved) {
        try {
            state = { ...DEFAULT_STATE, ...JSON.parse(saved) };
        } catch (e) {
            console.error('Error parsing state:', e);
        }
    }
}

// Save state to LocalStorage
function saveState() {
    localStorage.setItem('ares_ai_state', JSON.stringify(state));
}

// Navigation Tabs
function setupNavigation() {
    DOM.tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.getAttribute('data-tab');
            
            DOM.tabs.forEach(t => t.classList.remove('active'));
            DOM.sections.forEach(s => s.classList.remove('active'));
            
            tab.classList.add('active');
            const targetSection = document.getElementById(targetTab);
            if (targetSection) {
                targetSection.classList.add('active');
            }
            
            if (targetTab === 'chat') {
                DOM.chatAlert.style.display = 'none';
                scrollToBottom();
            }
        });
    });
}

// Update Dashboard & Profile UI
function updateUI() {
    // Stats calculations based on fitness level and streak
    const multiplier = state.fitnessLevel === 'sedentary' ? 0.8 :
                       state.fitnessLevel === 'beginner' ? 1.0 :
                       state.fitnessLevel === 'intermediate' ? 1.3 : 1.6;
    
    // Stamina calculation (base level + streak)
    state.stamina = Math.min(100, Math.round((35 + state.streak * 2) * multiplier));
    state.cardio = Math.min(100, Math.round((30 + state.streak * 2.5) * multiplier));
    
    // UI elements update
    DOM.statStamina.innerText = `${state.stamina}%`;
    DOM.barStamina.style.width = `${state.stamina}%`;
    
    DOM.statCardio.innerText = `${state.cardio}%`;
    DOM.barCardio.style.width = `${state.cardio}%`;
    
    DOM.statPerformance.innerText = `Nivel ${state.level}`;
    DOM.statXp.innerText = `${state.xp} / 100 XP`;
    DOM.streakVal.innerText = `${state.streak} ${state.streak === 1 ? 'día' : 'días'}`;
    
    // Profile form values
    DOM.weightInput.value = state.weight;
    DOM.heightInput.value = state.height;
    DOM.fitnessLevelSelect.value = state.fitnessLevel;
    DOM.trainingEnvSelect.value = state.trainingEnv;
    
    // API key UI
    if (state.geminiKey) {
        DOM.geminiKeyInput.value = '••••••••••••••••••••••••';
        DOM.geminiKeyInput.disabled = true;
        DOM.btnSaveKey.classList.add('hidden');
        DOM.btnRemoveKey.classList.remove('hidden');
    } else {
        DOM.geminiKeyInput.value = '';
        DOM.geminiKeyInput.disabled = false;
        DOM.btnSaveKey.classList.remove('hidden');
        DOM.btnRemoveKey.classList.add('hidden');
    }
    
    // Personality radios
    DOM.coachPersonalityRadios.forEach(radio => {
        if (radio.value === state.personality) {
            radio.checked = true;
            radio.closest('.radio-card').classList.add('active');
        } else {
            radio.closest('.radio-card').classList.remove('active');
        }
    });

    // Welcome title & Coach mood
    const today = getTodayDate();
    if (state.penaltyActive) {
        DOM.coachMood.innerText = 'Estado: ¡FURIOSO!';
        DOM.coachMood.className = 'status-text state-danger state-angry';
        DOM.chatCoachStatusSub.innerText = 'Exigiéndote pagar tu castigo';
        DOM.welcomeTitle.innerText = '¡Paga tu penalización!';
        
        DOM.checkInFormContainer.classList.add('hidden');
        DOM.penaltyDisplay.classList.remove('hidden');
        DOM.checkInSuccessMsg.classList.add('hidden');
    } else if (state.lastCheckInDate === today) {
        DOM.coachMood.innerText = 'Estado: Satisfecho';
        DOM.coachMood.className = 'status-text state-pleased';
        DOM.chatCoachStatusSub.innerText = 'Rutina cumplida por hoy';
        DOM.welcomeTitle.innerText = '¡Gran trabajo hoy, recluta!';
        
        DOM.checkInFormContainer.classList.add('hidden');
        DOM.penaltyDisplay.classList.add('hidden');
        DOM.checkInSuccessMsg.classList.remove('hidden');
    } else {
        DOM.coachMood.innerText = 'Estado: Evaluándote';
        DOM.coachMood.className = 'status-text state-neutral';
        DOM.chatCoachStatusSub.innerText = 'Esperando tu reporte diario';
        DOM.welcomeTitle.innerText = '¡Prepárate para sudar!';
        
        DOM.checkInFormContainer.classList.remove('hidden');
        DOM.penaltyDisplay.classList.add('hidden');
        DOM.checkInSuccessMsg.classList.add('hidden');
    }
}

// Helper to get today's date in YYYY-MM-DD local format
function getTodayDate() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Profile submission
function setupProfileForm() {
    DOM.profileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        state.weight = parseFloat(DOM.weightInput.value);
        state.height = parseFloat(DOM.heightInput.value);
        state.fitnessLevel = DOM.fitnessLevelSelect.value;
        state.trainingEnv = DOM.trainingEnvSelect.value;
        saveState();
        updateUI();
        
        // Notify coach in chat
        addSystemNotification(`Has actualizado tu perfil físico. Peso: ${state.weight}kg, Altura: ${state.height}cm, Nivel: ${state.fitnessLevel}, Entorno: ${state.trainingEnv === 'gym' ? 'Gimnasio' : 'Aire Libre'}.`);
        generateDefaultWorkouts();
        alert('¡Perfil físico y entorno de entrenamiento actualizados correctamente! El entrenador ha recalculado tus rutinas.');
    });
}

// Check-In Handling
function setupCheckInEvents() {
    DOM.btnCheckYes.addEventListener('click', () => {
        const today = getTodayDate();
        state.lastCheckInDate = today;
        state.streak += 1;
        gainXP(25);
        state.penaltyActive = false;
        
        const encouragement = getCoachEncouragement();
        addCoachMessage(encouragement);
        
        saveState();
        updateUI();
    });
    
    DOM.btnCheckNo.addEventListener('click', () => {
        const today = getTodayDate();
        state.lastCheckInDate = today;
        state.streak = 0;
        state.penaltyActive = true;
        
        // Dynamic penalty details
        const penalties = [
            "35 Burpees + 20 Sentadillas explosivas de castigo. Sin descanso.",
            "40 Saltos de tijera (Jumping Jacks) + 2 minutos de Plancha abdominal.",
            "Carrera intensa de 1.5 km al aire libre a intervalos + 15 Flexiones de pecho.",
            "4 series de: 10 Squat Jumps + 10 Flexiones + 30 segundos de Plancha."
        ];
        const randomPenalty = penalties[Math.floor(Math.random() * penalties.length)];
        DOM.penaltyText.innerHTML = `Por no hacer nada hoy, tu castigo obligatorio es: <br><strong>${randomPenalty}</strong>. ¡Hazlo y repórtalo para limpiar tu honor!`;
        
        const scolding = getCoachScolding();
        addCoachMessage(scolding);
        
        saveState();
        updateUI();
    });
    
    DOM.btnResolvePenalty.addEventListener('click', () => {
        state.penaltyActive = false;
        gainXP(10); // Low reward for penalty resolving
        
        addCoachMessage("Has cumplido con la penalización y pagado tu deuda. Que no se te vuelva a hacer costumbre aflojar, o la próxima vez será el doble.");
        
        saveState();
        updateUI();
    });
}

// XP progression system
function gainXP(amount) {
    state.xp += amount;
    if (state.xp >= 100) {
        state.level += 1;
        state.xp = state.xp - 100;
        addSystemNotification(`🎉 ¡FELICIDADES! Has subido al Nivel ${state.level} de condición física.`);
    }
}

// Notification directly inside chat
function addSystemNotification(text) {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    state.chatHistory.push({
        role: 'system',
        text: text,
        time: time
    });
    renderMessages();
    DOM.chatAlert.style.display = 'block';
}

function addCoachMessage(text) {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    state.chatHistory.push({
        role: 'coach',
        text: text,
        time: time
    });
    renderMessages();
    DOM.chatAlert.style.display = 'block';
    scrollToBottom();
}

// List of strict encouraging and scolding quotes (fallback offline responses)
function getCoachEncouragement() {
    const quotes = [
        "¡Bien hecho! Esa estamina extra se va a notar donde más importa. Sigue así y tu racha será indestructible.",
        "Excelente. Un día más cumplido es un paso más cerca de tener una resistencia de acero. Tu novia te lo agradecerá indirectamente.",
        "Así me gusta. Sin gimnasios caros, solo tú contra el viento al aire libre. Guarda esa energía para la noche, pero mañana te quiero aquí de nuevo.",
        "Bien. Cumpliste tu deber. El sudor de hoy es el combustible del rendimiento del mañana. Sigue empujando tus límites."
    ];
    return quotes[Math.floor(Math.random() * quotes.length)];
}

function getCoachScolding() {
    const quotes = [
        "¿De verdad? ¿Te quedaste acostado en el sillón? ¿Así es como planeas mejorar tu resistencia cardiovascular? Eres una vergüenza para el entrenamiento. ¡Tienes un castigo pendiente ahora mismo!",
        "La pereza es el enemigo número uno de la estamina. Si no eres capaz de aguantar 20 minutos de ejercicio sin equipo al aire libre, ¿cómo pretendes rendir con tu novia? ¡Muévete y paga tu castigo!",
        "¡Qué decepción! Hoy ganaron las excusas. Tu nivel bajará y tu novia se cansará de tu falta de cardio antes que tú. Te he asignado un castigo inmediato para limpiar esta flojera.",
        "No me vengas con rodeos de que no tuviste tiempo. Siempre hay tiempo para correr al aire libre. ¡Estás penalizado! A entrenar de inmediato."
    ];
    return quotes[Math.floor(Math.random() * quotes.length)];
}

// Chat system
function setupChatEvents() {
    DOM.btnSendMessage.addEventListener('click', handleUserSendMessage);
    DOM.chatInputField.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleUserSendMessage();
    });
    
    DOM.btnResetChat.addEventListener('click', () => {
        if (confirm('¿Seguro que quieres borrar la conversación actual con Coach Ares?')) {
            state.chatHistory = [DEFAULT_STATE.chatHistory[0]];
            saveState();
            renderMessages();
        }
    });

    renderMessages();
}

function renderMessages() {
    DOM.chatMessagesContainer.innerHTML = '';
    state.chatHistory.forEach(msg => {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${msg.role === 'system' ? 'coach system-msg' : msg.role}`;
        
        if (msg.role === 'system') {
            msgDiv.innerHTML = `
                <div class="message-bubble" style="background: rgba(84, 160, 255, 0.1); border: 1px dashed rgba(84, 160, 255, 0.3); color: var(--level);">
                    <i class="fa-solid fa-circle-info"></i> ${msg.text}
                </div>
            `;
        } else {
            msgDiv.innerHTML = `
                <div class="message-bubble">${replaceLineBreaks(msg.text)}</div>
                <span class="message-time">${msg.time}</span>
            `;
        }
        DOM.chatMessagesContainer.appendChild(msgDiv);
    });
    scrollToBottom();
}

function replaceLineBreaks(str) {
    return str.replace(/\n/g, '<br>');
}

function scrollToBottom() {
    DOM.chatMessagesContainer.scrollTop = DOM.chatMessagesContainer.scrollHeight;
}

// User send chat handling (Integration with Gemini API or Mock Fallback)
async function handleUserSendMessage() {
    const text = DOM.chatInputField.value.trim();
    if (!text) return;
    
    // Add user message to UI
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    state.chatHistory.push({
        role: 'user',
        text: text,
        time: time
    });
    renderMessages();
    DOM.chatInputField.value = '';
    
    // Render typing indicator
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message coach';
    typingDiv.id = 'typing-indicator-msg';
    typingDiv.innerHTML = `
        <div class="message-bubble">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    DOM.chatMessagesContainer.appendChild(typingDiv);
    scrollToBottom();
    
    try {
        let reply = '';
        if (state.geminiKey) {
            reply = await callGeminiAPI(text);
        } else {
            reply = await simulateCoachResponse(text);
        }
        
        // Remove typing indicator and add coach reply
        const typingEl = document.getElementById('typing-indicator-msg');
        if (typingEl) typingEl.remove();
        
        addCoachMessage(reply);
        saveState();
    } catch (error) {
        console.error(error);
        const typingEl = document.getElementById('typing-indicator-msg');
        if (typingEl) typingEl.remove();
        
        let errorMsg = "Lo siento recluta, mi conexión con la central falló. Pero no uses eso como excusa para irte a dormir. ¡Sigue entrenando!";
        const isValidPrefix = state.geminiKey && (state.geminiKey.startsWith("AIzaSy") || state.geminiKey.startsWith("AQ."));
        if (state.geminiKey && !isValidPrefix) {
            errorMsg += "\n\n⚠️ **Nota de Ares**: Tu clave de API no parece válida. Las claves oficiales de Google Gemini deben comenzar con `AIzaSy` o `AQ.`. Revisa que la hayas copiado completa de Google AI Studio, o elimínala en Configuración para usar la simulación local.";
        } else {
            errorMsg += "\n\n⚠️ **Nota de Ares**: Se produjo un error 404. Esto ocurre principalmente si no tienes habilitada la **Generative Language API** en tu proyecto de Google Cloud, o si la clave tiene restricciones. Revisa la consola o elimina la clave para usar el simulador local.";
        }
        addCoachMessage(errorMsg);
    }
}

// API Call to Google Gemini with automatic model and version sequence testing
async function callGeminiAPI(userPrompt) {
    const modelsToTry = [
        'gemini-3.5-flash',
        'gemini-2.5-flash',
        'gemini-1.5-flash'
    ];
    
    // Create conversation prompt history context for Gemini
    const historyPrompt = state.chatHistory.slice(-10).map(msg => {
        const speaker = msg.role === 'user' ? 'Recluta' : 'Entrenador Ares';
        return `${speaker}: ${msg.text}`;
    }).join('\n');

    const systemInstruction = `
    Eres Ares, un entrenador personal implacable y con gran honestidad de la vieja escuela.
    Contexto del Recluta:
    - Peso: ${state.weight}kg, Altura: ${state.height}cm.
    - Condición actual: Nivel ${state.level} (${state.fitnessLevel}). Racha actual de entrenamiento: ${state.streak} días.
    - Si el castigo está activo (Status: ${state.penaltyActive ? 'SÍ, está castigado por faltar a su deber' : 'NO'}), regáñalo por perezoso y exígele que pague la penalización física.
    - Meta principal: Mejorar su estamina, fuerza del core y rendimiento cardiovascular con objetivos enfocados en mejorar su resistencia sexual con su novia.
    - Entorno actual: ${state.trainingEnv === 'gym' ? 'Entrena en GIMNASIO (usa poleas, mancuernas, Stairmaster, remo y cintas)' : 'Entrena al AIRE LIBRE / sin equipamiento (peso corporal, calistenia, trote de colinas)'}.
    
    Instrucciones de personalidad y explicaciones:
    1. Sé honesto, sargento de hierro, estricto, pero en el fondo motivador.
    2. Usa lenguaje directo, algo sarcástico pero respetuoso y centrado en hacerlo mejorar.
    3. Si menciona excusas, desmóntalas. Si menciona que está cansado, enséñale sobre control de respiración y recuperación del core.
    4. Explica detalladamente cómo hacer las rutinas de cada día. Da ejemplos claros y cotidianos (por ejemplo, cómo contraer el abdomen, cómo respirar durante un sprint, la postura exacta de los puentes de glúteo/piso pélvico para mejorar la resistencia en el sexo).
    5. Haz alusiones sanas y competitivas de que debe durar más y rendir excelente para su novia, no ser un debilucho que se cansa a los 5 minutos.
    6. Habla en español de forma fluida y estructurada.
    `;

    const requestBody = {
        contents: [{
            parts: [{
                text: `${systemInstruction}\n\nHistorial Reciente:\n${historyPrompt}\n\nEntrenador Ares:`
            }]
        }]
    };

    let response = null;
    let success = false;
    let errorDetails = "";

    for (let model of modelsToTry) {
        const versions = ['v1', 'v1beta'];
        for (let ver of versions) {
            const url = `https://generativelanguage.googleapis.com/${ver}/models/${model}:generateContent?key=${state.geminiKey}`;
            try {
                console.log(`Intentando conectar con modelo ${model} (${ver})...`);
                response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(requestBody)
                });
                
                if (response.ok) {
                    success = true;
                    console.log(`Conexión exitosa establecida con: ${model} (${ver})`);
                    break;
                } else {
                    errorDetails = `Código ${response.status}`;
                    console.warn(`Intento fallido para ${model} (${ver}) con código: ${response.status}`);
                }
            } catch (e) {
                errorDetails = e.message;
                console.error(`Error de red al intentar ${model} (${ver}):`, e);
            }
        }
        if (success) break;
    }

    if (!success || !response) {
        throw new Error(`Todos los intentos de conexión de modelos (3.5, 2.5, 1.5) fallaron. Último error: ${errorDetails}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}

// Offline Simulated Coach Intelligence
function simulateCoachResponse(userPrompt) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const promptLower = userPrompt.toLowerCase();
            let reply = "";
            
            if (state.penaltyActive) {
                reply = "¡No intentes desviar el tema! Tienes un castigo activo de Ares en tu pantalla. Hasta que no me digas que completaste los burpees de penalización, no vamos a hablar de nuevas rutinas de estamina. Hazlo y limpia tu honor.";
            } else if (promptLower.includes('cansado') || promptLower.includes('cansar') || promptLower.includes('flojera')) {
                reply = "El cansancio es mental. Cuando sientes que te falta el aire al aire libre, es porque no estás controlando el ritmo ni fortaleciendo el core. En vez de parar, camina lento, respira hondo por la nariz y exhala por la boca. ¡Nada de rendirse! Hoy te toca rutina cardiovascular intensa.";
            } else if (promptLower.includes('como hacer') || promptLower.includes('explicame') || promptLower.includes('ejemplo') || promptLower.includes('explicar') || promptLower.includes('instrucciones')) {
                if (state.trainingEnv === 'gym') {
                    reply = "Pon atención, te voy a dar ejemplos claros sobre cómo hacer los ejercicios clave en el gimnasio para tu estamina:\n\n" +
                            "1. **Cable Pull-Throughs (Polea baja)**: Párate de espaldas a la polea baja, agarra la cuerda entre tus piernas. Da un paso al frente, dobla las caderas inclinando el torso recto y luego empuja la cadera fuertemente hacia adelante apretando glúteos y core. Esto simula el empuje pélvico directamente y fortalece la zona baja para evitar fatigas rápidas con tu novia.\n\n" +
                            "2. **Prensa de Piernas sostenida (Leg Press Holds)**: Empuja la plataforma a la mitad del recorrido y sostenla inmóvil durante 45 segundos. Mantén las rodillas alineadas y respira hondo. Fortalece cuádriceps de forma isométrica para mantener la resistencia pélvica.\n\n" +
                            "3. **Sprints en Cinta**: Configura la cinta a inclinación 2% y velocidad alta de carrera por 30 segundos, luego baja la velocidad y camina por 60 segundos. Repite. Esto expande tu capacidad cardiovascular pulmonar rápidamente.\n\n¿Quedó claro recluta? No quiero excusas en las máquinas.";
                } else {
                    reply = "Pon atención, te voy a dar ejemplos claros sobre cómo hacer los ejercicios clave para tu estamina al aire libre:\n\n" +
                            "1. **Puentes de Glúteo (Glute Bridges)**: Acuéstate boca arriba en el pasto, dobla las rodillas y mantén los pies planos. Empuja con los talones levantando la cadera y aprieta los glúteos y el suelo pélvico arriba durante 2 segundos como si cortaras el flujo de orina. Baja lento. Este movimiento entrena directamente los músculos que usas al intimar con tu novia para retrasar el cansancio y mejorar tu control.\n\n" +
                            "2. **HIIT High Knees (Rodillas Arriba)**: En tu sitio, corre levantando las rodillas a la altura de tu cadera. Mantén el abdomen tenso y bracea rápido. Inhala por la nariz en 2 pasos rápidos y exhala por la boca. Si bajas las rodillas, estás haciendo trampa.\n\n" +
                            "3. **Plancha Abdominal (Plank)**: Apóyate en tus antebrazos y puntas de pies. Tu cuerpo debe estar recto como una tabla de madera. No dejes caer la cadera ni subas el trasero. Aprieta el abdomen y los glúteos. Si tiemblas, vas bien, significa que el músculo está despertando.\n\n¿Quedó claro recluta? No quiero verte haciendo mala postura.";
                }
            } else if (promptLower.includes('novia') || promptLower.includes('sexo') || promptLower.includes('relacion') || promptLower.includes('rendir')) {
                reply = "Para rendir como un campeón no necesitas pastillas mágicas, necesitas estamina real. Flexiones de core, sentadillas de resistencia y cardio de intervalos de carrera. Eso mantendrá tu ritmo cardíaco bajo control cuando la acción suba. ¿Vas a entrenar hoy o vas a seguir dando pena a los 5 minutos?";
            } else if (promptLower.includes('gimnasio') || promptLower.includes('gym') || promptLower.includes('equipos') || promptLower.includes('pesas')) {
                if (state.trainingEnv === 'gym') {
                    reply = "Ya veo que configuraste el gimnasio. He adaptado tus rutinas para que uses la cinta de correr con intervalos, la máquina de remo, mancuernas pesadas para sentadillas y poleas para la cadera. Eso te dará una estamina de acero. ¡Sigue las rutinas del gimnasio y déjate de excusas!";
                } else {
                    reply = "Olvídate del gimnasio y las máquinas de niño consentido. El peso de tu propio cuerpo y la gravedad al aire libre son todo lo que necesitas para una estamina de acero. Haremos HIIT (entrenamientos de intervalos) en el pasto y carreras en colinas. Eso sí es de hombres de verdad. ¿Listo para la siguiente rutina?";
                }
            } else if (promptLower.includes('rutina') || promptLower.includes('ejercicio') || promptLower.includes('entrenar')) {
                reply = "Te he preparado rutinas específicas en la sección 'Mis Rutinas'. Se centran en cardio explosivo, estabilidad pélvica y resistencia pulmonar. Ve a mirarlas y ponte en marcha de inmediato. ¡Quiero que sudes hoy!";
            } else {
                reply = "Escúchame bien, recluta. Cada excusa que pones es un minuto menos de resistencia que tendrás. No me importa lo que pasó ayer, me importa lo que vas a hacer ahora. Haz flexiones y sprints de intervalos. ¿Tienes alguna pregunta real o ya vas a mover el trasero?";
            }
            
            resolve(reply);
        }, 1000);
    });
}

// Workouts Section Logic
function setupWorkoutEvents() {
    DOM.btnGenerateWorkout.addEventListener('click', () => {
        generateDefaultWorkouts();
        alert('¡Se han recalculado rutinas frescas basadas en tu perfil de condición física!');
    });
}

function generateDefaultWorkouts() {
    let workoutsTemplates = [];

    if (state.trainingEnv === 'gym') {
        workoutsTemplates = [
            {
                day: "Lunes (Día 1)",
                title: "HIIT Estamina Gimnasio",
                desc: "Combinación de intervalos cardiovasculares con máquinas y peso libre para elevar el ritmo cardíaco y entrenar la estamina.",
                category: "hiit",
                duration: "25 min",
                exercises: [
                    { name: "Sprints en Cinta (Treadmill)", dur: "30 seg sprint / 60 seg trote (x5)" },
                    { name: "Remo en máquina (Cardio explosivo)", dur: "2 min continuos" },
                    { name: "Goblet Squats con Mancuerna (Piernas)", dur: "15 reps" },
                    { name: "Kettlebell Swings (Impulsos pélvicos)", dur: "20 reps" },
                    { name: "Hanging Leg Raises (Abdomen colgado)", dur: "12 reps" }
                ],
                intensity: "Alta",
                xpReward: 35
            },
            {
                day: "Martes (Día 2)",
                title: "Cardio e Intervalos de Fuerza",
                desc: "Resistencia cardiovascular sostenida utilizando Stairmaster y pesas rusas para acondicionar pulmones y piernas.",
                category: "cardio",
                duration: "30 min",
                exercises: [
                    { name: "Stairmaster (Escaladora a velocidad alta)", dur: "10 min" },
                    { name: "Farmer's Walk (Paseo de granjero con mancuernas)", dur: "60 seg" },
                    { name: "Russian Twists con disco o mancuerna (Core)", dur: "45 seg" },
                    { name: "Plancha frontal clásica sobre colchoneta", dur: "60 seg" }
                ],
                intensity: "Media-Alta",
                xpReward: 40
            },
            {
                day: "Miércoles (Día 3)",
                title: "Recuperación Activa: Estabilidad Pélvica",
                desc: "Enfocado en fortalecer el core profundo, glúteos e isquiotibiales en máquinas del gimnasio para mejorar el soporte y potencia.",
                category: "hiit",
                duration: "20 min",
                exercises: [
                    { name: "Cable Pull-Throughs (Polea baja, cadera)", dur: "15 reps" },
                    { name: "Prensa de Piernas sostenida (Leg Press Hold)", dur: "45 seg" },
                    { name: "Plancha con codos en Pelota Suiza (Swiss Ball)", dur: "60 seg" },
                    { name: "Plancha lateral en colchoneta (derecha/izquierda)", dur: "30 seg c/u" }
                ],
                intensity: "Media",
                xpReward: 30
            },
            {
                day: "Jueves (Día 4)",
                title: "Fuerza de Caderas y Piernas (Estamina)",
                desc: "Trabajo pesado en piernas para elevar niveles de testosterona y capacidad de soporte muscular.",
                category: "cardio",
                duration: "25 min",
                exercises: [
                    { name: "Sentadillas libres con barra ligera", dur: "4 series x 12 reps" },
                    { name: "Peso Muerto Rumano con mancuernas (Glúteos/Femoral)", dur: "12 reps" },
                    { name: "Treadmill Caminata rápida inclinación 10%", dur: "8 min" },
                    { name: "Puentes de glúteo pesados con disco en cadera", dur: "15 reps" }
                ],
                intensity: "Media-Alta",
                xpReward: 35
            },
            {
                day: "Viernes (Día 5)",
                title: "Acondicionamiento y Cardio Extremo",
                desc: "Último empuje de la semana para vaciar los depósitos y forzar la adaptación pulmonar.",
                category: "hiit",
                duration: "30 min",
                exercises: [
                    { name: "Elíptica a máxima resistencia (Sprint/Lento)", dur: "10 min" },
                    { name: "Burpees con salto al aire en colchoneta", dur: "15 reps" },
                    { name: "Russian Twists colgando o tumbado", dur: "60 seg" },
                    { name: "Plancha en antebrazos con toques de hombros", dur: "60 seg" }
                ],
                intensity: "Alta",
                xpReward: 40
            },
            {
                day: "Sábado (Día 6)",
                title: "Descanso Activo y Estiramientos",
                desc: "Día para soltar los músculos trabajados, mejorar la circulación y recuperar elasticidad pélvica.",
                category: "recuperacion",
                duration: "15 min",
                exercises: [
                    { name: "Estiramiento de flexores de cadera (Zancada baja)", dur: "60 seg por pierna" },
                    { name: "Estiramiento de glúteos y piramidal (Paloma)", dur: "60 seg por lado" },
                    { name: "Movilidad articular de cadera (Mariposas)", dur: "2 min" },
                    { name: "Caminata suave de relajación", dur: "10 min" }
                ],
                intensity: "Baja",
                xpReward: 15
            },
            {
                day: "Domingo (Día 7)",
                title: "Descanso Total y Recuperación",
                desc: "Descanso absoluto para permitir el crecimiento del tejido muscular y la recarga de energía mental.",
                category: "recuperacion",
                duration: "0 min",
                exercises: [
                    { name: "Descanso total - Duerme 8 horas", dur: "Todo el día" },
                    { name: "Hidratación adecuada (2-3 litros)", dur: "Todo el día" }
                ],
                intensity: "Baja",
                xpReward: 10
            }
        ];
    } else {
        workoutsTemplates = [
            {
                day: "Lunes (Día 1)",
                title: "HIIT Estamina Explosiva al Aire Libre",
                desc: "Rutina cardiovascular pura para aumentar la capacidad pulmonar y resistencia del core superior sin paradas prolongadas.",
                category: "hiit",
                duration: "25 min",
                exercises: [
                    { name: "High Knees (Rodillas arriba explosivas)", dur: "45 seg" },
                    { name: "Plancha con escaladores (Mountain Climbers)", dur: "45 seg" },
                    { name: "Sentadillas profundas sostenidas (Squat Holds)", dur: "30 seg" },
                    { name: "Jumping Jacks (Saltos de tijera)", dur: "60 seg" },
                    { name: "Puentes de glúteo (Glute Bridges para core)", dur: "45 seg" }
                ],
                intensity: "Alta",
                xpReward: 35
            },
            {
                day: "Martes (Día 2)",
                title: "Carrera de Intervalos en Colina",
                desc: "Cardio al aire libre enfocado en el umbral anaeróbico. Ideal para mejorar la fuerza de las piernas y resistencia cardíaca prolongada.",
                category: "cardio",
                duration: "30 min",
                exercises: [
                    { name: "Trote suave de calentamiento", dur: "5 min" },
                    { name: "Sprint en subida o velocidad máxima", dur: "30 seg (x6)" },
                    { name: "Caminata de recuperación activa", dur: "90 seg (x6)" },
                    { name: "Plancha pélvica estática en el pasto", dur: "60 seg" },
                    { name: "Trote de enfriamiento final", dur: "5 min" }
                ],
                intensity: "Media-Alta",
                xpReward: 40
            },
            {
                day: "Miércoles (Día 3)",
                title: "Recuperación Activa: Core y Estabilidad",
                desc: "Diseñado específicamente para la fuerza del suelo pélvico, resistencia de caderas y control de respiración.",
                category: "hiit",
                duration: "20 min",
                exercises: [
                    { name: "Plancha abdominal clásico", dur: "60 seg" },
                    { name: "Puente de glúteo sostenido (isométrico pélvico)", dur: "45 seg" },
                    { name: "Zancadas alternas al aire libre (Lunges)", dur: "20 por pierna" },
                    { name: "Plancha lateral (derecha e izquierda)", dur: "30 seg c/u" },
                    { name: "Flexiones de pecho pausadas (Push-ups)", dur: "15 reps" }
                ],
                intensity: "Media",
                xpReward: 30
            },
            {
                day: "Jueves (Día 4)",
                title: "HIIT Potencia Pélvica y Core",
                desc: "Ejercicios corporales dinámicos combinados para maximizar la resistencia muscular inferior.",
                category: "hiit",
                duration: "25 min",
                exercises: [
                    { name: "Sentadillas de sumo (Sumo squats)", dur: "20 reps" },
                    { name: "Tuck Jumps (Saltos con rodillas al pecho)", dur: "10 reps" },
                    { name: "Plancha delfín (Dolphin planks para core)", dur: "45 seg" },
                    { name: "Puentes de glúteo con una sola pierna", dur: "10 reps por pierna" }
                ],
                intensity: "Alta",
                xpReward: 35
            },
            {
                day: "Viernes (Día 5)",
                title: "Resistencia Cardiovascular de Larga Distancia",
                desc: "Carrera de fondo suave a ritmo conversacional para expandir el volumen pulmonar y la resistencia global.",
                category: "cardio",
                duration: "35 min",
                exercises: [
                    { name: "Trote continuo a ritmo moderado constante", dur: "25 min" },
                    { name: "Zancadas cruzadas caminando (Curtsy lunges)", dur: "16 total" },
                    { name: "Plancha estática sobre codos", dur: "60 seg" }
                ],
                intensity: "Media",
                xpReward: 40
            },
            {
                day: "Sábado (Día 6)",
                title: "Descanso Activo y Movilidad Articular",
                desc: "Mejora el flujo sanguíneo y relaja las caderas tensas tras la semana de sprints.",
                category: "recuperacion",
                duration: "15 min",
                exercises: [
                    { name: "Estiramiento de la cobra (lumbar/abdomen)", dur: "60 seg" },
                    { name: "Movilidad de cadera en cuclillas profunda", dur: "2 min" },
                    { name: "Estiramiento femoral en el suelo", dur: "60 seg por pierna" },
                    { name: "Caminata suave relajante al aire libre", dur: "10 min" }
                ],
                intensity: "Baja",
                xpReward: 15
            },
            {
                day: "Domingo (Día 7)",
                title: "Descanso Absoluto",
                desc: "Permite al sistema nervioso central recuperarse para iniciar la siguiente semana al máximo.",
                category: "recuperacion",
                duration: "0 min",
                exercises: [
                    { name: "Descanso total - Sin actividad física", dur: "Todo el día" },
                    { name: "Hidratación abundante y estiramientos libres", dur: "Todo el día" }
                ],
                intensity: "Baja",
                xpReward: 10
            }
        ];
    }

    state.workouts = workoutsTemplates;
    saveState();
    renderWorkouts();
}

function renderWorkouts() {
    DOM.workoutCardsContainer.innerHTML = '';
    
    state.workouts.forEach((w, index) => {
        const card = document.createElement('div');
        const isRecup = w.category === 'recuperacion';
        card.className = `workout-card glass-panel ${isRecup ? 'recup-card' : ''}`;
        
        const listItems = w.exercises.map(ex => `
            <div class="exercise-item" data-name="${ex.name}">
                <span class="exercise-name"><i class="fa-solid fa-circle-play text-accent"></i> ${ex.name}</span>
                <span class="exercise-duration">${ex.dur}</span>
            </div>
        `).join('');

        const tagClass = isRecup ? 'tag-recup' : `tag-${w.category}`;
        const displayCategory = isRecup ? 'RECUPERACIÓN' : w.category.toUpperCase();

        card.innerHTML = `
            <div class="workout-tag ${tagClass}">${displayCategory}</div>
            <h4 style="margin-top: 0.5rem;"><span style="color:var(--accent-lime); font-size:0.85rem; display:block; text-transform:uppercase; letter-spacing:1.5px; margin-bottom:4px; font-weight:700;">${w.day}</span>${w.title}</h4>
            <p class="workout-desc" style="font-size:0.85rem; min-height: 40px;">${w.desc}</p>
            <div class="exercises-list">
                ${listItems}
            </div>
            <div class="workout-footer">
                <span class="workout-meta"><i class="fa-solid fa-clock"></i> ${w.duration} | Int: ${w.intensity}</span>
                <button class="btn btn-primary btn-sm btn-start-workout" data-index="${index}">
                    <i class="fa-solid fa-check-double"></i> ${isRecup ? 'Marcar Completado' : `Completar (+${w.xpReward} XP)`}
                </button>
            </div>
        `;
        
        DOM.workoutCardsContainer.appendChild(card);
    });

    // Attach click events to exercise items for modal popup
    document.querySelectorAll('.exercise-item').forEach(item => {
        item.addEventListener('click', () => {
            const name = item.getAttribute('data-name');
            openExplanationModal(name);
        });
    });

    // Attach complete click events
    document.querySelectorAll('.btn-start-workout').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(btn.getAttribute('data-index'));
            const workout = state.workouts[idx];
            
            // Add rewards
            gainXP(workout.xpReward);
            
            // Update check in status for today
            const today = getTodayDate();
            state.lastCheckInDate = today;
            state.streak += 1;
            state.penaltyActive = false;
            
            addSystemNotification(`Has completado la rutina del ${workout.day}: ${workout.title}.`);
            addCoachMessage(`¡Excelente! Completaste el entrenamiento de ${workout.day} ("${workout.title}"). Has acumulado estamina clave para tus metas. ¡A por más!`);
            
            saveState();
            updateUI();
            
            alert(`¡Felicidades! Completaste el entrenamiento del ${workout.day}. Ganaste ${workout.xpReward} XP y protegiste tu racha.`);
        });
    });
}

// Settings Controls
function setupSettingsEvents() {
    // API key save
    DOM.btnSaveKey.addEventListener('click', () => {
        const key = DOM.geminiKeyInput.value.trim();
        if (!key) {
            alert('Por favor introduce una clave de API de Gemini válida.');
            return;
        }
        
        const isValidPrefix = key.startsWith('AIzaSy') || key.startsWith('AQ.');
        if (!isValidPrefix) {
            if (!confirm('⚠️ Advertencia: Las claves de API de Google Gemini oficiales comienzan con "AIzaSy" o "AQ.".\n\n¿Deseas guardarla de todas formas?')) {
                return;
            }
        }
        
        state.geminiKey = key;
        saveState();
        updateUI();
        alert('Gemini API Key guardada de forma segura en local.');
        addSystemNotification("Clave de API de Gemini vinculada. Ahora tus conversaciones con Ares serán inteligentes y fluidas.");
    });
    
    // API key remove
    DOM.btnRemoveKey.addEventListener('click', () => {
        if (confirm('¿Quieres eliminar la clave de API de Gemini guardada?')) {
            state.geminiKey = '';
            saveState();
            updateUI();
            alert('Gemini API Key eliminada.');
            addSystemNotification("Clave de API de Gemini removida. Se ha restaurado la simulación local.");
        }
    });

    // Coach personality change
    DOM.coachPersonalityRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            state.personality = radio.value;
            DOM.coachPersonalityRadios.forEach(r => {
                if (r.checked) {
                    r.closest('.radio-card').classList.add('active');
                } else {
                    r.closest('.radio-card').classList.remove('active');
                }
            });
            saveState();
            addSystemNotification(`Has cambiado la personalidad del entrenador a: ${state.personality === 'strict' ? 'Implacable' : 'Sargento Amigable'}.`);
        });
    });
}

// Modal Control Events
function setupModalEvents() {
    DOM.btnCloseModal.addEventListener('click', () => {
        DOM.explanationModal.classList.add('hidden');
    });
    
    // Close modal when clicking outside contents
    DOM.explanationModal.addEventListener('click', (e) => {
        if (e.target === DOM.explanationModal) {
            DOM.explanationModal.classList.add('hidden');
        }
    });
}

// Display explanation modal with specific exercise details
function openExplanationModal(exerciseName) {
    const cleanName = exerciseName.trim();
    const info = EXERCISE_EXPLANATIONS[cleanName] || getGenericExplanation(cleanName);
    
    DOM.modalTitle.innerText = cleanName;
    DOM.modalDesc.innerText = info.desc;
    DOM.modalExample.innerText = info.example;
    DOM.modalBreathing.innerText = info.breathing;
    
    DOM.explanationModal.classList.remove('hidden');
}

// Fallback generator for exercises not in the main database
function getGenericExplanation(name) {
    return {
        desc: `Realiza el movimiento de forma controlada. Mantén la espalda en posición neutra y el core (zona media) siempre activo para proteger la columna y ganar estabilidad.`,
        example: `Haz de 3 a 4 series de este ejercicio, descansando entre 30 a 60 segundos entre cada una. Controla la bajada lenta en 2 segundos.`,
        breathing: `Exhala en el punto de mayor esfuerzo muscular (fase concéntrica) e inhala al retornar a la posición inicial (fase excéntrica).`
    };
}

// Detailed exercise database matching the 7-day schedule
const EXERCISE_EXPLANATIONS = {
    "High Knees (Rodillas arriba explosivas)": {
        desc: "Corre en el sitio levantando las rodillas a la altura de tu cadera. Mantén el torso erguido, los codos doblados a 90 grados y bracea coordinadamente con tus piernas.",
        example: "Imagina que estás corriendo a máxima velocidad pero en el mismo sitio. Mantén un ritmo rápido y constante de unos 3 pasos por segundo.",
        breathing: "Inhala rápido por la nariz cada 4 pasos y exhala con fuerza por la boca para mantener tus pulmones oxigenados y estables."
    },
    "Puentes de glúteo (Glute Bridges para core)": {
        desc: "Acuéstate boca arriba en el pasto, dobla las rodillas y mantén los pies planos en el suelo. Empuja con tus talones levantando la cadera y aprieta fuertemente los glúteos e isquiotibiales arriba por 2 segundos. Baja lento rozando el pasto.",
        example: "Imagina que sostienes una moneda entre tus glúteos y no debes dejarla caer al elevar la pelvis. Mantén los hombros fijos en el suelo.",
        breathing: "Exhala con fuerza al subir contrayendo el suelo pélvico (como si quisieras detener el flujo de orina) y libera inhalando al bajar."
    },
    "Plancha abdominal clásico": {
        desc: "Apoya los antebrazos y las puntas de los pies en el suelo. Tu cuerpo debe formar una línea recta perfecta de la cabeza a los talones, hombros alineados sobre los codos.",
        example: "Imagina que tu espalda es una tabla de planchar rígida. No dejes caer la cadera hacia el suelo ni eleves el trasero.",
        breathing: "Respira lento y fluido. No contengas el aire; contrae el abdomen conscientemente al exhalar."
    },
    "Cable Pull-Throughs (Polea baja, cadera)": {
        desc: "Colócate de espaldas a la polea baja, sujeta la cuerda y da un paso adelante. Dobla las caderas inclinando el torso recto hacia el frente, permitiendo que las manos vayan atrás entre tus piernas, luego empuja la pelvis hacia adelante para quedar erguido.",
        example: "Imagina que estás empujando una puerta pesada hacia el frente con tus caderas. Aprieta los glúteos fuertemente al final del movimiento.",
        breathing: "Inhala al inclinarte hacia adelante, exhala con fuerza al empujar la pelvis adelante bloqueando el abdomen."
    },
    "Sprints en Cinta (Treadmill)": {
        desc: "Configura la cinta con 2% de inclinación. Corre a tu máxima velocidad sostenible durante 30 segundos, apoyándote sobre el metatarso del pie.",
        example: "Si tu trote normal es a 8 km/h, tu sprint de estamina debe rondar los 14 km/h o más. Mantén la mirada fija al frente.",
        breathing: "Sincroniza respiraciones rápidas y profundas. Controla el ritmo para no hiperventilar en los 30 segundos."
    },
    "Stairmaster (Escaladora a velocidad alta)": {
        desc: "Sube los escalones pisando con toda la planta del pie para reclutar los glúteos, manteniendo el pecho arriba y la espalda erguida.",
        example: "Evita apoyarte o colgarte de los pasamanos laterales; úsalos únicamente con las yemas de tus dedos para mantener el equilibrio.",
        breathing: "Establece un ciclo constante: inhala por 2 escalones, exhala por 2 escalones por la boca."
    },
    "Prensa de Piernas sostenida (Leg Press Hold)": {
        desc: "En la prensa inclinada, empuja el peso a un 90% del rango (sin bloquear rodillas) y desciende a la mitad del camino. Sostén el peso inmóvil en esa posición isométrica por 45 segundos.",
        example: "Tus muslos deben temblar a los 20 segundos. Imagina que bloqueas una carga inamovible, manteniendo la tensión en el core y las caderas.",
        breathing: "Mantén respiraciones continuas y cortas por la nariz. No aguantes la respiración (evita la maniobra de Valsalva)."
    },
    "Plancha con codos en Pelota Suiza (Swiss Ball)": {
        desc: "Coloca tus antebrazos sobre una pelota de estabilidad y mantén la plancha abdominal sobre las puntas de tus pies, estabilizando el movimiento oscilante de la pelota.",
        example: "Imagina que quieres mantener la pelota inmóvil bajo tus codos. Haz círculos microscópicos para aumentar el reto del core profundo.",
        breathing: "Respira hondo y despacio por la nariz para estabilizar los músculos abdominales profundos."
    },
    "Plancha con escaladores (Mountain Climbers)": {
        desc: "En posición de flexión alta, lleva tus rodillas de forma alterna hacia tu pecho a un ritmo rápido y continuo, manteniendo la cadera baja.",
        example: "Simula que estás escalando una montaña empinada en el suelo. No levantes el trasero por encima de la línea de los hombros.",
        breathing: "Exhala con cada rodillazo que lleves al pecho de manera rítmica."
    },
    "Sentadillas profundas sostenidas (Squat Holds)": {
        desc: "Realiza una sentadilla profunda (caderas por debajo del nivel de las rodillas) y mantén la posición abajo estática por el tiempo indicado.",
        example: "Mantén el peso en los talones y el pecho abierto. No dejes que las rodillas colapsen hacia adentro.",
        breathing: "Inhala al bajar, mantén respiraciones cortas y controladas durante la retención abajo."
    },
    "Jumping Jacks (Saltos de tijera)": {
        desc: "Salta abriendo los pies más allá del ancho de los hombros mientras subes los brazos para aplaudir arriba, luego vuelve a la posición cerrada de un salto.",
        example: "Mantén un ritmo alegre y rebota sobre la punta de los pies sin golpear los talones en el suelo.",
        breathing: "Inhala al abrir, exhala al cerrar de forma automática."
    },
    "Sprint en subida o velocidad máxima": {
        desc: "Corre a tu máxima velocidad posible cuesta arriba (colina) o en terreno llano, empujando con los brazos firmemente para impulsarte.",
        example: "Imagina que estás escapando de una amenaza a toda velocidad. Debe ser un esfuerzo de intensidad 9.5 sobre 10.",
        breathing: "Toma bocanadas cortas y explosivas de aire; recupera la respiración larga al caminar en el descanso."
    },
    "Plancha lateral (derecha e izquierda)": {
        desc: "Apóyate sobre un antebrazo y el lateral de tu pie, levantando la cadera del suelo para formar una línea diagonal recta de pies a cabeza.",
        example: "No dejes caer la cadera hacia el suelo. Mantén la tensión en el oblicuo inferior e imagina que te empujan hacia arriba.",
        breathing: "Respira hondo y despacio. Mantén el abdomen apretado al exhalar."
    },
    "Flexiones de pecho pausadas (Push-ups)": {
        desc: "Baja el pecho hacia el suelo doblando los codos a 45 grados, haz una pausa de 1 segundo abajo y luego empuja firmemente hacia arriba.",
        example: "Mantén los codos apuntando hacia atrás, no hacia los lados, para proteger los hombros. Todo el cuerpo sube en bloque.",
        breathing: "Inhala al bajar lento, exhala al empujar explosivamente hacia arriba."
    },
    "Movilidad de cadera en cuclillas profunda": {
        desc: "Baja a una sentadilla profunda completa manteniendo los talones planos en el suelo y empuja tus rodillas hacia afuera con tus codos.",
        example: "Quédate en esta posición relajando la cadera y permitiendo que la gravedad abra la zona pélvica de forma natural.",
        breathing: "Respira lento e inhala profundo hacia tu abdomen bajo para estirar y relajar los músculos del suelo pélvico."
    }
};

// ==========================================
// ACTIVE WORKOUT PLAYER ENGINE
// ==========================================

const PLAYER_DOM = {
    modal: document.getElementById('workout-player-modal'),
    title: document.getElementById('player-workout-title'),
    day: document.getElementById('player-workout-day'),
    phase: document.getElementById('player-phase-badge'),
    timerText: document.getElementById('player-timer-text'),
    circleProgress: document.getElementById('timer-circle-progress'),
    exerciseName: document.getElementById('player-exercise-name'),
    instructions: document.getElementById('player-exercise-instructions'),
    coachMotivation: document.getElementById('player-coach-motivation'),
    btnToggleVoice: document.getElementById('btn-toggle-voice'),
    btnPause: document.getElementById('btn-pause-player'),
    btnPauseIcon: document.getElementById('btn-pause-icon'),
    btnPauseText: document.getElementById('btn-pause-text'),
    btnQuit: document.getElementById('btn-quit-player')
};

let playerState = {
    workout: null,
    workoutIndex: null,
    exerciseIndex: -1,
    phase: 'warmup', // 'warmup' | 'active' | 'rest'
    secondsRemaining: 0,
    totalSeconds: 0,
    intervalId: null,
    isPaused: false,
    voiceEnabled: true
};

// Setup player buttons and toggles
function setupPlayerEvents() {
    PLAYER_DOM.btnToggleVoice.addEventListener('click', () => {
        playerState.voiceEnabled = !playerState.voiceEnabled;
        if (playerState.voiceEnabled) {
            PLAYER_DOM.btnToggleVoice.className = "fa-solid fa-volume-high";
            speak("Voz activada.");
        } else {
            PLAYER_DOM.btnToggleVoice.className = "fa-solid fa-volume-xmark";
        }
    });

    PLAYER_DOM.btnPause.addEventListener('click', () => {
        playerState.isPaused = !playerState.isPaused;
        if (playerState.isPaused) {
            PLAYER_DOM.btnPauseIcon.className = "fa-solid fa-play";
            PLAYER_DOM.btnPauseText.innerText = "Reanudar";
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
            speak("Rutina pausada.");
        } else {
            PLAYER_DOM.btnPauseIcon.className = "fa-solid fa-pause";
            PLAYER_DOM.btnPauseText.innerText = "Pausar";
            if (playerState.isExplaining) {
                startExerciseExplanation(playerState.exerciseIndex);
            } else {
                speak("Continuamos.");
            }
        }
    });

    PLAYER_DOM.btnQuit.addEventListener('click', () => {
        if (confirm("¿De verdad vas a rendirte y abandonar a mitad de camino? El Coach Ares se enfadará.")) {
            stopPlayerAndCleanUp();
            // Penalty trigger on quitting early
            state.streak = 0;
            state.penaltyActive = true;
            addCoachMessage("Abandonaste el entrenamiento a la mitad. Eres un debilucho. Tienes un castigo pendiente ahora mismo.");
            saveState();
            updateUI();
        }
    });
}

// Convert duration strings like "45 seg" or "20 reps" or "5 min" to seconds
function parseDurationToSeconds(durStr) {
    const clean = durStr.toLowerCase().trim();
    if (clean.includes('seg')) {
        return parseInt(clean) || 30;
    }
    if (clean.includes('min')) {
        return (parseInt(clean) || 5) * 60;
    }
    if (clean.includes('rep') || clean.includes('total') || clean.includes('serie')) {
        return 20; // Default count for rep-based exercises in guided flow
    }
    return 30; // Default
}

// Speak instructions using browser SpeechSynthesis
function speak(text, callback) {
    if (!playerState.voiceEnabled || !('speechSynthesis' in window)) {
        if (callback) callback();
        return;
    }
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = 1.05; // Slightly faster for training pace
    utterance.pitch = 0.9; // Deeper voice
    
    // Try to find a male Spanish voice if available
    const voices = window.speechSynthesis.getVoices();
    const maleVoice = voices.find(v => v.lang.startsWith('es') && (v.name.toLowerCase().includes('google') || v.name.toLowerCase().includes('male')));
    if (maleVoice) {
        utterance.voice = maleVoice;
    }
    
    let called = false;
    if (callback) {
        utterance.onend = () => {
            if (!called) {
                called = true;
                callback();
            }
        };
        utterance.onerror = () => {
            if (!called) {
                called = true;
                callback();
            }
        };
        // Safety timeout
        setTimeout(() => {
            if (!called) {
                called = true;
                callback();
            }
        }, 15000);
    }
    
    window.speechSynthesis.speak(utterance);
}

// Starts the workout player sequence
function startWorkoutPlayer(workoutIndex) {
    playerState.workoutIndex = workoutIndex;
    playerState.workout = state.workouts[workoutIndex];
    playerState.isPaused = false;
    
    PLAYER_DOM.title.innerText = playerState.workout.title;
    PLAYER_DOM.day.innerText = playerState.workout.day;
    PLAYER_DOM.btnPauseIcon.className = "fa-solid fa-pause";
    PLAYER_DOM.btnPauseText.innerText = "Pausar";
    
    PLAYER_DOM.modal.classList.remove('hidden');
    
    startExerciseExplanation(0);
}

// Explains the exercise vocally before starting countdown
function startExerciseExplanation(exIndex) {
    playerState.exerciseIndex = exIndex;
    playerState.phase = 'warmup';
    playerState.isExplaining = true;
    playerState.secondsRemaining = 5;
    playerState.totalSeconds = 5;
    
    const currentEx = playerState.workout.exercises[exIndex];
    const explanation = EXERCISE_EXPLANATIONS[currentEx.name] || getGenericExplanation(currentEx.name);
    
    PLAYER_DOM.exerciseName.innerText = `Próximo: ${currentEx.name}`;
    PLAYER_DOM.instructions.innerText = explanation.desc;
    PLAYER_DOM.phase.innerText = "Explicación de Ares";
    PLAYER_DOM.phase.style.background = "rgba(16, 185, 129, 0.12)";
    PLAYER_DOM.phase.style.color = "var(--accent)";
    PLAYER_DOM.timerText.innerText = "--";
    
    const welcomeSpeech = `Okey haremos esto se hace así. El ejercicio es ${currentEx.name}. ${explanation.desc}. ¡Prepárate!`;
    PLAYER_DOM.coachMotivation.innerText = `Ares: "Okey haremos esto. Se hace así: ${currentEx.name}."`;
    
    speak(welcomeSpeech, () => {
        // Once speech finishes, start the actual preparation countdown
        if (playerState.isExplaining && !playerState.isPaused) {
            playerState.isExplaining = false;
            playerState.secondsRemaining = 5;
            playerState.totalSeconds = 5;
            
            PLAYER_DOM.phase.innerText = "Preparación";
            PLAYER_DOM.phase.style.background = "rgba(101, 163, 13, 0.12)";
            PLAYER_DOM.phase.style.color = "var(--accent-lime)";
            updateTimerProgress();
            
            speak("5");
        }
    });
    
    // Start tick loop
    if (playerState.intervalId) clearInterval(playerState.intervalId);
    playerState.intervalId = setInterval(tickPlayer, 1000);
}

// Player Timer Loop Ticks every 1000ms
function tickPlayer() {
    if (playerState.isPaused || playerState.isExplaining) return;
    
    playerState.secondsRemaining--;
    updateTimerProgress();
    
    if (playerState.secondsRemaining <= 0) {
        advancePlayerPhase();
    } else {
        // Countdown aloud during preparation
        if (playerState.phase === 'warmup' && playerState.secondsRemaining <= 5) {
            speak(playerState.secondsRemaining.toString());
        }
        // Countdown aloud during last 5 seconds of active exercise
        if (playerState.phase === 'active' && playerState.secondsRemaining <= 5) {
            speak(playerState.secondsRemaining.toString());
        }
    }
}

// Update SVG Circle Progress and Text timer
function updateTimerProgress() {
    PLAYER_DOM.timerText.innerText = String(playerState.secondsRemaining).padStart(2, '0');
    
    const perimeter = 283; // 2 * Math.PI * 45
    const ratio = Math.max(0, playerState.secondsRemaining / playerState.totalSeconds);
    const offset = perimeter * (1 - ratio);
    PLAYER_DOM.circleProgress.style.strokeDashoffset = offset;
}

// Manage transitions between Warmup, Active, and Rest phases
function advancePlayerPhase() {
    const currentWorkout = playerState.workout;
    const currentEx = currentWorkout.exercises[playerState.exerciseIndex];
    const exExplanation = EXERCISE_EXPLANATIONS[currentEx.name] || getGenericExplanation(currentEx.name);
    
    if (playerState.phase === 'warmup') {
        // Transition to ACTIVE Exercise phase
        playerState.phase = 'active';
        playerState.secondsRemaining = parseDurationToSeconds(currentEx.dur);
        playerState.totalSeconds = playerState.secondsRemaining;
        
        PLAYER_DOM.phase.innerText = "Entrenando";
        PLAYER_DOM.phase.style.background = "rgba(239, 68, 68, 0.12)";
        PLAYER_DOM.phase.style.color = "var(--danger)";
        PLAYER_DOM.exerciseName.innerText = currentEx.name;
        PLAYER_DOM.instructions.innerHTML = `<strong>Técnica:</strong> ${exExplanation.desc}<br><br><strong>Ejemplo:</strong> ${exExplanation.example}`;
        
        const startSpeech = `¡Empieza ya! Sostén el ritmo de ${currentEx.name} durante ${currentEx.dur}. ¡No te detengas!`;
        PLAYER_DOM.coachMotivation.innerText = `Ares: "${startSpeech}"`;
        speak(startSpeech);
        
    } else if (playerState.phase === 'active') {
        // Exercise completed! Check if there is a next exercise
        const isLastExercise = playerState.exerciseIndex >= currentWorkout.exercises.length - 1;
        
        if (isLastExercise) {
            // WORKOUT FINISHED SUCCESSFULLY!
            stopPlayerAndCleanUp();
            completeActiveWorkoutReward();
        } else {
            // Transition to REST phase before next exercise
            playerState.phase = 'rest';
            playerState.secondsRemaining = 15; // 15 seconds rest
            playerState.totalSeconds = 15;
            
            const nextEx = currentWorkout.exercises[playerState.exerciseIndex + 1];
            const nextExplanation = EXERCISE_EXPLANATIONS[nextEx.name] || getGenericExplanation(nextEx.name);
            
            PLAYER_DOM.phase.innerText = "Descanso";
            PLAYER_DOM.phase.style.background = "rgba(6, 182, 212, 0.12)";
            PLAYER_DOM.phase.style.color = "var(--level)";
            PLAYER_DOM.exerciseName.innerText = `Próximo: ${nextEx.name}`;
            PLAYER_DOM.instructions.innerText = nextExplanation.desc;
            
            const restSpeech = `¡Tiempo! Buen esfuerzo. Toma quince segundos de descanso. Camina lento y respira hondo. El siguiente será: ${nextEx.name}.`;
            PLAYER_DOM.coachMotivation.innerText = `Ares: "Tiempo. Descansa y respira profundo. Prepárate."`;
            speak(restSpeech);
        }
        
    } else if (playerState.phase === 'rest') {
        // Move to next exercise and start WARMUP preparation
        startExerciseExplanation(playerState.exerciseIndex + 1);
    }
    
    updateTimerProgress();
}

// Complete current workout reward handler
function completeActiveWorkoutReward() {
    const workoutIndex = playerState.workoutIndex;
    stopPlayerAndCleanUp();
    openFeedbackModal(workoutIndex, true);
}

// Opens the feedback modal to allow rating exercise performance
function openFeedbackModal(workoutIndex, wasGuided) {
    const workout = state.workouts[workoutIndex];
    if (!workout) return;
    
    const modal = document.getElementById('feedback-modal');
    const body = document.getElementById('feedback-modal-body');
    const commentsInput = document.getElementById('feedback-comments');
    const submitBtn = document.getElementById('btn-submit-feedback');
    
    commentsInput.value = '';
    body.innerHTML = '';
    
    workout.exercises.forEach((ex, idx) => {
        const row = document.createElement('div');
        row.className = 'feedback-exercise-row';
        row.innerHTML = `
            <div class="feedback-exercise-info">
                <span class="feedback-exercise-name">${ex.name}</span>
                <div class="text-muted" style="font-size:0.75rem;">${ex.dur}</div>
            </div>
            <div class="feedback-options-group">
                <button class="btn-feedback-opt active" data-index="${idx}" data-status="achieved">👍 Sí</button>
                <button class="btn-feedback-opt" data-index="${idx}" data-status="failed">👎 No</button>
            </div>
        `;
        body.appendChild(row);
    });
    
    // Wire button toggle listeners
    body.querySelectorAll('.btn-feedback-opt').forEach(btn => {
        btn.addEventListener('click', () => {
            const index = btn.getAttribute('data-index');
            const status = btn.getAttribute('data-status');
            const parent = btn.parentNode;
            parent.querySelectorAll('.btn-feedback-opt').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });
    
    // Wire submit click cleanly
    const newSubmitBtn = submitBtn.cloneNode(true);
    submitBtn.parentNode.replaceChild(newSubmitBtn, submitBtn);
    
    newSubmitBtn.addEventListener('click', () => {
        const rows = body.querySelectorAll('.feedback-exercise-row');
        const feedbackList = [];
        let completedCount = 0;
        let failedCount = 0;
        
        rows.forEach((row) => {
            const exName = row.querySelector('.feedback-exercise-name').innerText;
            const activeBtn = row.querySelector('.btn-feedback-opt.active');
            const status = activeBtn ? activeBtn.getAttribute('data-status') : 'achieved';
            
            feedbackList.push({ name: exName, status: status });
            if (status === 'achieved') {
                completedCount++;
            } else {
                failedCount++;
                if (!state.failedExercisesCount) state.failedExercisesCount = {};
                state.failedExercisesCount[exName] = (state.failedExercisesCount[exName] || 0) + 1;
            }
        });
        
        const comment = commentsInput.value.trim();
        modal.classList.add('hidden');
        
        finalizeWorkoutCompletion(workout, completedCount, failedCount, feedbackList, comment, wasGuided);
    });
    
    modal.classList.remove('hidden');
}

// Finalizes workout, grants rewards, writes chat feedback and scales difficulty
async function finalizeWorkoutCompletion(workout, completedCount, failedCount, feedbackList, comment, wasGuided) {
    gainXP(workout.xpReward);
    
    const today = getTodayDate();
    state.lastCheckInDate = today;
    state.streak += 1;
    state.penaltyActive = false;
    
    if (!state.feedbackHistory) state.feedbackHistory = [];
    state.feedbackHistory.push({
        date: today,
        workoutTitle: workout.title,
        exercises: feedbackList,
        comment: comment,
        completedCount: completedCount,
        failedCount: failedCount,
        wasGuided: wasGuided
    });
    
    let feedbackSummary = `Reporte de rutina: ${workout.title}.\n`;
    feedbackList.forEach(item => {
        feedbackSummary += `- ${item.name}: ${item.status === 'achieved' ? 'LOGRADO 👍' : 'FALLIDO 👎'}\n`;
    });
    if (comment) {
        feedbackSummary += `Nota del recluta: "${comment}"\n`;
    }
    
    addSystemNotification(`Has enviado retroalimentación del entrenamiento.`);
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message coach';
    typingDiv.id = 'typing-indicator-msg';
    typingDiv.innerHTML = `
        <div class="message-bubble">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    DOM.chatMessagesContainer.appendChild(typingDiv);
    scrollToBottom();
    
    let coachSpeech = '';
    try {
        if (state.geminiKey) {
            const userPrompt = `Acabo de terminar mi rutina diaria: "${workout.title}". Aquí está mi retroalimentación de qué pude hacer y qué no:\n${feedbackSummary}\n¿Qué me recomiendas y cómo ajustamos mi rendimiento?`;
            coachSpeech = await callGeminiAPI(userPrompt);
        } else {
            coachSpeech = getSimulatedFeedbackResponse(workout.title, completedCount, failedCount, comment, feedbackList);
        }
    } catch (e) {
        console.error(e);
        coachSpeech = getSimulatedFeedbackResponse(workout.title, completedCount, failedCount, comment, feedbackList);
    }
    
    const typingEl = document.getElementById('typing-indicator-msg');
    if (typingEl) typingEl.remove();
    
    addCoachMessage(coachSpeech);
    
    adjustWorkoutDifficulties();
    
    saveState();
    updateUI();
    
    alert(`¡Felicidades Recluta!\nHas guardado tu retroalimentación. Coach Ares ha analizado tu reporte en el Chat.\nXP ganados: +${workout.xpReward}`);
}

// Generate coach feedback fallback speech
function getSimulatedFeedbackResponse(workoutTitle, completedCount, failedCount, comment, feedbackList) {
    let response = "";
    const failedItems = feedbackList.filter(f => f.status === 'failed').map(f => f.name);
    
    if (failedCount === 0) {
        response = `¡Excelente trabajo hoy recluta! Veo que completaste todos los ejercicios de "${workoutTitle}" sin flaquear. ` +
                   (comment ? `Leí tu nota: "${comment}". Qué bueno que lo sientas así. ` : "") +
                   `Tu estamina y capacidad pulmonar se están adaptando rápido. Mantén este ritmo y tu novia notará la diferencia en poco tiempo. ¡Sigue así, sin aflojar!`;
    } else if (completedCount === 0) {
        response = `¿Es una broma, recluta? Me reportas que no pudiste completar NINGÚN ejercicio de "${workoutTitle}". ` +
                   `Tu resistencia está por los suelos. ` +
                   (comment ? `Y me pones de pretexto: "${comment}". ` : "") +
                   `¡Muévete! He reducido temporalmente las repeticiones y tiempos a la mitad para que dejes de poner excusas y empieces a sudar de verdad. ¡Te quiero ver cumpliendo mañana!`;
    } else {
        response = `Buen intento recluta, pero flaqueaste en algunos puntos clave. Completaste ${completedCount} ejercicios de "${workoutTitle}", pero fallaste en: ${failedItems.join(', ')}. ` +
                   (comment ? `Dices: "${comment}". ` : "") +
                   `Los ejercicios fallidos entrenan directamente tu core inferior y suelo pélvico. He reprogramado tus siguientes rutinas para reducir un poco el tiempo de esos movimientos para que puedas dominarlos. ¡Nada de rendirse!`;
    }
    return response;
}

// Adapt future templates dynamically
function adjustWorkoutDifficulties() {
    if (!state.failedExercisesCount) return;
    
    state.workouts.forEach(w => {
        w.exercises.forEach(ex => {
            const fails = state.failedExercisesCount[ex.name] || 0;
            if (fails > 0) {
                if (ex.dur.includes('seg')) {
                    const sec = parseInt(ex.dur) || 30;
                    if (sec > 15) {
                        ex.dur = `${Math.max(15, sec - 5)} seg`;
                    }
                } else if (ex.dur.includes('reps') || ex.dur.includes('rep')) {
                    const reps = parseInt(ex.dur) || 15;
                    if (reps > 8) {
                        ex.dur = `${Math.max(8, reps - 2)} reps`;
                    }
                }
            }
        });
    });
}

// Clear interval and hide player overlay
function stopPlayerAndCleanUp() {
    if (playerState.intervalId) {
        clearInterval(playerState.intervalId);
        playerState.intervalId = null;
    }
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
    PLAYER_DOM.modal.classList.add('hidden');
}

// Wire voice engine loader
function setupModalEvents() {
    DOM.btnCloseModal.addEventListener('click', () => {
        DOM.explanationModal.classList.add('hidden');
    });
    
    DOM.explanationModal.addEventListener('click', (e) => {
        if (e.target === DOM.explanationModal) {
            DOM.explanationModal.classList.add('hidden');
        }
    });
}

// Wire the startup events for modal
const baseSetupModalEvents = setupModalEvents;
setupModalEvents = function() {
    baseSetupModalEvents();
    setupPlayerEvents();
};

// Intercept workouts completing to trigger active player mode
const baseRenderWorkouts = renderWorkouts;
renderWorkouts = function() {
    baseRenderWorkouts();
    
    document.querySelectorAll('.btn-start-workout').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const workout = state.workouts[idx];
        const isRecup = workout.category === 'recuperacion';
        
        // Clone button to remove previous event listeners
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
        
        if (!isRecup) {
            newBtn.innerHTML = `<i class="fa-solid fa-person-running"></i> Comenzar Rutina`;
            newBtn.addEventListener('click', (e) => {
                startWorkoutPlayer(idx);
            });
        } else {
            newBtn.innerHTML = `<i class="fa-solid fa-check-double"></i> Marcar Completado`;
            newBtn.addEventListener('click', (e) => {
                openFeedbackModal(idx, false);
            });
        }
    });
};

