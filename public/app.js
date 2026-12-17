
const $ = (id) => document.getElementById(id);

const state = {
  messages: JSON.parse(localStorage.getItem("samantha_chats") || "[]"),
  memories: JSON.parse(localStorage.getItem("samantha_memories") || "[]"),
  attachment: null,
  planMode: false,
  busy: false
};

const saveMessages = () =>
  localStorage.setItem("samantha_chats", JSON.stringify(state.messages));

const saveMemories = () =>
  localStorage.setItem("samantha_memories", JSON.stringify(state.memories));

function addMessage(role, content) {
  state.messages.push({ role, content, time: Date.now() });
  saveMessages();
  renderMessages();
}

function renderMessages() {
  const area = $("messages");
  area.replaceChildren();

  state.messages.forEach((item) => {
    const bubble = document.createElement("article");
    bubble.className = "message " + item.role;
    const heading = document.createElement("strong");
    heading.textContent = item.role === "user" ? "You" : "Samantha";
    const body = document.createElement("p");
    body.textContent = item.content;
    bubble.append(heading, body);
    area.appendChild(bubble);
  });

  area.scrollTop = area.scrollHeight;
}

function offlineReply(message) {
  const q = message.toLowerCase();

  if (q.includes("namaste") || q.includes("hello") || q.includes("नमस्ते")) {
    return "नमस्ते! मैं Samantha हूँ। बताइए, मैं आपकी क्या मदद कर सकती हूँ?";
  }

  if (q.includes("date") || q.includes("तारीख")) {
    return "आज की तारीख है " + new Date().toLocaleDateString("hi-IN");
  }

  if (q.includes("time") || q.includes("समय")) {
    return "अभी समय है " + new Date().toLocaleTimeString("hi-IN");
  }

  if (q.includes("capabilities") || q.includes("क्षमता")) {
    return "मैं चैट, लोकल मेमोरी, वॉइस, फाइल और इमेज अटैचमेंट तथा ऑनलाइन AI कनेक्शन सपोर्ट करती हूँ।";
  }

  return "मैंने आपका संदेश समझा: " + message +
    "\n\nअभी ऑनलाइन AI कनेक्शन उपलब्ध नहीं है। कृपया Cloudflare API सेटअप जाँचें।";
}

async function sendMessage(message) {
  if (!message.trim() || state.busy) return;

  state.busy = true;
  addMessage("user", message);

  $("send").disabled = true;

  try {
    const settings = getSettings();

    if (settings.mode === "offline") {
      const reply = offlineReply(message);
      addMessage("assistant", reply);
      speak(reply);
      return;
    }

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        provider: settings.provider,
        accessCode: settings.accessCode,
        planMode: state.planMode,
        memories: state.memories,
        attachment: state.attachment
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "AI connection failed");
    }

    const reply = data.reply || data.response || "कोई जवाब नहीं मिला।";
    addMessage("assistant", reply);
    speak(reply);

  } catch (error) {
    const reply = "ऑनलाइन AI कनेक्शन में समस्या: " + error.message +
      "\n\nआप Offline mode में बातचीत जारी रख सकते हैं।";
    addMessage("assistant", reply);
  } finally {
    state.busy = false;
    $("send").disabled = false;
  }
}

function getSettings() {
  return {
    mode: localStorage.getItem("samantha_mode") || "hybrid",
    provider: localStorage.getItem("samantha_provider") || "openai",
    accessCode: localStorage.getItem("samantha_access_code") || "",
    voiceEnabled: localStorage.getItem("samantha_voice") !== "false"
  };
}

function speak(message) {
  if (!getSettings().voiceEnabled || !("speechSynthesis" in window)) return;

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = $("language").value || "hi-IN";

  const selected = $("voiceSelect").value;
  const voice = speechSynthesis.getVoices().find(v => v.name === selected);

  if (voice) utterance.voice = voice;

  speechSynthesis.speak(utterance);
}

function loadVoices() {
  if (!("speechSynthesis" in window)) return;

  $("voiceSelect").replaceChildren();

  speechSynthesis.getVoices().forEach(voice => {
    const option = document.createElement("option");
    option.value = voice.name;
    option.textContent = voice.name + " (" + voice.lang + ")";
    $("voiceSelect").appendChild(option);
  });
}

$("composer").addEventListener("submit", (event) => {
  event.preventDefault();

  const input = $("prompt");
  const message = input.value.trim();

  if (!message) return;

  input.value = "";
  sendMessage(message);
});

