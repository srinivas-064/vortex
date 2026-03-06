const { Server } = require("socket.io");
const { verifyToken } = require("../utils/generateToken");
const { createOriginChecker } = require("../utils/originMatcher");

const RANDOM_PERSONAS = [
  {
    name: "Mint Panda",
    avatar: "https://api.dicebear.com/9.x/bottts/svg?seed=MintPanda",
  },
  {
    name: "Coral Fox",
    avatar: "https://api.dicebear.com/9.x/bottts/svg?seed=CoralFox",
  },
  {
    name: "Teal Otter",
    avatar: "https://api.dicebear.com/9.x/bottts/svg?seed=TealOtter",
  },
  {
    name: "Indigo Finch",
    avatar: "https://api.dicebear.com/9.x/bottts/svg?seed=IndigoFinch",
  },
];

const getCookie = (cookieHeader, name) => {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";").map((c) => c.trim());
  for (const part of parts) {
    if (part.startsWith(name + "=")) return part.slice(name.length + 1);
  }
  return null;
};

const createRoomId = () =>
  `random:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const initSocket = (server) => {
  const rawAllowedOrigins =
    process.env.FRONTEND_URLS ||
    process.env.FRONTEND_URL ||
    ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"];
  const isAllowedOrigin = createOriginChecker(rawAllowedOrigins);
  const io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) return callback(null, true);
        return callback(new Error("Not allowed by CORS"));
      },
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  const waitingQueue = [];
  const roomByUser = new Map();
  const socketByUser = new Map();
  const roomMeta = new Map();
  const disconnectTimers = new Map();

  const removeFromQueue = (userId) => {
    const idx = waitingQueue.indexOf(userId);
    if (idx !== -1) waitingQueue.splice(idx, 1);
  };

  const clearDisconnectTimer = (userId) => {
    const t = disconnectTimers.get(userId);
    if (t) clearTimeout(t);
    disconnectTimers.delete(userId);
  };

  const cleanupRoom = (roomId) => {
    const meta = roomMeta.get(roomId);
    if (!meta) return;

    meta.users.forEach((id) => {
      roomByUser.delete(id);
      const socketId = socketByUser.get(id);
      const s = socketId ? io.sockets.sockets.get(socketId) : null;
      if (s) s.leave(roomId);
    });

    roomMeta.delete(roomId);
  };

  io.use((socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      const token = getCookie(cookieHeader, "token");
      if (!token) return next(new Error("Authentication required"));

      const payload = verifyToken(token);
      if (!payload) return next(new Error("Invalid or expired token"));

      socket.user = payload;
      next();
    } catch (err) {
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user?.id?.toString();
    if (!userId) {
      socket.disconnect(true);
      return;
    }

    socketByUser.set(userId, socket.id);
    clearDisconnectTimer(userId);

    const existingRoomId = roomByUser.get(userId);
    if (existingRoomId) {
      socket.join(existingRoomId);
      const meta = roomMeta.get(existingRoomId);
      if (meta) {
        socket.emit("resumed", {
          roomId: existingRoomId,
          persona: meta.persona,
          avatar: meta.avatar,
          messages: meta.messages || [],
        });
      }
    }

    // Join a specific regular chat room
    socket.on("joinChat", (payload) => {
      const chatId = payload?.chatId;
      if (chatId) {
        // Users can join multiple regular chats
        socket.join(chatId);
      }
    });

    socket.on("leaveChat", (payload) => {
      const chatId = payload?.chatId;
      if (chatId) {
        socket.leave(chatId);
      }
    });

    socket.on("randomChat", () => {
      if (roomByUser.has(userId) || waitingQueue.includes(userId)) return;

      waitingQueue.push(userId);

      if (waitingQueue.length < 2) return;

      const user1 = waitingQueue.shift();
      const user2 = waitingQueue.shift();
      if (!user1 || !user2) return;

      const persona =
        RANDOM_PERSONAS[Math.floor(Math.random() * RANDOM_PERSONAS.length)];
      const roomId = createRoomId();

      roomByUser.set(user1, roomId);
      roomByUser.set(user2, roomId);
      roomMeta.set(roomId, {
        users: [user1, user2],
        persona: persona.name,
        avatar: persona.avatar,
        messages: [],
      });

      const socket1 = socketByUser.get(user1);
      const socket2 = socketByUser.get(user2);
      if (socket1) io.sockets.sockets.get(socket1)?.join(roomId);
      if (socket2) io.sockets.sockets.get(socket2)?.join(roomId);

      io.to(roomId).emit("matched", {
        roomId,
        persona: persona.name,
        avatar: persona.avatar,
      });
    });

    socket.on("resumeRandomChat", (payload) => {
      const roomId = payload?.roomId;
      if (!roomId) return;
      const meta = roomMeta.get(roomId);
      if (!meta || !meta.users.includes(userId)) return;

      roomByUser.set(userId, roomId);
      socket.join(roomId);
      socket.emit("resumed", {
        roomId,
        persona: meta.persona,
        avatar: meta.avatar,
        messages: meta.messages || [],
      });
    });

    socket.on("cancelRandomChat", () => {
      removeFromQueue(userId);
    });

    socket.on("sendMessage", (payload) => {
      const roomId = roomByUser.get(userId);
      if (!roomId) return;

      const text = (payload?.text || "").toString().trim();
      const incomingAttachment = payload?.attachment;
      const hasAttachment =
        incomingAttachment &&
        typeof incomingAttachment.url === "string" &&
        /^https?:\/\//i.test(incomingAttachment.url);
      if (!text && !hasAttachment) return;

      const attachment = hasAttachment
        ? {
            url: incomingAttachment.url,
            name:
              typeof incomingAttachment.name === "string" &&
              incomingAttachment.name.trim()
                ? incomingAttachment.name.trim()
                : "attachment",
            mimeType:
              typeof incomingAttachment.mimeType === "string"
                ? incomingAttachment.mimeType
                : "",
            kind:
              incomingAttachment.kind === "image" ? "image" : "file",
            bytes:
              typeof incomingAttachment.bytes === "number"
                ? incomingAttachment.bytes
                : null,
          }
        : null;

      const msg = {
        text,
        senderId: userId,
        clientId: payload?.clientId,
        attachment,
        createdAt: Date.now(),
      };

      const meta = roomMeta.get(roomId);
      if (meta) meta.messages.push(msg);

      socket.to(roomId).emit("receiveMessage", msg);
    });

    socket.on("sendRegularMessage", (payload) => {
      const chatId = payload?.chatId;
      const message = payload?.message;
      if (chatId && message) {
        socket.to(chatId).emit("receiveRegularMessage", {
          chatId,
          message,
        });
      }
    });

    socket.on("endChat", () => {
      const roomId = roomByUser.get(userId);
      if (!roomId) return;

      socket.to(roomId).emit("partnerLeft", { reason: "ended" });
      cleanupRoom(roomId);
    });

    socket.on("disconnect", () => {
      removeFromQueue(userId);
      socketByUser.delete(userId);

      const roomId = roomByUser.get(userId);
      if (!roomId) return;

      clearDisconnectTimer(userId);
      const timer = setTimeout(() => {
        if (socketByUser.get(userId)) return;
        io.to(roomId).emit("partnerLeft", { reason: "disconnect" });
        cleanupRoom(roomId);
      }, 15000);

      disconnectTimers.set(userId, timer);
    });
  });
};

module.exports = initSocket;
