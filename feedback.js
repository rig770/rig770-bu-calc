/* Rig 770 calculator feedback. Submissions go to a private ntfy topic, never email. */
(function () {
  var HOST = "https://ntfy.envs.net";
  var TOPIC = "rig770-fb-1bdad6c0261dff06";
  var QUEUE_KEY = "rig770-fb-queue";
  function store(k) { try { var v = localStorage.getItem(k); return v !== null ? v : sessionStorage.getItem(k); } catch (e) { return null; } }
  var ENDPOINT = HOST + "/" + TOPIC;

  function $(sel, root) { return (root || document).querySelector(sel); }

  function appVersion() {
    if (window.__BUILD__) return String(window.__BUILD__);
    return "";
  }

  function loadVersion() {
    if (window.__BUILD__) return Promise.resolve(String(window.__BUILD__));
    var bases = ["./version.json", "../version.json"];
    return bases.reduce(function (p, url) {
      return p.then(function (v) {
        if (v) return v;
        return fetch(url, { cache: "no-store" }).then(function (r) {
          return r.ok ? r.json() : null;
        }).then(function (j) { return j && j.v ? String(j.v) : ""; }).catch(function () { return ""; });
      });
    }, Promise.resolve(""));
  }

  function context() {
    if (typeof window.rig770FeedbackContext === "function") {
      try {
        var custom = window.rig770FeedbackContext() || {};
        return {
          page: custom.page || "",
          tab: custom.tab || "",
          section: custom.section || "",
          version: custom.version || appVersion()
        };
      } catch (e) { /* fall through */ }
    }
    var path = location.pathname || "";
    var onMud = /\/mud(?:\/index\.html)?\/?$/i.test(path);
    var page = onMud ? "Derek Hands" : "Bottoms Up";
    var tab = "";
    var section = "";
    var names = { surf: "Surface", int: "Intermediate", prod: "Production", c958: "Surface", c758: "Intermediate", c55: "Production", c5: "Production" };
    try {
      if (onMud) {
        tab = "Mud";
      } else {
        var mode = JSON.parse(store("rig770-mode") || "null");
        if (mode === "drill") {
          tab = "Drilling";
          section = names[JSON.parse(store("rig770-d-sec") || "null")] || "";
        } else {
          tab = "Running casing";
          section = names[JSON.parse(store("rig770-c-csg") || "null")] || "Intermediate";
        }
      }
    } catch (e) { /* ignore */ }
    return { page: page, tab: tab, section: section, version: appVersion() };
  }

  function localTime() {
    try {
      return new Date().toLocaleString("en-CA", { timeZone: "America/Regina", hour12: true }) + " America/Regina";
    } catch (e) {
      return new Date().toISOString();
    }
  }

  function buildBody(note, name, ctx, markedTest) {
    var lines = [];
    if (markedTest) lines.push("TEST", "");
    lines.push("What's wrong / suggestion:", (note || "").trim() || "(empty)", "");
    lines.push("Name: " + ((name || "").trim() || "—"));
    lines.push("Page: " + (ctx.page || "—"));
    lines.push("Tab: " + (ctx.tab || "—"));
    lines.push("Section: " + (ctx.section || "—"));
    lines.push("Version: " + (ctx.version || "—"));
    lines.push("URL: " + (location.href || ""));
    lines.push("Time: " + localTime());
    return lines.join("\n");
  }

  function readQueue() {
    try {
      var raw = localStorage.getItem(QUEUE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function writeQueue(list) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
  }

  function postOne(item) {
    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Title": item.title, "Content-Type": "text/plain; charset=utf-8" },
      body: item.body
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r;
    });
  }

  function flushQueue() {
    if (!navigator.onLine) return Promise.resolve();
    var q = readQueue();
    if (!q.length) return Promise.resolve();
    var next = function (i) {
      if (i >= q.length) { writeQueue([]); return Promise.resolve(); }
      return postOne(q[i]).then(function () { return next(i + 1); }).catch(function () {
        writeQueue(q.slice(i));
      });
    };
    return next(0);
  }

  function enqueue(item) {
    var q = readQueue();
    q.push(item);
    writeQueue(q);
  }

  function sendOrQueue(item) {
    if (!navigator.onLine) {
      enqueue(item);
      return Promise.resolve({ queued: true });
    }
    return postOne(item).then(function () { return { queued: false }; }).catch(function (err) {
      enqueue(item);
      throw err;
    });
  }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "style" && typeof attrs[k] === "object") Object.assign(n.style, attrs[k]);
      else if (k.slice(0, 2) === "on" && typeof attrs[k] === "function") n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      else if (k === "text") n.textContent = attrs[k];
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  var css = [
    "#rig770-fb-btn{display:block;margin:18px auto 8px;padding:6px 12px;background:transparent;border:0;border-radius:6px;color:inherit;opacity:.55;font:12px/1.3 system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;text-decoration:none}",
    "#rig770-fb-btn:hover,#rig770-fb-btn:focus{opacity:.95;text-decoration:underline;outline:none}",
    "#rig770-fb-wrap{position:relative;z-index:6;text-align:center;padding:0 12px 20px}",
    "#rig770-fb-ov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:12px;box-sizing:border-box}",
    "#rig770-fb-card{width:100%;max-width:360px;background:#14181c;color:#e8edf1;border:1px solid #2a333b;border-radius:12px;padding:14px 14px 16px;box-shadow:0 8px 28px rgba(0,0,0,.4);font:14px/1.4 system-ui,sans-serif;box-sizing:border-box;margin-bottom:8px}",
    "#rig770-fb-card h3{margin:0 0 8px;font-size:16px;letter-spacing:.04em;text-transform:uppercase}",
    "#rig770-fb-card p{margin:0 0 10px;font-size:12px;color:#9aa8b4}",
    "#rig770-fb-card label{display:block;font-size:11px;color:#9aa8b4;margin:8px 0 3px;text-transform:uppercase;letter-spacing:.06em}",
    "#rig770-fb-card textarea,#rig770-fb-card input{width:100%;box-sizing:border-box;background:#0a0e11;color:#fbbf24;border:2px solid #fbbf24;border-radius:8px;padding:8px;font:15px/1.35 system-ui,sans-serif}",
    "#rig770-fb-card textarea{min-height:110px;resize:vertical}",
    "#rig770-fb-meta{font-size:11px;color:#7b8a96;margin:8px 0 0}",
    "#rig770-fb-actions{display:flex;gap:8px;margin-top:12px;justify-content:flex-end}",
    "#rig770-fb-actions button{padding:8px 14px;border-radius:8px;border:1px solid #2a333b;background:#1c2329;color:#e8edf1;font:600 13px system-ui,sans-serif;cursor:pointer}",
    "#rig770-fb-send{background:#C2410C !important;border-color:#C2410C !important;color:#fff !important}",
    "#rig770-fb-status{min-height:18px;margin-top:8px;font-size:13px;font-weight:600}",
    "#rig770-fb-status.ok{color:#4ade80}",
    "#rig770-fb-status.err{color:#F97316}",
    "#rig770-fb-status.queued{color:#fbbf24}"
  ].join("");

  function closeForm() {
    var ov = $("#rig770-fb-ov");
    if (ov) ov.remove();
  }

  function openForm() {
    closeForm();
    var ctx = context();
    loadVersion().then(function (v) { if (v) ctx.version = v; paintMeta(); });
    var note = el("textarea", { id: "rig770-fb-note", maxlength: "4000", "aria-label": "What's wrong or your suggestion", placeholder: "What's wrong, or a suggestion…" });
    var name = el("input", { id: "rig770-fb-name", type: "text", maxlength: "80", autocomplete: "off", "aria-label": "Name (optional)", placeholder: "Optional" });
    var meta = el("p", { id: "rig770-fb-meta" });
    function paintMeta() {
      var bits = [ctx.page, ctx.tab, ctx.section, ctx.version ? "v " + ctx.version : ""].filter(Boolean);
      meta.textContent = "Sent with: " + bits.join(" · ");
    }
    paintMeta();
    var status = el("div", { id: "rig770-fb-status", role: "status" });
    var sending = false;
    var card = el("div", { id: "rig770-fb-card", role: "dialog", "aria-label": "Send feedback" }, [
      el("h3", { text: "Feedback" }),
      el("p", { text: "Tell us what's wrong or what would help. Your name is optional. This does not send email." }),
      el("label", { text: "What's wrong / suggestions", "for": "rig770-fb-note" }),
      note,
      el("label", { text: "Name (optional)", "for": "rig770-fb-name" }),
      name,
      meta,
      status,
      el("div", { id: "rig770-fb-actions" }, [
        el("button", { type: "button", text: "Cancel", onClick: closeForm }),
        el("button", { type: "button", id: "rig770-fb-send", text: "Send", onClick: function () {
          if (sending) return;
          var text = (note.value || "").trim();
          if (!text) {
            status.className = "err";
            status.textContent = "Please write a note first.";
            note.focus();
            return;
          }
          sending = true;
          status.className = "";
          status.textContent = "Sending…";
          var title = "Rig770 feedback: " + (ctx.page || "app");
          var item = { title: title, body: buildBody(text, name.value, ctx, /^\s*TEST\b/i.test(text)) };
          sendOrQueue(item).then(function (res) {
            sending = false;
            if (res.queued) {
              status.className = "queued";
              status.textContent = "Saved on this phone — will send when you're back online.";
            } else {
              status.className = "ok";
              status.textContent = "Thanks, sent.";
              note.value = "";
              name.value = "";
              setTimeout(closeForm, 1400);
            }
          }).catch(function () {
            sending = false;
            status.className = "err";
            status.textContent = "Couldn't send. Saved on this phone and will retry next time.";
          });
        } })
      ])
    ]);
    var ov = el("div", { id: "rig770-fb-ov", onClick: function (e) { if (e.target === ov) closeForm(); } }, [card]);
    document.body.appendChild(ov);
    setTimeout(function () { note.focus(); }, 30);
  }

  function mount() {
    if ($("#rig770-fb-wrap")) return;
    var style = el("style", { text: css });
    document.head.appendChild(style);
    var btn = el("button", { id: "rig770-fb-btn", type: "button", text: "Feedback", onClick: openForm });
    btn.setAttribute("aria-label", "Send feedback");
    var wrap = el("div", { id: "rig770-fb-wrap" }, [btn]);
    document.body.appendChild(wrap);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
  flushQueue();
  window.addEventListener("online", flushQueue);
})();
