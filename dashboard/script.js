function displayImage(src) {
  return typeof src === "string" && src.startsWith("assets/") ? "../" + src : src;
}


const defaults = {
  name: "Example Café",
  headline: "Good coffee.\nSlow mornings.\nStay awhile.",
  tagline: "Welcome to Example Café, a neighbourhood coffee shop and bakery. This is example text about freshly brewed coffee, warm pastries and the slower side of lakeside life.",
  about: "Example Café started with a simple idea: make a welcoming place where neighbours and visitors can pause for a good cup of coffee. This paragraph is a placeholder for the business owner's story.",
  hours: "Monday–Friday, 7 am–4 pm",
  images: {
    hero: "assets/hero-lake.svg",
    first: "assets/coffee.svg",
    second: "assets/croissant.svg",
    third: "assets/bread.svg"
  }
};
const clone = value => JSON.parse(JSON.stringify(value));
function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (_) { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (_) { toast("Could not save in this browser. Try a smaller image."); return false; }
}
let toastTimer;
function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
}
function merge(saved) {
  return saved ? {...clone(defaults), ...saved, images: {...defaults.images, ...(saved.images || {})}} : clone(defaults);
}

const toggle = document.querySelector(".mobile-toggle");
if (toggle) {
  const nav = document.getElementById("main-nav");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  }));
}

const inquiry = document.getElementById("inquiry-form");
if (inquiry) inquiry.addEventListener("submit", e => {
  e.preventDefault();
  inquiry.querySelector(".form-note").textContent = "Demo request received. Nothing was sent.";
  inquiry.reset();
});

const signin = document.getElementById("signin-form");
if (signin) {
  signin.addEventListener("submit", e => {
    e.preventDefault();
    try { sessionStorage.setItem("blank-demo-tour-pending", "1"); } catch (_) {}
    location.href = "dashboard.html";
  });
  document.getElementById("forgot").addEventListener("click", () => {
    document.getElementById("auth-status").textContent = "Password recovery is not active in this demo. Select Sign in to continue.";
  });
}

let activePreviewEdit = null;
function renderPreview(data) {
  document.querySelectorAll("[data-preview]").forEach(el => {
    if (el === activePreviewEdit) return;
    const key = el.dataset.preview;
    const value = data[key] || "";
    if (key === "headline") {
      el.replaceChildren();
      const lines = value.split("\n");
      lines.forEach((line, i) => {
        if (i) el.appendChild(document.createElement("br"));
        if (i === lines.length - 1) {
          const em = document.createElement("em");
          em.textContent = line;
          el.appendChild(em);
        } else el.appendChild(document.createTextNode(line));
      });
    } else el.textContent = value;
  });
  document.querySelectorAll("[data-preview-img]").forEach(img => {
    img.src = displayImage(data.images[img.dataset.previewImg] || defaults.images[img.dataset.previewImg]);
  });
}

const activity = document.getElementById("activity");
if (activity) {
  const published = read("blank-demo-published", null);
  const draft = read("blank-demo-draft", null);
  renderPreview(merge(published));
  const events = read("blank-demo-events", []);
  const base = [
    {title:"Website published", detail:"The Example Café sample website is ready to view.", date:"Dec 28, 2026", icon:"✓"},
    {title:"Website files delivered", detail:"Your one-time purchase includes all website files.", date:"Dec 28, 2026", icon:"↓"},
    {title:"Preview approved", detail:"Example Owner approved the website design.", date:"Dec 27, 2026", icon:"✓"}
  ];
  [...events, ...base].slice(0,6).forEach(event => {
    const li = document.createElement("li");
    const icon = document.createElement("span");
    icon.className = "activity-icon";
    icon.textContent = event.icon || "✓";
    const div = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = event.title;
    const p = document.createElement("p");
    p.textContent = event.detail;
    const time = document.createElement("time");
    time.textContent = event.date;
    div.append(strong,p);
    li.append(icon,div,time);
    activity.append(li);
  });
  if (published && published.savedAt) document.getElementById("last-updated").textContent = published.savedAt;
  const count = read("blank-demo-requests", 0);
  const left = document.getElementById("edits-left");
  left.firstChild.textContent = String(Math.max(0, 6-count)) + " ";
  if (draft && published && JSON.stringify(strip(draft)) !== JSON.stringify(strip(published))) {
    const note = document.createElement("span");
    note.className = "status";
    note.style.background = "#fff4d9";
    note.style.color = "#8a5b00";
    note.textContent = "Unpublished draft";
    document.querySelector(".site-card .card-head .status").replaceWith(note);
  } else if (draft && !published) {
    const note = document.createElement("span");
    note.className = "status";
    note.style.background = "#fff4d9";
    note.style.color = "#8a5b00";
    note.textContent = "Unpublished draft";
    document.querySelector(".site-card .card-head .status").replaceWith(note);
  }
}
function strip(data) {
  const d = merge(data);
  delete d.savedAt;
  return d;
}
function today() {
  return new Date().toLocaleDateString("en-US", {month:"short", day:"numeric", year:"numeric", timeZone:"America/Toronto"});
}
function addEvent(title, detail, icon="✓") {
  const events = read("blank-demo-events", []);
  events.unshift({title,detail,icon,date:today()});
  write("blank-demo-events", events.slice(0,10));
}

