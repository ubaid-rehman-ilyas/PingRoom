const express = require("express");
const app = express(),
  http = require("node:http").createServer(app);
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync("pingroom.sqlite");
const io = new (require("socket.io").Server)(http, {
  maxHttpBufferSize: 3e6,
  allowRequest: (req, cb) =>
    cb(
      null,
      !req.headers.origin ||
        ["http://127.0.0.1:4317", "http://localhost:4317"].includes(
          req.headers.origin,
        ),
    ),
});
app.use(express.static("public"));
const people = [
  "Ubaid",
  "Maya Chen",
  "Omar Khan",
  "Sofia Lee",
  "Ethan Cole",
  "Ava Wilson",
  "Leo Perez",
];
const reactions = ["❤️", "😂", "👍", "🔥", "👏", "🎉"];
db.exec(
  "CREATE TABLE IF NOT EXISTS rooms (id INTEGER PRIMARY KEY, data TEXT); CREATE TABLE IF NOT EXISTS images(id TEXT PRIMARY KEY, data TEXT)",
);
app.get("/image/:id", (req, res) => {
  const row = db
    .prepare("SELECT data FROM images WHERE id=?")
    .get(req.params.id);
  if (!row) return res.sendStatus(404);
  res
    .type(row.data.split(";")[0].slice(5))
    .send(Buffer.from(row.data.split(",")[1], "base64"));
});
const rooms = db
  .prepare("SELECT data FROM rooms")
  .all()
  .map((r) => JSON.parse(r.data));
function save(r) {
  db.prepare("INSERT OR REPLACE INTO rooms VALUES (?,?)").run(
    r.id,
    JSON.stringify(r),
  );
}
function create(title, members, seed = []) {
  const r = {
    id: rooms.length + 1,
    title,
    members,
    seen: {},
    messages: seed.map(([uid, text, minutes, img], i) => ({
      uid,
      text,
      img,
      time: Date.now() - minutes * 60000,
      rx: {},
      id: i + 1,
    })),
  };
  rooms.push(r);
  save(r);
  return r;
}
if (!rooms.length) {
  const trip = create(
    "Weekend Escape",
    [0, 1, 2, 3, 4],
    [
      [1, "Are we still on for the mountains this weekend? 🏔️", 25],
      [0, "Definitely! I found a cabin right by the lake.", 21],
      [2, "This is the view from the trail 😍", 15, "/m0.jpg"],
      [3, "Okay, I’m sold. What time do we leave?", 10],
      [0, "Saturday at 7? I’ll bring coffee ☕", 6],
    ],
  );
  trip.messages[2].rx = { 0: "❤️", 1: "❤️", 3: "🔥" };
  save(trip);
  create("", [0, 1], [[1, "Just sent over the new mockups!", 12]]);
  create(
    "Design Studio",
    [0, 3, 5, 6],
    [[5, "New palette for the landing page", 38]],
  );
  create("", [0, 2], [[2, "See you on Saturday 🙌", 72]]);
  create("", [0, 3], [[0, "Sounds good to me!", 93]]);
  create(
    "Photography Club",
    [0, 2, 5, 6],
    [[6, "Golden hour in the hills", 165, "/m2.jpg"]],
  );
  create("", [0, 4], [[4, "Thanks for the help!", 236]]);
  create("", [0, 5], [[5, "How about tomorrow?", 330]]);
  for (const r of rooms) {
    for (const u of r.members)
      r.seen[u] = u === 0 && [2, 3].includes(r.id) ? 0 : r.messages.length;
    save(r);
  }
}
const sockets = () => [...io.sockets.sockets.values()];
function presence() {
  io.emit("presence", [...new Set(sockets().map((s) => s.uid))]);
}
function deliver(r, event, payload) {
  for (const s of sockets())
    if (r.members.includes(s.uid)) s.emit(event, payload);
}
function update(r) {
  save(r);
  deliver(r, "room", r);
}
io.on("connection", (s) => {
  const uid = s.handshake.auth.uid;
  if (!Number.isInteger(uid) || !people[uid]) return s.disconnect();
  s.uid = uid;
  s.emit("init", {
    people,
    rooms: rooms.filter((r) => r.members.includes(uid)),
    reactions,
  });
  presence();
  s.on("disconnect", presence);
  s.on("create", ({ title, members } = {}) => {
    if (!Array.isArray(members) || typeof title !== "string") return;
    members = [
      ...new Set([
        uid,
        ...members.filter((n) => Number.isInteger(n) && people[n]),
      ]),
    ];
    if (members.length < 2 || (members.length > 2 && !title.trim())) return;
    const existing =
      members.length === 2 &&
      rooms.find(
        (r) => !r.title && members.every((n) => r.members.includes(n)),
      );
    const r =
      existing ||
      create(members.length === 2 ? "" : title.trim().slice(0, 40), members);
    update(r);
    s.emit("open", r.id);
  });
  s.on("action", (a) => {
    const r = rooms.find((r) => r.id === a?.room && r.members.includes(uid));
    if (!r) return;
    if (a.type === "typing") return deliver(r, "typing", { room: r.id, uid });
    if (a.type === "read") {
      if (r.seen[uid] === r.messages.length) return;
      r.seen[uid] = r.messages.length;
    } else if (a.type === "react") {
      const m = r.messages.find((m) => m.id === a.id);
      if (!m || !reactions.includes(a.emoji)) return;
      if (m.rx[uid] === a.emoji) delete m.rx[uid];
      else m.rx[uid] = a.emoji;
    } else if (a.type === "send") {
      const text =
        typeof a.text === "string" ? a.text.trim().slice(0, 2000) : "";
      let img;
      if (
        typeof a.image === "string" &&
        /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(a.image)
      ) {
        const id = crypto.randomUUID();
        db.prepare("INSERT INTO images VALUES (?,?)").run(id, a.image);
        img = "/image/" + id;
      }
      if (!text && !img) return;
      r.messages.push({
        id: r.messages.length + 1,
        uid,
        time: Date.now(),
        text,
        img,
        rx: {},
      });
      r.seen[uid] = r.messages.length;
    } else return;
    update(r);
  });
});
http.listen(4317, "127.0.0.1", () =>
  console.log("PingRoom http://127.0.0.1:4317"),
);
