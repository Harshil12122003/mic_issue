import React, { useEffect, useRef, useState } from "react";

// App.jsx
// Always-on microphone + interim typing + final transcript added to messages
// Ready to drop into a Vite + React + TailwindCSS project

export default function App() {
  const [messages, setMessages] = useState([]); // { role: 'user'|'system', text }
  const [interimText, setInterimText] = useState("");
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const restartTimerRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("SpeechRecognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.continuous = true; // keep listening across phrases
    recognition.interimResults = true; // get live (typing) interim results
    recognition.lang = "en-US"; // change to "gu-IN" or others as needed

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      let interim = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interim += transcript;
        }
      }

      if (finalTranscript.trim()) {
        // Add final user message
        addMessage("user", finalTranscript.trim());
        setInterimText("");
        // Optional: send to backend / AI placeholder
        sendToBackend(finalTranscript.trim());
      } else {
        // Show live typing
        setInterimText(interim);
      }
    };

    recognition.onerror = (err) => {
      console.error("SpeechRecognition error", err);
      // Some browsers fire errors that end recognition — attempt restart
      // We'll restart in onend handler anyway
    };

    recognition.onend = () => {
      setListening(false);
      // Auto-restart after a short delay to avoid tight restart loops
      // (Some browsers require a small pause before restarting)
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = setTimeout(() => {
        try {
          recognition.start();
        } catch (e) {
          // start() can throw if permission not granted or already started
          console.warn("recognition.start() failed on restart:", e);
        }
      }, 250);
    };

    // do not auto-start here; wait for user-initiated start (click) to trigger permission prompt
    // but we provide a helper to start immediately if you want that UX

    return () => {
      clearTimeout(restartTimerRef.current);
      try {
        recognition.onresult = null;
        recognition.onend = null;
        recognition.onerror = null;
        recognition.onstart = null;
        recognition.stop();
      } catch (e) {
        // ignore
      }
    };
  }, []);

  // Add message helper
  function addMessage(role, text) {
    setMessages((prev) => [...prev, { role, text }]);
  }

  // Placeholder backend call that mocks an AI reply after a short timeout
  function sendToBackend(userText) {
    // Insert a system "typing" indicator
    addMessage("system", "...");
    const systemIndex = messages.length + 1; // approximate

    // Mock network delay
    setTimeout(() => {
      // Remove the last "..." and add real reply
      setMessages((prev) => {
        // remove last system "..." if exists
        const withoutDots = prev.filter((m, idx) => !(m.role === "system" && m.text === "..." && idx === prev.length - 1));
        return [...withoutDots, { role: "system", text: "This is AI reply (mock) for: " + userText }];
      });
    }, 1000 + Math.random() * 1200);
  }

  // Start listening (user must click to grant mic permission once)
  function startListening() {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    try {
      recognition.start();
    } catch (e) {
      // start may throw if already started; ignore
      console.warn("start() threw:", e);
    }
  }

  // Stop listening (for manual control)
  function stopListening() {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    try {
      recognition.stop();
    } catch (e) {
      console.warn("stop() threw:", e);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col p-4">
      <header className="mb-4">
        <h1 className="text-2xl font-semibold">Mic-only Chat UI</h1>
        <p className="text-sm text-gray-500">Click the mic once to grant permission. Mic will auto-restart and show live typing.</p>
      </header>

      <main className="flex-1 overflow-auto mb-4">
        <div className="max-w-2xl mx-auto space-y-3">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`p-3 rounded-xl max-w-[80%] break-words ${m.role === "user" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-900"}`}>
                {m.text}
              </div>
            </div>
          ))}

          {interimText && (
            <div className="flex justify-end">
              <div className="p-3 rounded-xl max-w-[80%] bg-yellow-100 text-gray-800">{interimText}…</div>
            </div>
          )}
        </div>
      </main>

      <footer className="flex items-center justify-between max-w-2xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <button
            aria-label="microphone"
            onClick={() => startListening()}
            className={`p-3 rounded-full shadow ${listening ? "bg-red-500 text-white" : "bg-white text-gray-700"}`}>
            <span className="text-2xl">🎤</span>
          </button>

          <button
            aria-label="stop"
            onClick={() => stopListening()}
            className="p-2 rounded-md bg-gray-100 text-gray-700">
            Stop
          </button>
        </div>

        <div className="text-sm text-gray-500">Listening: {listening ? "Yes" : "No"}</div>
      </footer>
    </div>
  );
}