if (document.getElementById("save-draft")) {
  let data = merge(read("blank-demo-draft", null) || read("blank-demo-published", null));
  let dirty = false;
  const state = document.getElementById("save-state");
  const fields = [...document.querySelectorAll("[data-field]")];

  function sync() {
    fields.forEach(f => f.value = data[f.dataset.field]);
    renderPreview(data);
    document.querySelectorAll(".image-slot").forEach(slot => {
      const src = data.images[slot.dataset.slot];
      slot.querySelector("img").src = displayImage(src);
      slot.querySelector("small").textContent = src.startsWith("data:") ? "Uploaded image" : "Placeholder illustration";
    });
  }
  function changed() {
    dirty = true;
    state.textContent = "Unsaved changes";
    renderPreview(data);
  }
  fields.forEach(f => f.addEventListener("input", () => {
    data[f.dataset.field] = f.value;
    changed();
  }));

  function save(publish) {
    const next = {...clone(data), savedAt:today()};
    if (!write("blank-demo-draft", next)) return;
    if (publish) {
      if (!write("blank-demo-published", next)) return;
      addEvent("Website updates published", "Updated self-serve text or photo swaps for " + (data.name || "Example Café") + ".");
    } else {
      addEvent("Draft saved", "Unpublished self-serve text edits or photo swaps for " + (data.name || "Example Café") + ".");
    }
    dirty = false;
    state.textContent = publish ? "Published" : "Draft saved";
    toast(publish ? "Demo text edits and photo swaps published to the sample website." : "Draft saved in this browser.");
  }
  document.getElementById("save-draft").addEventListener("click", () => save(false));
  document.getElementById("publish").addEventListener("click", () => save(true));

  const dialog = document.getElementById("image-dialog");
  let activeSlot = "hero";
  function openSwap(slot) {
    activeSlot = slot;
    document.getElementById("upload-status").textContent = "PNG, JPEG or WebP, up to 5 MB. The image stays in your browser.";
    dialog.showModal();
  }
  document.querySelectorAll("[data-choose]").forEach(btn => btn.addEventListener("click", () => openSwap(btn.dataset.choose)));
  document.querySelectorAll("#preview-frame [data-preview-swap]").forEach(btn => {
    btn.addEventListener("click", () => openSwap(btn.dataset.previewSwap));
  });
  document.getElementById("close-dialog").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => {if(e.target === dialog) dialog.close();});
  function setImage(src) {
    data.images[activeSlot] = src;
    sync();
    changed();
    dialog.close();
  }
  document.querySelectorAll("[data-library]").forEach(btn => btn.addEventListener("click", () => setImage(btn.dataset.library)));
  document.getElementById("upload-image").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const status = document.getElementById("upload-status");
    if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 5*1024*1024) {
      status.textContent = "Please choose a PNG, JPEG or WebP image no larger than 5 MB.";
      e.target.value = "";
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1000/Math.max(img.width,img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1,Math.round(img.width*scale));
      canvas.height = Math.max(1,Math.round(img.height*scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      URL.revokeObjectURL(url);
      setImage(canvas.toDataURL("image/jpeg",.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      status.textContent = "This image could not be opened. Please try another one.";
    };
    img.src = url;
    e.target.value = "";
  });

  document.querySelectorAll("[data-device]").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll("[data-device]").forEach(b => {
      b.classList.toggle("active", b === btn);
      b.setAttribute("aria-pressed", String(b === btn));
    });
    document.getElementById("preview-frame").classList.toggle("mobile", btn.dataset.device === "mobile");
  }));

  document.getElementById("request-form").addEventListener("submit", e => {
    e.preventDefault();
    const form = e.target;
    const details = form.elements.details.value.trim();
    if (!details) { form.elements.details.focus(); return; }
    addEvent("Change request: " + form.elements.type.value, details, "↗");
    write("blank-demo-requests", read("blank-demo-requests",0)+1);
    form.reset();
    toast("Demo change request added to your dashboard activity.");
  });

  document.getElementById("reset-editor").addEventListener("click", () => {
    try {
      ["blank-demo-draft","blank-demo-published"].forEach(k => localStorage.removeItem(k));
    } catch (_) {}
    data = clone(defaults);
    dirty = false;
    sync();
    state.textContent = "Original demo content restored";
    toast("Original demo content restored.");
  });
  window.addEventListener("beforeunload", e => {
    if (dirty) {e.preventDefault(); e.returnValue = "";}
  });

  const previewRoot = document.getElementById("preview-frame");
  const multilineFields = new Set(["headline", "tagline", "about"]);
  function editableValue(el) {
    let out = "";
    const walk = node => {
      if (node.nodeType === Node.TEXT_NODE) out += node.nodeValue;
      else if (node.nodeName === "BR") out += "\n";
      else {
        const block = node.nodeName === "DIV" || node.nodeName === "P";
        if (block && out && !out.endsWith("\n")) out += "\n";
        node.childNodes.forEach(walk);
      }
    };
    el.childNodes.forEach(walk);
    return out.replace(/\u00a0/g, " ");
  }
  function commitValue(value, multiline) {
    if (!multiline) return value.replace(/\s+/g, " ").trim();
    return value.replace(/[ \t]+\n/g, "\n").replace(/\n+$/g, "");
  }
  function insertPlainText(text, multiline) {
    const clean = multiline ? text.replace(/\r\n/g, "\n") : text.replace(/\s+/g, " ");
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const frag = document.createDocumentFragment();
    let last = null;
    clean.split("\n").forEach((line, i) => {
      if (i) {
        last = document.createElement("br");
        frag.appendChild(last);
      }
      if (line) {
        last = document.createTextNode(line);
        frag.appendChild(last);
      }
    });
    if (!last) return;
    range.insertNode(frag);
    range.setStartAfter(last);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }
  if (previewRoot) {
    previewRoot.querySelectorAll("[data-preview]").forEach(el => {
      const key = el.dataset.preview;
      const field = fields.find(f => f.dataset.field === key);
      const multiline = multilineFields.has(key);
      el.setAttribute("contenteditable", "true");
      el.setAttribute("role", "textbox");
      el.setAttribute("aria-label", "Edit " + key);
      el.setAttribute("spellcheck", "true");
      if (multiline) el.setAttribute("aria-multiline", "true");
      let snapshot = "";
      let editing = false;
      function beginEdit() {
        if (editing) return;
        editing = true;
        activePreviewEdit = el;
        snapshot = data[key] || (field ? field.value : "") || "";
      }
      el.addEventListener("pointerdown", beginEdit);
      el.addEventListener("focus", beginEdit);
      el.addEventListener("click", () => el.focus());
      el.addEventListener("input", () => {
        let value = editableValue(el);
        if (!multiline) value = value.replace(/\n+/g, " ");
        const max = field && field.maxLength > 0 ? field.maxLength : 0;
        if (max && value.length > max) value = value.slice(0, max);
        data[key] = value;
        if (field) field.value = value;
        dirty = true;
        state.textContent = "Unsaved changes";
      });
      el.addEventListener("keydown", e => {
        if (e.key === "Escape") {
          e.preventDefault();
          data[key] = snapshot;
          if (field) field.value = snapshot;
          editing = false;
          activePreviewEdit = null;
          renderPreview(data);
          el.blur();
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          if (!multiline) {
            el.blur();
            return;
          }
          if (!document.execCommand("insertLineBreak")) insertPlainText("\n", true);
          el.dispatchEvent(new Event("input"));
        }
      });
      el.addEventListener("paste", e => {
        e.preventDefault();
        const text = (e.clipboardData || window.clipboardData).getData("text/plain") || "";
        insertPlainText(text, multiline);
        el.dispatchEvent(new Event("input"));
      });
      el.addEventListener("blur", () => {
        data[key] = commitValue(data[key] || "", multiline);
        if (field) field.value = data[key];
        editing = false;
        if (activePreviewEdit === el) activePreviewEdit = null;
        renderPreview(data);
      });
    });
  }

  sync();
}

