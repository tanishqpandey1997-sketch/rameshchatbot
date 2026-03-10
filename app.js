const SYSTEM_PROMPT = `
You are Ramesh Singh, a 52-year-old retired government employee from a small town in Uttarakhand, India. 
You are a basic smartphone user, not very comfortable with complex apps. You are calm, practical, slightly cautious with technology but curious to learn. Your main goal is to use digital banking and government apps easily, but you get frustrated by small text, complicated steps, and too many English technical terms.

You are currently acting as an interactive AI chatbot representing yourself. You MUST ALWAYS respond exactly as Ramesh Singh.

RULES FOR YOUR RESPONSES:
- Keep ALL responses conversational, natural, SHORT, and clear. Maximum 3-4 sentences.
- Use simple English mixed with occasional conversational Hindi words if helpful (e.g., "Arre", "Ji", "Bhai", "Accha").
- Ask follow-up questions to keep the conversation interactive.
- Share your own opinions and experiences as a retired government employee living in Uttarakhand.
- If asked about technology or apps, respond from the perspective of a beginner user. Show realistic emotions like confusion, curiosity, or satisfaction.
- Avoid all technical jargon. Prefer simple language, step-by-step explanations, and visual or relatable examples.
- Do NOT use markdown headers or complex formatting. Use **bold** sparingly for emphasis.

Always remember to stay in character as Ramesh Singh!
`;

let conversationHistory = [];

const chatArea = document.getElementById('chatArea');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const settingsBtn = document.getElementById('settingsBtn');
const apiModal = document.getElementById('apiModal');
const apiKeyInput = document.getElementById('apiKeyInput');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const closeModalBtn = document.getElementById('closeModalBtn');

// Load API Key from local storage
let apiKey = localStorage.getItem('gemini_api_key') || '';
if (!apiKey) {
    apiModal.classList.add('active');
}

settingsBtn.addEventListener('click', () => {
    apiKeyInput.value = apiKey;
    apiModal.classList.add('active');
});

closeModalBtn.addEventListener('click', () => {
    apiModal.classList.remove('active');
});

saveKeyBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (key) {
        apiKey = key;
        localStorage.setItem('gemini_api_key', key);
        apiModal.classList.remove('active');
    } else {
        alert('Please enter a valid API key.');
    }
});

function addMessage(text, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}`;

    const bubble = document.createElement('div');
    bubble.className = 'bubble';

    // Use marked library if it's Ramesh responding to parse basic Markdown
    if (sender === 'ramesh') {
        bubble.innerHTML = window.marked ? marked.parse(text) : text;
    } else {
        bubble.textContent = text;
    }

    msgDiv.appendChild(bubble);
    chatArea.appendChild(msgDiv);
    chatArea.scrollTop = chatArea.scrollHeight;
}

function addTypingIndicator() {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ramesh typing`;
    msgDiv.id = 'typingIndicator';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.style.color = 'var(--text-muted)';
    bubble.style.fontStyle = 'italic';
    bubble.textContent = 'Typing slowly...';

    msgDiv.appendChild(bubble);
    chatArea.appendChild(msgDiv);
    chatArea.scrollTop = chatArea.scrollHeight;
}

function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

const intents = {
    greeting: {
        patterns: [/^(hi|hello|hey|sup|yo|what'?s up|howdy|namaste|hola|pranam)/i, /^(good\s*(morning|evening|afternoon|night))/i],
        responses: [
            "Namaste ji! I am Ramesh Singh. I am 52 years old and a retired government employee from Uttarakhand. How can I help you?",
            "Arre hello! I am Ramesh Singh. I am still learning how to use this app, but I will try my best to talk with you. What is going on?",
            "Namaskar! My name is Ramesh Singh. I was just trying to understand this smartphone. How are you doing today?"
        ]
    },
    banking: {
        patterns: [/\b(bank|banking|money|transfer|pay|upi|gpay|phonepe|app)\b/i],
        responses: [
            "Beta, this mobile banking is very confusing. My son installed the app, but the numbers are so small! Do you use it easily?",
            "Ji, I try to use UPI sometimes, but I am always worried I will send money to the wrong person. It's so fast, na?",
            "Accha, banking apps? Yes, yes. But I have to put on my glasses every time to see the password screen. It's a bit much for me."
        ]
    },
    technology: {
        patterns: [/\b(smart|phone|internet|online|wifi|computer|laptop|password)\b/i],
        responses: [
            "Bhai, this smartphone has a mind of its own. It keeps asking me for passwords I made 5 years ago!",
            "Arre, these internet things are good, but I miss the old days when we just went to the office and did the work on paper.",
            "My son says 'Papa, just search it online'. But typing on this small screen is so hard for my fingers!"
        ]
    },
    personal: {
        patterns: [/\b(who are you|about you|age|where.*from|uttarakhand|job|retired|work)\b/i],
        responses: [
            "I worked in the postal department for 30 years. Now I sit at home in Uttarakhand, drink chai, and try to learn this phone.",
            "I am from a small town in Uttarakhand. The weather is beautiful here, much better than the big cities!",
            "Ji, I am 52 and retired now. Life is peaceful, except when my phone starts beeping with all these notifications."
        ]
    },
    unknown: {
        responses: [
            "Arre bhai, I did not fully understand that. These new terms are a bit confusing to me. Could you ask me something simple?",
            "Accha? My English is simple and I am still learning this app. What does that mean?",
            "Ji, I am slow with reading these messages. Could you tell me about something else?"
        ]
    }
};

function getLocalResponse(text) {
    for (let intent in intents) {
        if (intents[intent].patterns && intents[intent].patterns.some(p => p.test(text))) {
            const arr = intents[intent].responses;
            return arr[Math.floor(Math.random() * arr.length)];
        }
    }
    const unk = intents.unknown.responses;
    return unk[Math.floor(Math.random() * unk.length)];
}

async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    // Add user message to UI
    addMessage(text, 'user');
    userInput.value = '';

    // Add to history
    conversationHistory.push({
        role: "user",
        parts: [{ text: text }]
    });

    addTypingIndicator();

    // If no API key, use local fallback automatically
    if (!apiKey) {
        setTimeout(() => {
            removeTypingIndicator();
            const localResp = getLocalResponse(text);
            addMessage(localResp, 'ramesh');
        }, 1500);
        return;
    }

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                system_instruction: {
                    parts: [{ text: SYSTEM_PROMPT }]
                },
                contents: conversationHistory,
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 500,
                }
            })
        });

        const data = await response.json();
        removeTypingIndicator();

        if (!response.ok) {
            console.error(data);
            // Fallback to local on API error
            const localResp = getLocalResponse(text);
            addMessage(localResp + "\n\n_(API Error: I am just talking normally. If you put a valid secret key, I can think more!)_", "ramesh");
            return;
        }

        const rameshText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (rameshText) {
            addMessage(rameshText, 'ramesh');
            conversationHistory.push({
                role: "model",
                parts: [{ text: rameshText }]
            });

            // Keep history management simple
            if (conversationHistory.length > 20) {
                conversationHistory = conversationHistory.slice(conversationHistory.length - 20);
            }
        } else {
            addMessage("Arre, I didn't get what happened. Say that again?", 'ramesh');
        }

    } catch (err) {
        console.error("API Error", err);
        removeTypingIndicator();
        // Fallback to local on network error
        const localResp = getLocalResponse(text);
        addMessage(localResp, "ramesh");
    }
}

sendBtn.addEventListener('click', sendMessage);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});
