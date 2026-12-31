(() => {
  const DONE_KEY = "blank-demo-tour-done";
  const ACTIVE_KEY = "blank-demo-tour-active";
  const STEP_KEY = "blank-demo-tour-step";
  const PENDING_KEY = "blank-demo-tour-pending";
  const brand = () => (window.BRAND && window.BRAND.name) || "Saugeen Sites";

  function pageName() {
    const path = location.pathname.replace(/\/$/, "");
    if (/(^|\/)editor(\.html)?$/.test(path)) return "editor";
    if (/(^|\/)billing(\.html)?$/.test(path)) return "billing";
    if (/(^|\/)signin(\.html)?$/.test(path)) return "signin";
    return "dashboard";
  }

  function pageHref(page) {
    return page === "dashboard" ? "dashboard.html" : page + ".html";
  }

  function steps() {
    const name = brand();
    return [
      { page: "dashboard", target: "[data-tour='welcome']", title: "Welcome to your dashboard", body: "This short tour shows where to edit your site, check your plan, and ask " + name + " for help." },
      { page: "dashboard", target: "[data-tour='nav-overview']", title: "Overview", body: "Overview is your home base. Check website status, recent activity, and shortcuts to common tasks." },
      { page: "dashboard", target: "[data-tour='nav-editor']", title: "Edit website", body: "Open the editor to change text and swap photos yourself. Those updates are unlimited on every plan." },
      { page: "dashboard", target: "[data-tour='nav-billing']", title: "Billing & plans", body: "Review your website package, monthly plan, and example checkout on this tab." },
      { page: "dashboard", target: "[data-tour='nav-request']", title: "Change requests", body: "Use Request a change when you want the " + name + " team to do the work, such as a new section or a new photo spot." },
      { page: "dashboard", target: "[data-tour='requests-left']", title: "Change requests left", body: "This counter shows how many team change requests you have left this month. Self-serve text edits and photo swaps do not use it." },
      { page: "billing", target: "[data-tour='billing-plan']", title: "Your monthly plan", body: "Essential Care is $20/month with 6 team change requests. Active Growth is $45/month with 12. Self-serve text edits and photo swaps stay unlimited." },
      { page: "billing", target: "[data-tour='billing-pay']", title: "How paying works", body: "This checkout is a demo. It shows example prices and does not collect a real card or charge any money." },
      { page: "editor", target: "[data-tour='inline-text']", title: "Edit text on the preview", body: "Click or tap any text in the live preview and type. The form fields stay in sync with what you change." },
      { page: "editor", target: "[data-tour='inline-photo']", title: "Swap a photo", body: "Tap a photo in the preview, or use Swap image in the form. Replacing a photo in an existing spot is unlimited." },
      { page: "editor", target: "[data-tour='form-fallback']", title: "Forms still work", body: "Prefer typing in the form? The fields on this side update the preview the same way as inline editing." },
      { page: "editor", target: "[data-tour='save-publish']", title: "Save or publish", body: "Save draft keeps your work in this browser. Publish changes updates the sample website." },
      { page: "editor", target: "[data-tour='change-request']", title: "Ask the team", body: "Send a change request for new sections or pages, layout or design changes, and new image spots or galleries." },
      { page: "editor", target: "[data-tour='help']", title: "Need help?", body: "Contact " + name + " at hello@example.com. This is a demo address, so messages are not sent." },
      { page: "editor", target: "[data-tour='replay']", title: "You're ready", body: "You can replay this tour anytime from Replay tour in the sidebar." }
    ];
  }

  function readFlag(store, key) {
    try { return store.getItem(key); } catch (_) { return null; }
  }
  function writeFlag(store, key, value) {
    try {
      if (value == null) store.removeItem(key);
      else store.setItem(key, value);
    } catch (_) {}
  }

  function ensureHelpDialog() {
    if (document.getElementById("help-dialog")) return;
    const dialog = document.createElement("dialog");
    dialog.id = "help-dialog";
    dialog.setAttribute("aria-labelledby", "help-title");
    dialog.innerHTML = '<div class="dialog-head"><h2 id="help-title">Need help?</h2><button type="button" class="close" id="close-help" aria-label="Close">×</button></div><p class="muted">Demo contact only. This form does not send a message, and the email is a placeholder.</p><p><strong>Email:</strong> <a class="blue-link" href="mailto:hello@example.com">hello@example.com</a></p><form id="help-form" class="stack"><label>How can we help?<textarea name="details" rows="3" maxlength="500" required placeholder="Ask a question about your website."></textarea></label><button class="btn primary" type="submit">Send demo message</button><p class="form-note" id="help-status" role="status">Demo only. Nothing is sent to ' + brand() + ".</p></form>";
    document.body.append(dialog);
    dialog.querySelector("#close-help").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
    dialog.querySelector("#help-form").addEventListener("submit", e => {
      e.preventDefault();
      dialog.querySelector("#help-status").textContent = "Demo message saved on this page only. Nothing was sent.";
      e.target.reset();
    });
  }

  function openHelp(e) {
    if (e) e.preventDefault();
    ensureHelpDialog();
    document.getElementById("help-dialog").showModal();
  }

  const helpLink = document.getElementById("need-help");
  if (helpLink) helpLink.addEventListener("click", openHelp);

  if (pageName() === "signin" || !document.querySelector(".sidebar")) return;

  const tourSteps = steps();
  let index = 0;
  let active = false;
  let lastFocus = null;
  let root, hole, card, titleEl, bodyEl, countEl, backBtn, nextBtn, closeBtn;

  function buildUi() {
    if (root) return;
    root = document.createElement("div");
    root.id = "tour-root";
    root.hidden = true;
    root.innerHTML = '<div class="tour-blocker" aria-hidden="true"></div><div class="tour-hole" aria-hidden="true"></div><div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body" tabindex="-1"><button type="button" class="tour-close" aria-label="Skip tour">×</button><p class="tour-count" id="tour-count"></p><h2 id="tour-title"></h2><p id="tour-body"></p><div class="tour-actions"><button type="button" class="btn secondary tour-back">Back</button><button type="button" class="btn primary tour-next">Next</button></div></div>';
    document.body.append(root);
    hole = root.querySelector(".tour-hole");
    card = root.querySelector(".tour-card");
    titleEl = root.querySelector("#tour-title");
    bodyEl = root.querySelector("#tour-body");
    countEl = root.querySelector("#tour-count");
    backBtn = root.querySelector(".tour-back");
    nextBtn = root.querySelector(".tour-next");
    closeBtn = root.querySelector(".tour-close");
    backBtn.addEventListener("click", () => go(index - 1));
    nextBtn.addEventListener("click", () => {
      if (index >= tourSteps.length - 1) finish(true);
      else go(index + 1);
    });
    closeBtn.addEventListener("click", () => finish(true));
    root.querySelector(".tour-blocker").addEventListener("click", e => e.preventDefault());
  }

  function focusables() {
    return [...card.querySelectorAll("button:not([disabled])")];
  }

  function trap(e) {
    if (!active) return;
    if (e.key === "Escape") {
      e.preventDefault();
      finish(true);
      return;
    }
    if (e.key === "Tab") {
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    if (e.key === "ArrowRight" && document.activeElement !== backBtn) {
      e.preventDefault();
      nextBtn.click();
    }
    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      go(index - 1);
    }
  }

  function place() {
    if (!active) return;
    const step = tourSteps[index];
    const target = document.querySelector(step.target);
    const mobile = window.matchMedia("(max-width: 720px)").matches;
    card.classList.toggle("tour-sheet", mobile);
    if (!target) {
      hole.hidden = true;
      card.style.left = "";
      card.style.top = "";
      return;
    }
    hole.hidden = false;
    const pad = 8;
    const rect = target.getBoundingClientRect();
    const top = Math.max(8, rect.top - pad);
    const left = Math.max(8, rect.left - pad);
    const width = Math.min(window.innerWidth - left - 8, rect.width + pad * 2);
    const height = Math.min(window.innerHeight - top - 8, rect.height + pad * 2);
    if (mobile) {
      const sheetTop = card.getBoundingClientRect().top || window.innerHeight - 210;
      if (top + height > sheetTop - 10) height = Math.max(44, sheetTop - 10 - top);
    }
    hole.style.top = top + "px";
    hole.style.left = left + "px";
    hole.style.width = width + "px";
    hole.style.height = height + "px";
    if (mobile) {
      card.style.left = "";
      card.style.top = "";
      return;
    }
    const cardRect = card.getBoundingClientRect();
    let cardTop = rect.bottom + 14;
    let cardLeft = rect.left;
    if (cardTop + cardRect.height > window.innerHeight - 12) cardTop = rect.top - cardRect.height - 14;
    if (cardTop < 12) cardTop = 12;
    if (cardLeft + cardRect.width > window.innerWidth - 12) cardLeft = window.innerWidth - cardRect.width - 12;
    if (cardLeft < 12) cardLeft = 12;
    card.style.top = cardTop + "px";
    card.style.left = cardLeft + "px";
  }

  function showStep() {
    const step = tourSteps[index];
    titleEl.textContent = step.title;
    bodyEl.textContent = step.body;
    countEl.textContent = (index + 1) + " of " + tourSteps.length;
    backBtn.disabled = index === 0;
    nextBtn.textContent = index === tourSteps.length - 1 ? "Done" : "Next";
    const target = document.querySelector(step.target);
    const mobile = window.matchMedia("(max-width: 720px)").matches;
    if (target) {
      if (mobile) {
        const rect = target.getBoundingClientRect();
        const topGap = 96;
        window.scrollBy({ top: rect.top - topGap, behavior: "smooth" });
      } else {
        target.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
      }
    }
    requestAnimationFrame(() => {
      place();
      closeBtn.focus();
    });
    setTimeout(() => {
      if (mobile && target) {
        const rect = target.getBoundingClientRect();
        const sheetTop = card.getBoundingClientRect().top;
        if (rect.bottom > sheetTop - 12) window.scrollBy({ top: rect.bottom - sheetTop + 24, behavior: "auto" });
        if (rect.top < 72) window.scrollBy({ top: rect.top - 96, behavior: "auto" });
      }
      place();
    }, 280);
    writeFlag(sessionStorage, STEP_KEY, String(index));
  }

  function go(next) {
    if (next < 0 || next >= tourSteps.length) return;
    const step = tourSteps[next];
    index = next;
    writeFlag(sessionStorage, ACTIVE_KEY, "1");
    writeFlag(sessionStorage, STEP_KEY, String(index));
    if (step.page !== pageName()) {
      location.href = pageHref(step.page);
      return;
    }
    showStep();
  }

  function start(from) {
    buildUi();
    ensureHelpDialog();
    lastFocus = document.activeElement;
    active = true;
    root.hidden = false;
    document.body.classList.add("tour-open");
    document.addEventListener("keydown", trap);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    writeFlag(sessionStorage, ACTIVE_KEY, "1");
    writeFlag(sessionStorage, PENDING_KEY, null);
    go(typeof from === "number" ? from : 0);
  }

  function finish(markDone) {
    active = false;
    if (root) root.hidden = true;
    document.body.classList.remove("tour-open");
    document.removeEventListener("keydown", trap);
    window.removeEventListener("resize", place);
    window.removeEventListener("scroll", place, true);
    writeFlag(sessionStorage, ACTIVE_KEY, null);
    writeFlag(sessionStorage, STEP_KEY, null);
    writeFlag(sessionStorage, PENDING_KEY, null);
    if (markDone) writeFlag(localStorage, DONE_KEY, "1");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  const replay = document.getElementById("replay-tour");
  if (replay) replay.addEventListener("click", e => {
    e.preventDefault();
    writeFlag(localStorage, DONE_KEY, null);
    start(0);
  });

  function boot() {
    ensureHelpDialog();
    const params = new URLSearchParams(location.search);
    const force = params.get("tour") === "1";
    const pending = readFlag(sessionStorage, PENDING_KEY) === "1";
    const continuing = readFlag(sessionStorage, ACTIVE_KEY) === "1";
    const done = readFlag(localStorage, DONE_KEY) === "1";
    if (force) {
      start(0);
      return;
    }
    if (continuing) {
      const saved = parseInt(readFlag(sessionStorage, STEP_KEY) || "0", 10);
      start(Number.isFinite(saved) ? saved : 0);
      return;
    }
    if (!done && (pending || pageName() === "dashboard")) start(0);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
