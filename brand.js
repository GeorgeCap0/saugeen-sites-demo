// Change the business name, domain or accent colour here.
// Every page, the animated logo and the sample website footer use these values.
const BRAND = {
  name: "Saugeen Sites",
  domain: "saugeensites.ca",
  initial: "S",
  accent: "#254bff"
};

(() => {
  BRAND.upper = BRAND.name.toUpperCase();
  BRAND.dashboard = "dashboard." + BRAND.domain;
  BRAND.accentRgb = [1, 3, 5].map(i => parseInt(BRAND.accent.slice(i, i + 2), 16)).join(", ");
  window.BRAND = BRAND;

  const values = {
    brand: BRAND.name, upper: BRAND.upper, initial: BRAND.initial,
    domain: BRAND.domain, dashboard: BRAND.dashboard
  };

  function applyBrand() {
    document.documentElement.style.setProperty("--brand-accent", BRAND.accent);
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement && node.parentElement.tagName === "SCRIPT") continue;
      if (node.nodeValue.includes("[[")) {
        node.nodeValue = node.nodeValue.replace(/\[\[(brand|upper|initial|domain|dashboard)\]\]/g, (_, k) => values[k]);
      }
    }

    const svgNS = "http://www.w3.org/2000/svg";
    document.querySelectorAll("svg.logo-mark").forEach(svg => {
      svg.replaceChildren();
      const rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("width", "40"); rect.setAttribute("height", "40");
      rect.setAttribute("rx", "11"); rect.setAttribute("fill", BRAND.accent);
      const text = document.createElementNS(svgNS, "text");
      text.setAttribute("x", "20"); text.setAttribute("y", "28");
      text.setAttribute("text-anchor", "middle"); text.setAttribute("fill", "#fff");
      text.setAttribute("font-family", "Inter, Arial, sans-serif");
      text.setAttribute("font-size", "27"); text.setAttribute("font-weight", "900");
      text.textContent = BRAND.initial;
      svg.append(rect, text);
    });

    const icon = document.querySelector('link[rel="icon"][href$="logo.svg"]');
    if (icon) {
      const letter = BRAND.initial.replace(/[<>&"']/g, "");
      const source = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="11" fill="' + BRAND.accent + '"/><text x="20" y="28" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="27" font-weight="900">' + letter + '</text></svg>';
      icon.href = "data:image/svg+xml," + encodeURIComponent(source);
    }

    document.querySelectorAll("a[href]").forEach(a => {
      const href = a.getAttribute("href");
      if (/(^|\/)dashboard\/(signin|dashboard|editor|billing)\.html/.test(href) ||
          (document.body.classList.contains("dashboard-host") && /^(signin|dashboard|editor|billing)\.html/.test(href))) {
        const route = href.slice(href.lastIndexOf("/") + 1).replace(".html", "");
        a.title = BRAND.dashboard + "/" + route;
      }
    });
  }

  document.documentElement.style.setProperty("--brand-accent", BRAND.accent);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", applyBrand);
  else applyBrand();
})();
