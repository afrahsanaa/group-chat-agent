// Interaction log: one JSON object per line (JSONL), one file per server run.
// In HCI research the log IS the data: log from day one, analyse later.
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "logs");
fs.mkdirSync(dir, { recursive: true });

const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
const file = path.join(dir, `session-${stamp}.jsonl`);

// A write stream keeps events in the order they happened.
const stream = fs.createWriteStream(file, { flags: "a" });

function logEvent(event) {
  stream.write(JSON.stringify({ t: new Date().toISOString(), ...event }) + "\n");
}

module.exports = { logEvent, file };
