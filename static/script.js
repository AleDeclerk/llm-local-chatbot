// === State ===
let currentConversationId = null;
let isStreaming = false;
let abortController = null;
let currentModel = null;

const DEFAULT_MODEL = 'qwen2.5:14b';

const quotes = [
    '"La música es el lenguaje del espíritu." — Kahlil Gibran',
    '"El cello es el instrumento más cercano a la voz humana." — Yo-Yo Ma',
    '"La música expresa lo que no puede decirse con palabras." — Victor Hugo',
    '"Sin música, la vida sería un error." — Friedrich Nietzsche',
    '"La música es el arte más directo, entra por el oído y va al corazón." — Magdalena Martínez',
    '"El cello puede expresar todo: desde la tristeza más profunda hasta la alegría más pura." — Pablo Casals',
    '"Cada día practico, cada día aprendo algo nuevo. El cello es mi compañero de vida." — Mischa Maisky',
    '"La música nos da un lugar donde las cosas que no se pueden decir encuentran voz." — Jacqueline du Pré',
    '"Soy un esclavo de la música. Ella me domina, me fascina." — Sheku Kanneh-Mason',
    '"El sonido del cello tiene la profundidad del alma humana." — Mstislav Rostropovich',
];

// === DOM Elements ===
const sidebar = document.getElementById('sidebar');
const hamburger = document.getElementById('hamburger');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const conversationList = document.getElementById('conversationList');
const btnNewChat = document.getElementById('btnNewChat');
const welcomeScreen = document.getElementById('welcomeScreen');
const chatContainer = document.getElementById('chatContainer');
const messagesDiv = document.getElementById('messages');
const typingIndicator = document.getElementById('typingIndicator');
const messageInput = document.getElementById('messageInput');
const btnSend = document.getElementById('btnSend');
const modelName = document.getElementById('modelName');
const modelDropdown = document.getElementById('modelDropdown');
const welcomeQuote = document.getElementById('welcomeQuote');

// === Marked.js Configuration ===
marked.setOptions({
    highlight: function(code, lang) {
        if (lang && hljs.getLanguage(lang)) {
            try { return hljs.highlight(code, { language: lang }).value; } catch (_) {}
        }
        return hljs.highlightAuto(code).value;
    },
    gfm: true,
    breaks: true,
});

// === Initialize ===
async function init() {
    currentModel = DEFAULT_MODEL;
    modelName.textContent = currentModel;
    welcomeQuote.textContent = quotes[Math.floor(Math.random() * quotes.length)];
    await loadConversations();
    showWelcome();
}

// === Conversations ===
async function loadConversations() {
    try {
        const res = await fetch('/api/conversations');
        const conversations = await res.json();
        renderConversationList(conversations);
    } catch (e) {
        console.error('Error loading conversations:', e);
    }
}

function renderConversationList(conversations) {
    conversationList.innerHTML = '';
    conversations.forEach(conv => {
        const item = document.createElement('div');
        item.className = 'conv-item' + (conv.id === currentConversationId ? ' active' : '');
        item.innerHTML = `
            <span class="conv-item-title">${escapeHtml(conv.title || 'Nueva conversación')}</span>
            <button class="conv-item-delete" title="Eliminar">✕</button>
        `;
        item.querySelector('.conv-item-title').addEventListener('click', () => loadConversation(conv.id));
        item.querySelector('.conv-item-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteConversation(conv.id);
        });
        conversationList.appendChild(item);
    });
}

async function createConversation() {
    try {
        const res = await fetch('/api/conversations', { method: 'POST' });
        const conv = await res.json();
        currentConversationId = conv.id;
        await loadConversations();
        showChat();
        messagesDiv.innerHTML = '';
        messageInput.focus();
        closeSidebarMobile();
    } catch (e) {
        console.error('Error creating conversation:', e);
    }
}

async function loadConversation(id) {
    if (isStreaming) abortStream();
    try {
        const res = await fetch(`/api/conversations/${id}`);
        if (!res.ok) {
            await loadConversations();
            return;
        }
        const conv = await res.json();
        currentConversationId = conv.id;
        showChat();
        messagesDiv.innerHTML = '';
        conv.messages.forEach(msg => appendMessage(msg.role, msg.content));
        scrollToBottom();
        await loadConversations();
        closeSidebarMobile();
    } catch (e) {
        console.error('Error loading conversation:', e);
    }
}

async function deleteConversation(id) {
    try {
        await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
        if (currentConversationId === id) {
            currentConversationId = null;
            showWelcome();
        }
        await loadConversations();
    } catch (e) {
        console.error('Error deleting conversation:', e);
    }
}