$("settingsBtn").addEventListener("click", () => {
  const settings = getSettings();

  $("mode").value = settings.mode;
  $("provider").value = settings.provider;
  $("accessCode").value = settings.accessCode;
  $("voiceEnabled").checked = settings.voiceEnabled;

  $("settingsDialog").showModal();
});

$("saveSettings").addEventListener("click", () => {
  localStorage.setItem("samantha_mode", $("mode").value);
  localStorage.setItem("samantha_provider", $("provider").value);
  localStorage.setItem("samantha_access_code", $("accessCode").value);
  localStorage.setItem("samantha_voice", $("voiceEnabled").checked);

  $("settingsDialog").close();
  checkHealth();
});

$("planMode").addEventListener("click", () => {
  state.planMode = !state.planMode;
  $("planMode").textContent = "🗺️ Plan mode: " + (state.planMode ? "On" : "Off");
});

$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state.messages, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "samantha-chat.json";
  link.click();
  URL.revokeObjectURL(url);
});

$("clear").addEventListener("click", () => {
  if (!confirm("क्या आप पूरी चैट मिटाना चाहते हैं?")) return;

  state.messages = [];
  saveMessages();
  renderMessages();
});

$("memoryBtn").addEventListener("click", () => {
  renderMemories();
  $("memoryDialog").showModal();
});

$("closeMemory").addEventListener("click", () => {
  $("memoryDialog").close();
});

$("addMemory").addEventListener("click", () => {
  const value = $("memoryInput").value.trim();

  if (!value) return;

  state.memories.push(value);
  saveMemories();

  $("memoryInput").value = "";
  renderMemories();
});

$("clearMemory").addEventListener("click", () => {
  if (!confirm("सभी memories मिटाएँ?")) return;

  state.memories = [];
  saveMemories();
  renderMemories();
});

function renderMemories() {
  const list = $("memoryList");
  list.replaceChildren();

  state.memories.forEach((memory, index) => {
    const item = document.createElement("div");
    const text = document.createElement("span");
    const button = document.createElement("button");

    text.textContent = memory;
    button.textContent = "हटाएँ";

    button.addEventListener("click", () => {
      state.memories.splice(index, 1);
      saveMemories();
      renderMemories();
    });

    item.append(text, button);
    list.appendChild(item);
  });
}

$("attachment").addEventListener("change", async (event) => {
  const file = event.target.files[0];

  if (!file) return;

  const allowed = [
    "image/jpeg", "image/png", "image/webp",
    "text/plain", "text/markdown", "text/csv",
    "application/json"
  ];

  if (!allowed.includes(file.type)) {
    alert("यह file type अभी support नहीं है।");
    return;
  }

  if (file.size > 250 * 1024) {
    alert("File 250 KB से छोटी होनी चाहिए।");
    return;
  }

  const isImage = file.type.startsWith("image/");

  if (isImage) {
    const reader = new FileReader();

    reader.onload = () => {
      state.attachment = {
        name: file.name,
        type: file.type,
        data: reader.result
      };

      $("attachmentInfo").hidden = false;
      $("attachmentInfo").textContent = "Attached: " + file.name;
    };

    reader.readAsDataURL(file);
  } else {
    state.attachment = {
      name: file.name,
      type: file.type,
      text: await file.text()
    };

    $("attachmentInfo").hidden = false;
    $("attachmentInfo").textContent = "Attached: " + file.name;
  }
});

$("mic").addEventListener("click", () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("इस browser में speech recognition उपलब्ध नहीं है।");
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = $("language").value || "hi-IN";
  recognition.onresult = event => {
    $("prompt").value = event.results[0][0].transcript;
  };

  recognition.start();
});

$("stopVoice").addEventListener("click", () => {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
});

document.querySelectorAll("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => {
    $("prompt").value = button.dataset.prompt;
    $("prompt").focus();
  });
});

async function checkHealth() {
  try {
    const response = await fetch("/api/health");
    const data = await response.json();

    $("connection").textContent = response.ok
      ? "● Server connected"
      : "● Server issue";
  } catch {
    $("connection").textContent = "● Offline / not connected";
  }
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

renderMessages();
loadVoices();

if ("speechSynthesis" in window) {
  speechSynthesis.onvoiceschanged = loadVoices;
}

checkHealth();
