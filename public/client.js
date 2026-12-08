// Browser side: send what the user types, display what the server broadcasts.
const socket = io();
const $ = (selector) => document.querySelector(selector);

const joinForm = $("#join");
const chat = $("#chat");
const messages = $("#messages");
const composer = $("#composer");
const input = $("#text");

let session = null; // { name, room } once joined

joinForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("#name").value.trim();
  const room = $("#room").value.trim() || "demo";
  if (name) socket.emit("join", { name, room });
});

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  socket.emit("message", text);
  input.value = "";
});

socket.on("joined", (data) => {
  session = data;
  joinForm.hidden = true;
  chat.hidden = false;
  $("#room-title").textContent = data.room;
  input.focus();
});

socket.on("join-error", (text) => {
  $("#join-error").textContent = text;
});

// If the connection drops and comes back, join the same room again.
socket.on("connect", () => {
  if (session) socket.emit("join", session);
});

socket.on("message", (msg) => {
  const item = document.createElement("li");
  item.className = "msg" + (msg.author === session?.name ? " mine" : "");
  const author = document.createElement("span");
  author.className = "author";
  author.textContent = msg.author;
  const body = document.createElement("p");
  body.textContent = msg.text; // textContent, never innerHTML: a message cannot inject HTML
  item.append(author, body);
  addToList(item);
});

socket.on("system", (text) => {
  const item = document.createElement("li");
  item.className = "system";
  item.textContent = text;
  addToList(item);
});

socket.on("participants", (participants) => {
  $("#people").replaceChildren(...participants.map((participant) => {
    const li = document.createElement("li");
    const label = participant.name === session?.name ? `${participant.name} (you)` : participant.name;
    li.textContent = `${label} - ${participant.messageCount} message${participant.messageCount === 1 ? "" : "s"}`;
    return li;
  }));
});

function addToList(item) {
  messages.append(item);
  item.scrollIntoView({ block: "end" });
}