// === Chat ===
async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text || isStreaming) return;
    if (text.length > 10000) {
        showError('El mensaje es demasiado largo (máximo 10,000 caracteres).');
        return;
    }

    if (!currentConversationId) {
        await createConversation();
    }

    appendMessage('user', text);
    messageInput.value = '';
    autoResizeInput();
    updateSendButton();
    scrollToBottom();

    isStreaming = true;
    updateSendButton();
    typingIndicator.classList.remove('hidden');
    scrollToBottom();

    abortController = new AbortController();
    let assistantDiv = null;
    let fullResponse = '';

    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                conversation_id: currentConversationId,
                message: text,
                model: currentModel,
            }),
            signal: abortController.signal,
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        let streamDone = false;
        while (!streamDone) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split('\n\n');
            buffer = parts.pop();

            for (const part of parts) {
                if (!part.trim()) continue;
                const lines = part.split('\n');
                const eventLine = lines.find(l => l.startsWith('event:'));
                const dataLine = lines.find(l => l.startsWith('data: '));
                if (!dataLine) continue;

                if (eventLine && eventLine.includes('error')) {
                    const data = JSON.parse(dataLine.slice(6));
                    showError(data.error);
                    streamDone = true;
                    break;
                }

                const data = JSON.parse(dataLine.slice(6));
                if (data.done) {
                    streamDone = true;
                    break;
                }

                fullResponse += data.content;
                if (!assistantDiv) {
                    assistantDiv = appendMessage('assistant', '');
                    typingIndicator.classList.add('hidden');
                }
                assistantDiv.innerHTML = renderMarkdown(fullResponse);
                scrollToBottom();
            }
        }
    } catch (e) {
        if (e.name === 'AbortError') {
            // Stream was intentionally aborted
        } else {
            showError('No se pudo conectar con el servidor. Verificá que esté corriendo.');
        }
    } finally {
        isStreaming = false;
        abortController = null;
        typingIndicator.classList.add('hidden');
        updateSendButton();
        try {
            if (assistantDiv) {
                assistantDiv.innerHTML = renderMarkdown(fullResponse);
                addCopyButtons(assistantDiv);
            }
            await loadConversations();
        } catch (e) {
            console.error('Error in post-stream cleanup:', e);
        }
    }
}

function abortStream() {
    if (abortController) {
        abortController.abort();
        abortController = null;
    }
    isStreaming = false;
    typingIndicator.classList.add('hidden');
    updateSendButton();
}

// === Rendering ===
function appendMessage(role, content) {
    const div = document.createElement('div');
    div.className = `message message-${role}`;
    if (role === 'user') {
        div.textContent = content;
    } else {
        div.innerHTML = renderMarkdown(content);
        addCopyButtons(div);
    }
    messagesDiv.appendChild(div);
    return div;
}

function renderMarkdown(text) {
    if (!text) return '';
    return marked.parse(text);
}

function addCopyButtons(container) {
    container.querySelectorAll('pre').forEach(pre => {
        if (pre.parentElement.classList.contains('code-block-wrapper')) return;
        const wrapper = document.createElement('div');
        wrapper.className = 'code-block-wrapper';
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        const btn = document.createElement('button');
        btn.className = 'btn-copy';
        btn.textContent = 'Copiar';
        btn.addEventListener('click', () => {
            const code = pre.querySelector('code');
            navigator.clipboard.writeText(code ? code.textContent : pre.textContent);
            btn.textContent = '¡Copiado!';
            setTimeout(() => btn.textContent = 'Copiar', 1500);
        });
        wrapper.appendChild(btn);
    });
}

function showError(message) {
    const div = document.createElement('div');
    div.className = 'message message-assistant';
    div.style.borderColor = 'var(--danger)';
    div.textContent = message;
    messagesDiv.appendChild(div);
    scrollToBottom();
}

function scrollToBottom() {
    requestAnimationFrame(() => {
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    });
}

// === Model Selector ===
modelName.addEventListener('click', async () => {
    if (!modelDropdown.classList.contains('hidden')) {
        modelDropdown.classList.add('hidden');
        return;
    }
    try {
        const res = await fetch('/api/models');
        if (!res.ok) throw new Error();
        const models = await res.json();
        modelDropdown.innerHTML = '';
        models.forEach(m => {
            const opt = document.createElement('div');
            opt.className = 'model-option' + (m.name === currentModel ? ' active' : '');
            opt.textContent = `${m.name} (${m.size})`;
            opt.addEventListener('click', () => {
                currentModel = m.name;
                modelName.textContent = currentModel;
                modelDropdown.classList.add('hidden');
            });
            modelDropdown.appendChild(opt);
        });
        modelDropdown.classList.remove('hidden');
    } catch {
        modelDropdown.innerHTML = '<div class="model-option">Error al cargar modelos</div>';
        modelDropdown.classList.remove('hidden');
    }
});

document.addEventListener('click', (e) => {
    if (!e.target.closest('.model-selector')) {
        modelDropdown.classList.add('hidden');
    }
});

// === UI Helpers ===
function showWelcome() {
    welcomeScreen.classList.remove('hidden');
    chatContainer.classList.add('hidden');
    welcomeQuote.textContent = quotes[Math.floor(Math.random() * quotes.length)];
}

function showChat() {
    welcomeScreen.classList.add('hidden');
    chatContainer.classList.remove('hidden');
}

function updateSendButton() {
    btnSend.disabled = isStreaming || !messageInput.value.trim();
}

function autoResizeInput() {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 150) + 'px';
}

function escapeHtml(text) {
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
}

function closeSidebarMobile() {
    if (window.innerWidth <= 768) {
        sidebar.classList.remove('open');
        sidebarOverlay.classList.add('hidden');
    }
}

// === Topic Chat (click on cellist/cello images) ===
async function startTopicChat(topic) {
    await createConversation();
    messageInput.value = topic;
    await sendMessage();
}

document.querySelectorAll('[data-topic]').forEach(el => {
    el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const topic = el.dataset.topic;
        if (topic) startTopicChat(topic);
    });
});

// === Event Listeners ===
btnSend.addEventListener('click', sendMessage);
btnNewChat.addEventListener('click', createConversation);

messageInput.addEventListener('input', () => {
    updateSendButton();
    autoResizeInput();
});

messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

hamburger.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    sidebarOverlay.classList.toggle('hidden');
});

sidebarOverlay.addEventListener('click', closeSidebarMobile);

// === Start ===
init();
