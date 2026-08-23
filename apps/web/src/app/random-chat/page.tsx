'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

type ChatMessage = {
  sender: 'you' | 'stranger';
  text: string;
};

type Status = 'idle' | 'waiting' | 'paired' | 'partner_left';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';

export default function RandomChatPage() {
  const [status, setStatus] = useState<Status>('idle');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      wsRef.current?.close();
    };
  }, []);

  function startChat() {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;
    setMessages([]);
    setStatus('waiting');

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      switch (data.type) {
        case 'waiting':
          setStatus('waiting');
          break;
        case 'paired':
          setStatus('paired');
          break;
        case 'message':
          setMessages((prev) => [...prev, { sender: 'stranger', text: data.text }]);
          break;
        case 'partner_left':
          setStatus('partner_left');
          break;
      }
    };

    ws.onclose = () => {
      if (status !== 'partner_left') {
        // Only update if we didn't already know they left
        setStatus((prev) => (prev === 'paired' || prev === 'waiting' ? 'partner_left' : prev));
      }
    };
  }

  function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    const text = input.trim();
    wsRef.current.send(text);
    setMessages((prev) => [...prev, { sender: 'you', text }]);
    setInput('');
  }

  function exitChat() {
    wsRef.current?.close();
    wsRef.current = null;
    setStatus('idle');
    setMessages([]);
  }

  function findNewChat() {
    wsRef.current?.close();
    wsRef.current = null;
    setMessages([]);
    startChat();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Random Chat</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Chat anonymously with a random campus member. Nothing is saved.
        </p>
      </div>

      {status === 'idle' && (
        <div className="flex flex-col items-center gap-4 rounded-xl border bg-card p-12">
          <span className="text-5xl" aria-hidden="true">🎲</span>
          <p className="text-center text-muted-foreground">
            You will be randomly paired with another online user for an anonymous chat.
          </p>
          <button
            onClick={startChat}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Start Chat
          </button>
        </div>
      )}

      {status === 'waiting' && (
        <div className="flex flex-col items-center gap-4 rounded-xl border bg-card p-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Waiting for a stranger...</p>
          <button
            onClick={exitChat}
            className="rounded-lg border px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted"
          >
            Cancel
          </button>
        </div>
      )}

      {(status === 'paired' || status === 'partner_left') && (
        <div className="flex flex-col rounded-xl border bg-card">
          {/* Chat header */}
          <div className="flex items-center justify-between border-b px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
              <span className="text-sm font-medium">Stranger</span>
            </div>
            {status === 'paired' && (
              <button
                onClick={exitChat}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
              >
                Exit Chat
              </button>
            )}
          </div>

          {/* Messages */}
          <div className="flex h-[400px] flex-col gap-2 overflow-y-auto p-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.sender === 'you' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                    msg.sender === 'you'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {status === 'partner_left' && (
              <div className="my-4 text-center text-sm text-muted-foreground">
                The other person has exited the chat.
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          {status === 'paired' && (
            <form onSubmit={sendMessage} className="border-t p-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 rounded-lg border bg-background px-4 py-2 text-sm outline-none transition-colors focus:border-primary"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  Send
                </button>
              </div>
            </form>
          )}

          {status === 'partner_left' && (
            <div className="border-t p-4 text-center">
              <button
                onClick={findNewChat}
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Find New Chat
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