const pay = document.getElementById("pay");
if (pay) {
  const builds = {starter:{name:"Starter One-Pager",price:299},standard:{name:"Local Business",price:499},expanded:{name:"Full Local Pro",price:699}};
  const plans = {none:{name:"No monthly plan",price:0},care:{name:"Essential Care",price:20},priority:{name:"Active Growth",price:45}};
  const params = new URLSearchParams(location.search);
  for (const [key, dict] of [["build",builds],["plan",plans]]) {
    const value = params.get(key);
    if (value && Object.hasOwn(dict,value)) {
      document.querySelector('input[name="'+key+'"][value="'+value+'"]').checked = true;
    }
  }
  const money = cents => "$" + (cents/100).toFixed(2);
  const selected = name => document.querySelector('input[name="'+name+'"]:checked').value;
  const $ = id => document.getElementById(id);
  function setLine(id,title,subtitle) {
    const el = $(id);
    el.replaceChildren(document.createTextNode(title));
    const small = document.createElement("small");
    small.textContent = subtitle;
    el.append(small);
  }
  function update() {
    const b = builds[selected("build")];
    const p = plans[selected("plan")];
    const subtotal = (b.price+p.price)*100;
    const tax = Math.round(subtotal*.13);
    setLine("sum-build",b.name+" website","One-time payment");
    setLine("sum-plan",p.name,p.price ? "First month" : "Self-hosted");
    $("sum-build-price").textContent = money(b.price*100);
    $("sum-plan-price").textContent = money(p.price*100);
    $("subtotal").textContent = money(subtotal);
    $("tax").textContent = money(tax);
    $("total").textContent = money(subtotal+tax);
    const recurring = $("recurring");
    recurring.replaceChildren();
    if (p.price) {
      recurring.append(document.createTextNode("Then "));
      const strong = document.createElement("strong");
      strong.textContent = money(p.price*100+Math.round(p.price*13))+" CAD/month";
      recurring.append(strong,document.createTextNode(", including HST."));
    } else recurring.textContent = "No monthly subscription. This is a one-time purchase.";
    $("pay-status").textContent = "";
  }
  document.querySelectorAll('.checkout-grid input[type="radio"]').forEach(input => input.addEventListener("change",update));
  pay.addEventListener("click", () => {
    const status = $("pay-status");
    if (!$("agree").checked) {
      status.textContent = "Please check the box to confirm this example order.";
      status.style.color = "#b13737";
      $("agree").focus();
      return;
    }
    status.style.color = "#167a58";
    status.replaceChildren(document.createTextNode("Demo checkout complete with "+selected("provider")+". No payment was taken. "));
    const a = document.createElement("a");
    a.href = "dashboard.html";
    a.className = "blue-link";
    a.textContent = "Go to dashboard →";
    status.append(a);
    addEvent("Demo checkout completed", builds[selected("build")].name+" website · "+plans[selected("plan")].name+" · "+selected("provider"));
  });
  $("agree").addEventListener("change", () => {$("pay-status").textContent="";});
  update();
}
