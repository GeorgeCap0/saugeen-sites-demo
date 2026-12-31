const toggle = document.querySelector('.menu-toggle');
const links = document.querySelector('#navlinks');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  links.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));

const tabs = [...document.querySelectorAll('[data-filter]')];
function selectTab(tab) {
  tabs.forEach(t => {
    const active = t === tab;
    t.setAttribute('aria-selected', String(active));
    t.tabIndex = active ? 0 : -1;
  });
  document.querySelector('#menu-grid').setAttribute('aria-labelledby', tab.id);
  document.querySelectorAll('#menu-grid article').forEach(item => {
    item.hidden = tab.dataset.filter !== 'all' && item.dataset.category !== tab.dataset.filter;
  });
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      selectTab(next);
      next.focus();
    }
  });
});

const dialog = document.querySelector('#lightbox');
document.querySelectorAll('.gallery button').forEach(button => {
  button.addEventListener('click', () => {
    const img = button.querySelector('img');
    dialog.querySelector('img').src = img.src;
    dialog.querySelector('img').alt = img.alt;
    dialog.querySelector('p').textContent = button.dataset.caption + ' — placeholder image';
    dialog.showModal();
  });
});
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

document.querySelector('#contact-form').addEventListener('submit', e => {
  e.preventDefault();
  document.querySelector('#contact-status').textContent = 'Example message received in this demo. Nothing was sent.';
  e.target.reset();
});


// Reflect published edits from the platform mockup.
try {
  const saved = JSON.parse(localStorage.getItem('blank-demo-published') || 'null');
  if (saved) {
    if (typeof saved.name === 'string') {
      document.querySelectorAll('.brand > span').forEach(el => { el.firstChild.textContent = saved.name; });
      document.title = saved.name + ' | Lakeside Coffee & Bakery';
    }
    if (typeof saved.headline === 'string') {
      const h1 = document.querySelector('.hero h1');
      h1.replaceChildren();
      const lines = saved.headline.split('\n');
      lines.forEach((line, i) => {
        if (i) h1.appendChild(document.createElement('br'));
        if (i === lines.length - 1) {
          const em = document.createElement('em');
          em.textContent = line;
          h1.appendChild(em);
        } else h1.appendChild(document.createTextNode(line));
      });
    }
    if (typeof saved.tagline === 'string') document.querySelector('.hero .lead').textContent = saved.tagline;
    if (typeof saved.about === 'string') document.querySelector('.about-copy > p:not(.eyebrow)').textContent = saved.about;
    if (typeof saved.hours === 'string') {
      const row = document.querySelectorAll('.hero-meta span')[0];
      row.textContent = saved.hours;
      const note = document.querySelector('.small-note');
      note.textContent = 'Updated hours: ' + saved.hours;
    }
    if (saved.images) {
      const convert = src => {
        if (typeof src !== 'string') return null;
        if (src.startsWith('data:image/')) return src;
        if (/^assets\/[a-z-]+\.svg$/.test(src)) return src;
        return null;
      };
      const targets = {
        hero: document.querySelector('.hero-arch img'),
        first: document.querySelector('.g1 img'),
        second: document.querySelector('.g2 img'),
        third: document.querySelector('.g4 img')
      };
      const initial = {hero:'assets/hero-lake.svg',first:'assets/coffee.svg',second:'assets/croissant.svg',third:'assets/bread.svg'};
      Object.entries(targets).forEach(([key,img]) => {
        const value = convert(saved.images[key]);
        if (img && value && value !== initial[key]) img.src = value;
      });
    }
  }
} catch (_) {}
