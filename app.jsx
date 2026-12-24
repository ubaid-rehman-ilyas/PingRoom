import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  MessagesSquare,
  Users,
  Search,
  SquarePen,
  Sun,
  Moon,
  Smile,
  ImagePlus,
  Send,
  CheckCheck,
  Check,
  PanelRight,
  ArrowLeft,
  X,
  MessageCircle,
  ChevronDown,
  Camera,
  Palette,
  Mountain,
  UserRound,
  WifiOff,
} from "lucide-react";
const me = Number(sessionStorage.user || 0);
const socket = io({ auth: { uid: me }, autoConnect: false });
const time = (t) =>
  new Date(t).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
const date = (t) => new Date(t).toDateString();
function App() {
  const [rooms, setRooms] = state([]),
    [people, names] = state([]),
    [online, status] = state([]),
    [emoji, emojis] = state([]);
  const [id, select] = state(0),
    [query, search] = state(""),
    [tab, filter] = state("All"),
    [typed, typing] = state({});
  const [dark, theme] = state(localStorage.dark === "true"),
    [info, toggle] = state(innerWidth > 1150),
    [mobile, enter] = state(false);
  const [popup, pop] = state(""),
    [chosen, pick] = state([]),
    [title, label] = state(""),
    [draft, write] = state(""),
    [image, attach] = state(""),
    [zoom, enlarge] = state(""),
    [picker, react] = state(null);
  const [connected, connect] = state(false);
  const bottom = useRef(),
    upload = useRef(),
    timers = useRef({});
  const room = rooms.find((r) => r.id === id),
    messages = room?.messages || [];
  const action = (type, details = {}) =>
    socket.emit("action", { room: id, type, ...details });
  function open(n) {
    select(n);
    enter(true);
    pop("");
    react(null);
    write("");
    attach("");
    search("");
    filter("All");
    if (innerWidth <= 1150) toggle(false);
  }
  effect(() => {
    socket.on("init", (d) => {
      names(d.people);
      setRooms(d.rooms);
      emojis(d.reactions);
      select((old) => old || d.rooms[0]?.id || 0);
      connect(true);
    });
    socket.on("presence", status);
    socket.on("disconnect", () => {
      connect(false);
      status([]);
    });
    socket.on("room", (r) =>
      setRooms((old) => [r, ...old.filter((x) => x.id !== r.id)]),
    );
    socket.on("open", open);
    socket.on("typing", ({ room, uid }) => {
      if (uid === me) return;
      typing((t) => ({ ...t, [room]: uid }));
      clearTimeout(timers.current[room]);
      timers.current[room] = setTimeout(
        () => typing((t) => ({ ...t, [room]: null })),
        1500,
      );
    });
    socket.connect();
    window.onkeydown = (e) => {
      if (e.key === "Escape") {
        pop("");
        react(null);
        enlarge("");
        if (innerWidth <= 1150) toggle(false);
      }
    };
  }, []);
  effect(() => {
    bottom.current?.scrollIntoView();
    function seen() {
      if (id && !document.hidden && (innerWidth > 760 || mobile))
        action("read");
    }
    seen();
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [id, messages.length, mobile, connected]);
  if (!people.length)
    return <p style={{ padding: 40 }}>Connecting to PingRoom…</p>;
  const other = (r) => r.members.find((u) => u !== me);
  const name = (r) => r.title || people[other(r)];
  const avatar = (u, dot = false) => (
    <span className="avatar">
      <img src={"/" + u + ".jpg"} alt="" />
      {dot && online.includes(u) && <i />}
    </span>
  );
  function badge(r) {
    if (!r.title) return avatar(other(r), true);
    const Icon =
      r.id === 1
        ? Mountain
        : r.id === 3
          ? Palette
          : r.id === 6
            ? Camera
            : Users;
    return (
      <span className={"badge g" + r.id}>
        <Icon size={23} />
      </span>
    );
  }
  function button(t, icon, fn, cls = "") {
    return (
      <button
        type="button"
        className={"icon " + cls}
        title={t}
        aria-label={t}
        onClick={fn}
      >
        {icon}
      </button>
    );
  }
  const unread = (r) => r.messages.length - (r.seen[me] || 0);
  const list = rooms
    .filter(
      (r) =>
        name(r).toLowerCase().includes(query.toLowerCase()) &&
        (tab === "All" ||
          (tab === "Groups"
            ? r.title
            : tab === "Direct"
              ? !r.title
              : unread(r) > 0)),
    )
    .sort(
      (a, b) => (b.messages.at(-1)?.time || 0) - (a.messages.at(-1)?.time || 0),
    );
  function newChat() {
    pick([]);
    label("");
    pop("New conversation");
  }
  function send(e) {
    e.preventDefault();
    if (!connected || (!draft.trim() && !image)) return;
    action("send", { text: draft, image });
    write("");
    attach("");
    react(null);
  }
  function file(e) {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (
      f.size > 2000000 ||
      !["image/jpeg", "image/png", "image/webp"].includes(f.type)
    )
      return alert("Choose a PNG, JPEG or WebP under 2 MB.");
    const reader = new FileReader();
    reader.onload = () => attach(reader.result);
    reader.readAsDataURL(f);
  }
  const pickerRow = (n) =>
    picker === n && (
      <div className="emojis">
        {emoji.map((v) => (
          <button
            type="button"
            key={v}
            onClick={() => {
              if (n) action("react", { id: n, emoji: v });
              else write((d) => d + v);
              react(null);
            }}
          >
            {v}
          </button>
        ))}
      </div>
    );
  return (
    <div
      className={
        "layout " +
        (dark ? "dark " : "") +
        (mobile ? "mobile " : "") +
        (info ? "info" : "")
      }
    >
      <aside>
        <div className="row brand">
          <span className="logo">
            <MessageCircle fill="white" stroke="white" size={24} />
            <b>•••</b>
          </span>
          PingRoom
          {button(
            dark ? "Light mode" : "Dark mode",
            dark ? <Sun /> : <Moon />,
            () => {
              localStorage.dark = !dark;
              theme(!dark);
            },
            "push",
          )}
        </div>
        <div className="row section">
          <h2>Messages</h2>
          {button("New conversation", <SquarePen />, newChat, "primary push")}
        </div>
        <label className="row search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search conversations"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="tabs">
          {["All", "Unread", "Groups", "Direct"].map((t) => (
            <button
              key={t}
              className={tab === t ? "active" : ""}
              onClick={() => filter(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="list">
          {list.map((r) => {
            const last = r.messages.at(-1);
            return (
              <button
                key={r.id}
                className={"chat row " + (id === r.id ? "current" : "")}
                onClick={() => open(r.id)}
              >
                {badge(r)}
                <span className="wide">
                  <span className="row">
                    <strong>{name(r)}</strong>
                    <small className="push">
                      {last &&
                        (date(last.time) === date(Date.now())
                          ? time(last.time)
                          : new Date(last.time).toLocaleDateString())}
                    </small>
                  </span>
                  <span className="row preview">
                    <span>
                      {typed[r.id] != null
                        ? "typing…"
                        : last
                          ? (last.uid === me
                              ? "You: "
                              : r.title
                                ? people[last.uid].split(" ")[0] + ": "
                                : "") + (last.text || "Photo")
                          : "Start chatting"}
                    </span>
                    {unread(r) > 0 && <b className="push">{unread(r)}</b>}
                  </span>
                </span>
              </button>
            );
          })}
          {!list.length && <p className="muted">No conversations here.</p>}
        </div>
        <button
          className="row profile"
          onClick={() => pop("Switch profile")}
        >
          {avatar(me, true)}
          <span>
            <strong>{people[me]}</strong>
            <small>{connected ? "Switch profile" : "Reconnecting…"}</small>
          </span>
          <ChevronDown className="push" />
        </button>
      </aside>
      {room ? (
        <main>
          <header className="row">
            {button("Back", <ArrowLeft />, () => enter(false), "back")}
            {badge(room)}
            <div className="wide">
              <strong>{name(room)}</strong>
              <small>
                {!connected
                  ? "Reconnecting…"
                  : room.title
                    ? room.members.length +
                      " members · " +
                      room.members.filter((u) => online.includes(u)).length +
                      " online"
                    : online.includes(other(room))
                      ? "Online"
                      : "Offline"}
              </small>
            </div>
            {button(
              "Conversation details",
              <PanelRight />,
              () => toggle(!info),
              info ? "active" : "",
            )}
          </header>
          <div
            className="history"
            key={id}
            onClick={(e) => {
              if (!e.target.closest("button")) react(null);
            }}
          >
            {messages.map((m, i) => {
              const mine = m.uid === me,
                seen = room.members.some(
                  (u) => u !== me && room.seen[u] >= m.id,
                );
              return (
                <React.Fragment key={m.id}>
                  {(!i || date(messages[i - 1].time) !== date(m.time)) && (
                    <div className="day">
                      {date(m.time) === date(Date.now())
                        ? "Today"
                        : date(m.time)}
                    </div>
                  )}
                  <div className={"message " + (mine ? "mine" : "")}>
                    {!mine && avatar(m.uid)}
                    <div className="content">
                      <div className="meta">
                        {!mine && <b>{people[m.uid]}</b>} {time(m.time)}{" "}
                        {mine &&
                          (seen ? (
                            <CheckCheck size={16} />
                          ) : (
                            <Check size={15} />
                          ))}
                      </div>
                      <div className="bubble">
                        {m.img && (
                          <button
                            className="photo"
                            onClick={() => enlarge(m.img)}
                          >
                            <img src={m.img} alt="Shared photo" />
                          </button>
                        )}
                        {m.text}
                      </div>
                      <div className="rx">
                        {[...new Set(Object.values(m.rx))].map((v) => (
                          <button
                            className={m.rx[me] === v ? "active" : ""}
                            key={v}
                            onClick={() =>
                              action("react", { id: m.id, emoji: v })
                            }
                          >
                            {v}{" "}
                            {Object.values(m.rx).filter((x) => x === v).length}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="reaction">
                      {button("React", <Smile size={17} />, () =>
                        react(picker === m.id ? null : m.id),
                      )}
                      {pickerRow(m.id)}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
            {!messages.length && (
              <p className="muted">Say hello to {name(room)}!</p>
            )}
            <div ref={bottom} />
          </div>
          <div className="compose">
            {typed[id] != null && <small>{people[typed[id]]} is typing…</small>}
            {image && (
              <div className="row">
                <img height="60" src={image} />
                {button("Remove image", <X />, () => attach(""))}
              </div>
            )}
            <form className="row" onSubmit={send}>
              <input
                hidden
                type="file"
                accept="image/png,image/jpeg,image/webp"
                ref={upload}
                onChange={file}
              />
              {button("Attach photo", <ImagePlus />, () =>
                upload.current.click(),
              )}
              <input
                placeholder="Write a message…"
                maxLength={2000}
                value={draft}
                onChange={(e) => {
                  write(e.target.value);
                  action("typing");
                }}
              />
              {button("Emoji", <Smile />, () => react(picker === 0 ? null : 0))}
              {pickerRow(0)}
              <button
                className="icon primary"
                disabled={!connected}
                aria-label="Send"
              >
                {connected ? <Send /> : <WifiOff />}
              </button>
            </form>
          </div>
        </main>
      ) : (
        <main>
          <button onClick={newChat}>Start a conversation</button>
        </main>
      )}
      {room && info && (
        <section>
          <header className="row">
            <strong>{room.title ? "Group" : "Chat"} details</strong>
            {button("Close details", <X />, () => toggle(false), "push")}
          </header>
          <div className="identity">
            {badge(room)}
            <h3>{name(room)}</h3>
            <small>
              {room.title
                ? room.members.length + " members"
                : "Direct conversation"}
            </small>
          </div>
          <h4>Members</h4>
          {room.members.map((u) => (
            <button
              className="member row"
              key={u}
              onClick={() =>
                u !== me && socket.emit("create", { title: "", members: [u] })
              }
            >
              {avatar(u, true)}
              {people[u]} {u === me ? "(you)" : ""}
              {u !== me && <MessageCircle className="push" size={16} />}
            </button>
          ))}
          <h4>Shared photos</h4>
          <div className="gallery">
            {messages
              .filter((m) => m.img)
              .reverse()
              .map((m) => (
                <button key={m.id} onClick={() => enlarge(m.img)}>
                  <img src={m.img} />
                </button>
              ))}
            {!messages.some((m) => m.img) && <small>No photos yet</small>}
          </div>
        </section>
      )}
      {(popup || zoom) && (
        <div
          className="overlay"
          onClick={() => {
            pop("");
            enlarge("");
          }}
        >
          {zoom ? (
            <img className="zoom" src={zoom} />
          ) : (
            <article onClick={(e) => e.stopPropagation()}>
              <div className="row">
                <h3>{popup}</h3>
                {button("Close", <X />, () => pop(""), "push")}
              </div>
              {popup === "Switch profile" ? (
                <>
                  <p>
                    Open a second tab and choose another profile to chat
                    locally. Profiles are shared and have no passwords.
                  </p>
                  {people.map((n, u) => (
                    <button
                      key={u}
                      className="member row"
                      onClick={() => {
                        sessionStorage.user = u;
                        location.reload();
                      }}
                    >
                      {avatar(u, true)}
                      {n}
                      {u === me && <Check />}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <p>
                    Select one person for a direct chat or several for a group.
                  </p>
                  {people.map(
                    (n, u) =>
                      u !== me && (
                        <button
                          key={u}
                          className="member row"
                          onClick={() =>
                            pick(
                              chosen.includes(u)
                                ? chosen.filter((x) => x !== u)
                                : [...chosen, u],
                            )
                          }
                        >
                          {avatar(u, true)}
                          {n}
                          {chosen.includes(u) && <Check className="push" />}
                        </button>
                      ),
                  )}
                  {chosen.length > 1 && (
                    <input
                      className="search"
                      placeholder="Group name"
                      maxLength={40}
                      value={title}
                      onChange={(e) => label(e.target.value)}
                    />
                  )}
                  <button
                    className="start primary"
                    disabled={
                      !chosen.length ||
                      (chosen.length > 1 && !title.trim()) ||
                      !connected
                    }
                    onClick={() =>
                      socket.emit("create", { members: chosen, title })
                    }
                  >
                    Start chat
                  </button>
                </>
              )}
            </article>
          )}
        </div>
      )}
    </div>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
