import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getChat, sendMessage } from "../api/chat.api";
import { uploadFile } from "../api/upload.api";
import { MessageBubble } from "../components/chat/MessageBubble";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Loader2, Plus, ShieldX, Sparkles, X } from "lucide-react";
import { socket } from "../lib/socket";
import { useAuth } from "../context/AuthContext";
import { nanoid } from "../utils/id";

const storageKey = (id) => `randomChat:${id}`;
const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024;

const loadStoredChat = (id) => {
  try {
    const raw = sessionStorage.getItem(storageKey(id));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveStoredChat = (id, data) => {
  try {
    sessionStorage.setItem(storageKey(id), JSON.stringify(data));
  } catch {
    return;
  }
};

const clearStoredChat = (id) => {
  try {
    sessionStorage.removeItem(storageKey(id));
  } catch {
    return;
  }
};

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

const normalizeAttachment = (attachment) => {
  if (!attachment || typeof attachment.url !== "string") return null;
  return {
    url: attachment.url,
    name:
      typeof attachment.name === "string" && attachment.name.trim()
        ? attachment.name.trim()
        : "attachment",
    mimeType:
      typeof attachment.mimeType === "string" ? attachment.mimeType : "",
    kind: attachment.kind === "image" ? "image" : "file",
    bytes: typeof attachment.bytes === "number" ? attachment.bytes : null,
  };
};

const formatBytes = (bytes) => {
  if (typeof bytes !== "number" || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function ChatPage() {
  const { chatId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isRandom = location.state?.isRandom || chatId?.startsWith("random:");
  const randomPersona = location.state?.persona || "Anonymous";
  const randomAvatar =
    location.state?.avatar ||
    `https://api.dicebear.com/9.x/bottts/svg?seed=${encodeURIComponent(randomPersona)}`;

  const [chat, setChat] = useState(null);
  const [text, setText] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [ended, setEnded] = useState(false);
  const [endedMessage, setEndedMessage] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [composeError, setComposeError] = useState("");
  const messagesRef = useRef(null);
  const fileInputRef = useRef(null);
  const pendingIdsRef = useRef(new Set());
  const endedRef = useRef(false);
  const isUnloadingRef = useRef(false);
  const cleanupCountRef = useRef(0);

  const markEnded = (message) => {
    endedRef.current = true;
    setEnded(true);
    setEndedMessage(message);
  };

  useEffect(() => {
    const handleBeforeUnload = () => {
      isUnloadingRef.current = true;
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  useEffect(() => {
    if (isRandom) {
      const stored = loadStoredChat(chatId);
      const persona = stored?.persona || randomPersona;
      const avatar = stored?.avatar || randomAvatar;
      const messages = stored?.messages || [];

      setChat({
        id: chatId,
        persona,
        avatar,
        messages,
      });
      if (!socket.connected) socket.connect();
      socket.emit("resumeRandomChat", { roomId: chatId });
      return;
    }

    getChat(chatId).then((c) => {
      setChat(c);
      if (!isRandom && c) {
        if (!socket.connected) socket.connect();
        socket.emit("joinChat", { chatId });
      }
    });
  }, [chatId, isRandom, randomAvatar, randomPersona]);

  useEffect(() => {
    if (!isRandom || !chat) return;
    saveStoredChat(chatId, {
      persona: chat.persona,
      avatar: chat.avatar,
      messages: chat.messages || [],
    });
  }, [isRandom, chatId, chat]);

  useEffect(() => {
    if (!isRandom) return;

    const handleResumed = (payload) => {
      if (!payload?.roomId || payload.roomId !== chatId) return;
      const normalizedMessages = (payload.messages || []).map((m) => ({
        id: m?.id || nanoid(),
        from: m?.senderId && user?.id && m.senderId === user.id ? "me" : "them",
        text: m?.text || "",
        attachment: normalizeAttachment(m?.attachment),
        createdAt: m?.createdAt || Date.now(),
      }));
      setChat((c) => {
        const messages = normalizedMessages.length ? normalizedMessages : c?.messages || [];
        return {
          id: chatId,
          persona: payload.persona || c?.persona || randomPersona,
          avatar: payload.avatar || c?.avatar || randomAvatar,
          messages,
        };
      });
    };

    const handleReceive = (msg) => {
      if (msg?.clientId && pendingIdsRef.current.has(msg.clientId)) {
        pendingIdsRef.current.delete(msg.clientId);
        return;
      }

      const from = msg?.senderId && user?.id && msg.senderId === user.id ? "me" : "them";
      const normalized = {
        id: msg?.id || nanoid(),
        from,
        text: msg?.text || "",
        attachment: normalizeAttachment(msg?.attachment),
        createdAt: msg?.createdAt || Date.now(),
      };

      setChat((c) => {
        const base = c || {
          id: chatId,
          persona: randomPersona,
          avatar: randomAvatar,
          messages: [],
        };
        return { ...base, messages: [...(base.messages || []), normalized] };
      });
    };

    const handlePartnerLeft = (payload) => {
      const reason = payload?.reason;
      if (reason === "ended") {
        markEnded("Your partner ended the chat.");
      } else {
        markEnded("Your partner left the chat.");
      }
    };

    socket.off("resumed", handleResumed);
    socket.off("receiveMessage", handleReceive);
    socket.off("partnerLeft", handlePartnerLeft);
    socket.on("resumed", handleResumed);
    socket.on("receiveMessage", handleReceive);
    socket.on("partnerLeft", handlePartnerLeft);

    return () => {
      socket.off("resumed", handleResumed);
      socket.off("receiveMessage", handleReceive);
      socket.off("partnerLeft", handlePartnerLeft);
    };
  }, [chatId, isRandom, randomAvatar, randomPersona, user?.id]);

  useEffect(() => {
    if (isRandom) return;

    const handleReceiveRegular = (payload) => {
      if (!payload || payload.chatId !== chatId) return;

      setChat((c) => {
        if (!c) return c;
        const exists = c.messages?.some((m) => m.id === payload.message.id);
        if (exists) return c;

        return {
          ...c,
          messages: [...(c.messages || []), payload.message],
        };
      });
    };

    socket.off("receiveRegularMessage", handleReceiveRegular);
    socket.on("receiveRegularMessage", handleReceiveRegular);

    return () => {
      socket.off("receiveRegularMessage", handleReceiveRegular);
      socket.emit("leaveChat", { chatId });
    };
  }, [chatId, isRandom]);

  useEffect(() => {
    if (!isRandom) return;

    return () => {
      if (import.meta.env.DEV && cleanupCountRef.current === 0) {
        cleanupCountRef.current += 1;
        return;
      }
      cleanupCountRef.current += 1;
      if (!isUnloadingRef.current && !endedRef.current) {
        socket.emit("endChat");
        clearStoredChat(chatId);
      }
    };
  }, [isRandom, chatId]);

  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [chat?.messages]);

  const handleEndChat = () => {
    if (!isRandom || ended) return;
    markEnded("You ended the chat.");
    clearStoredChat(chatId);
    socket.emit("endChat");
    navigate("/");
  };

  const handleAttachmentPick = () => {
    if (!isRandom || blocked || ended || uploadingAttachment) return;
    fileInputRef.current?.click();
  };

  const handleAttachmentChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setComposeError("File too large. Max size is 8 MB.");
      return;
    }

    setComposeError("");
    setUploadingAttachment(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const uploaded = await uploadFile({
        data: dataUrl,
        filename: file.name,
        folder: "chat-web/random-chat",
      });
      setAttachment(
        normalizeAttachment({
          ...uploaded,
          name: uploaded?.name || file.name,
          mimeType: uploaded?.mimeType || file.type || "",
          kind: uploaded?.kind || (/^image\//i.test(file.type) ? "image" : "file"),
          bytes:
            typeof uploaded?.bytes === "number" ? uploaded.bytes : file.size,
        })
      );
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || "Upload failed";
      setComposeError(message);
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (blocked || ended || uploadingAttachment) return;

    const trimmed = text.trim();
    setComposeError("");

    if (isRandom) {
      if (!trimmed && !attachment) return;
      const clientId = nanoid();
      const newMsg = {
        id: clientId,
        from: "me",
        text: trimmed,
        attachment,
        createdAt: Date.now(),
      };

      pendingIdsRef.current.add(clientId);
      setChat((c) => ({
        ...c,
        messages: [...(c?.messages || []), newMsg],
      }));
      socket.emit("sendMessage", {
        text: trimmed,
        clientId,
        attachment,
      });
      setText("");
      setAttachment(null);
      return;
    }

    if (!trimmed) return;
    const msg = await sendMessage(chatId, trimmed);
    setChat((c) => ({ ...c, messages: [...(c?.messages || []), msg] }));
    socket.emit("sendRegularMessage", { chatId, message: msg });
    setText("");
  };

  if (!chat) return <div className="text-gray-600">Loading chat...</div>;

  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="glass-panel rounded-2xl p-4 flex items-center gap-3">
        <img src={chat.avatar} alt={chat.persona} className="w-12 h-12 rounded-full" />
        <div className="flex-1">
          <div className="font-bold text-gray-100">{chat.persona}</div>
          <p className="text-sm text-indigo-300">Stay respectful. Anonymous personas only.</p>
        </div>
        <div className="flex items-center gap-2">
          {isRandom ? (
            ended ? (
              <Button variant="soft" onClick={() => navigate("/")}>
                Home
              </Button>
            ) : (
              <Button variant="danger" onClick={handleEndChat}>
                End Chat
              </Button>
            )
          ) : null}
          <Button variant={blocked ? "danger" : "ghost"} onClick={() => setBlocked((v) => !v)}>
            <ShieldX size={16} /> {blocked ? "Blocked" : "Block"}
          </Button>
        </div>
      </div>

      <div
        ref={messagesRef}
        className="glass rounded-2xl p-4 h-[420px] overflow-y-auto flex flex-col gap-3 custom-scrollbar"
      >
        {(chat.messages || []).map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
      </div>

      <div className="glass-panel rounded-2xl p-4 space-y-3">
        {endedMessage ? (
          <div className="text-sm text-red-600">{endedMessage}</div>
        ) : null}
        {composeError ? (
          <div className="text-sm text-orange-300">{composeError}</div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {["What course are you from?", "Favorite food spot?", "Weekend plan?", "Got a playlist?"].map((ice) => (
            <button
              key={ice}
              onClick={() => setText(ice)}
              className="px-3 py-2 rounded-full glass text-sm text-indigo-200 hover:text-white transition-colors"
              disabled={blocked || ended || uploadingAttachment}
            >
              <Sparkles size={14} /> {ice}
            </button>
          ))}
        </div>

        {isRandom ? (
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleAttachmentChange}
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar,.7z,.csv"
            />
            {attachment ? (
              <div className="flex items-center justify-between rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-indigo-200">
                <span className="truncate">
                  {attachment.name}
                  {attachment.bytes ? ` (${formatBytes(attachment.bytes)})` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="ml-3 rounded-full p-1 hover:bg-white/10"
                  disabled={blocked || ended || uploadingAttachment}
                >
                  <X size={14} />
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        <form className="flex gap-3" onSubmit={handleSend}>
          {isRandom ? (
            <Button
              type="button"
              variant="ghost"
              onClick={handleAttachmentPick}
              disabled={blocked || ended || uploadingAttachment}
              className="px-3"
            >
              {uploadingAttachment ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Plus size={18} />
              )}
            </Button>
          ) : null}
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={isRandom ? "Type a message (or send an attachment)" : "Type a message"}
            className="flex-1"
            disabled={blocked || ended || uploadingAttachment}
          />
          <Button
            type="submit"
            disabled={
              blocked ||
              ended ||
              uploadingAttachment ||
              (isRandom ? !text.trim() && !attachment : !text.trim())
            }
          >
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
