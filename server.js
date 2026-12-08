// Stage 1: a real-time group chat, with no agent yet.
// Express serves the web page; Socket.IO carries the messages.
const path = require("path");
const http = require("http");
const crypto = require("crypto");
const express = require("express");
const { Server } = require("socket.io");
const { logEvent, file: logFile } = require("./logger");

const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.static(path.join(__dirname, "public")));
const server = http.createServer(app);
const io = new Server(server);

// Who is in which room: room name -> Map(socket.id -> participant data)
const rooms = new Map();

function participants(room) {
  return [...(rooms.get(room)?.values() ?? [])];
}

// Clean user input: force a string, trim it, cap its length.
function clean(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

io.on("connection", (socket) => {
  socket.on("join", (data) => {
    const name = clean(data?.name, 30);
    const room = clean(data?.room, 30) || "demo";
    if (!name) return;

    // Create the room’s participant map on its first join.
    if (!rooms.has(room)) rooms.set(room, new Map());
    const members = rooms.get(room);
    if ([...members.values()].some((participant) => participant.name === name)) {
      socket.emit("join-error", `The name "${name}" is already taken in this room.`);
      return;
    }

    members.set(socket.id, { name, messageCount: 0 });
    socket.data = { name, room };
    socket.join(room);

    socket.emit("joined", { name, room });
    io.to(room).emit("system", `${name} joined the discussion`);
    io.to(room).emit("participants", participants(room));
    logEvent({ type: "join", room, user: name });
  });

  socket.on("message", (value) => {
    const { name, room } = socket.data ?? {};
    if (!name) return; // ignore messages from someone who has not joined
    const text = clean(value, 1000);
    if (!text) return;

    const participant = rooms.get(room)?.get(socket.id);
    if (participant) participant.messageCount += 1;

    const msg = { id: crypto.randomUUID(), author: name, kind: "human", text, t: Date.now() };
    io.to(room).emit("message", msg);
    io.to(room).emit("participants", participants(room));
    logEvent({ type: "message", room, user: name, id: msg.id, chars: text.length, text });
  });

  socket.on("disconnect", () => {
    const { name, room } = socket.data ?? {};
    if (!name) return;
    const members = rooms.get(room);
    members.delete(socket.id);
    if (members.size === 0) rooms.delete(room);
    io.to(room).emit("system", `${name} left the discussion`);
    io.to(room).emit("participants", participants(room));
    logEvent({ type: "leave", room, user: name });
  });
});

server.listen(PORT, () => {
  console.log(`Chat running on http://localhost:${PORT}`);
  console.log(`Logging to ${logFile}`);
});
