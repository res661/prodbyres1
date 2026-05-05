(function () {
  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

  const categoryFilters = ["Все", "Дизайн", "Монтаж", "Motion"];

  const page = document.body.dataset.page || "home";

  function spanClass(gridSpan) {
    const m = {
      "1x1": "span-1x1",
      "2x1": "span-2x1",
      "1x2": "span-1x2",
      "2x2": "span-2x2",
    };
    return m[gridSpan] || "span-1x1";
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(s) {
    return escapeHtml(s).replace(/'/g, "&#39;");
  }

  function initials(name) {
    const p = (name || "PR").split(/\s+/).filter(Boolean);
    const s = (p[0][0] || "P") + (p[1] ? p[1][0] : "");
    return escapeHtml(s.toUpperCase());
  }

  function parseFeatures(raw) {
    if (Array.isArray(raw)) return raw;
    try {
      const j = typeof raw === "string" ? JSON.parse(raw || "[]") : raw;
      return Array.isArray(j) ? j : [];
    } catch {
      return [];
    }
  }

  function renderHero(settings) {
    const title = qs("[data-hero-title]");
    const sub = qs("[data-hero-subtitle]");
    const desc = qs("[data-hero-desc]");
    const media = qs("[data-hero-media]");
    const fb = qs("[data-hero-fallback]");

    if (title) title.textContent = settings.hero_title || "PRODBYRES";
    if (sub) sub.textContent = settings.hero_subtitle || "";
    if (desc) desc.textContent = settings.hero_description || "";

    if (media) {
      const url = (settings.hero_media_url || "").trim();
      const type = settings.hero_media_type === "video" ? "video" : "image";
      media.querySelectorAll(".hero-image, .hero-video").forEach((n) => n.remove());

      if (type === "video" && url) {
        if (fb) fb.hidden = true;
        media.insertAdjacentHTML(
          "afterbegin",
          `<video class="hero-video" autoplay muted loop playsinline>
            <source src="${escapeAttr(url)}" type="video/mp4" />
          </video>`
        );
      } else if (url) {
        if (fb) fb.hidden = true;
        media.insertAdjacentHTML(
          "afterbegin",
          `<img class="hero-image" src="${escapeAttr(url)}" alt="" loading="eager" />`
        );
      } else {
        if (fb) fb.hidden = false;
      }
    }

    const mail = (settings.contact_email || "").trim();
    if (mail) {
      const href = "mailto:" + encodeURIComponent(mail);
      qsa("[data-hire-mail]").forEach((a) => {
        a.href = href;
      });
    }

    const fc = qs("[data-footer-contact]");
    if (fc) {
      fc.textContent = mail
        ? `Почта: ${mail}`
        : "Укажи контактный email в админке.";
    }
  }

  function renderClientsSection(clients) {
    const root = qs("[data-clients-section]");
    if (!root) return;

    if (!clients.length) {
      root.innerHTML =
        '<p class="clients-empty">Добавь клиентов в админке — сюда подтянутся имя, подпись и лого.</p>';
      return;
    }

    root.innerHTML = clients
      .map((c) => {
        const logo = (c.logo_url || "").trim();
        const logoInner = logo
          ? `<img src="${escapeAttr(logo)}" alt="" loading="lazy" />`
          : initials(c.name);
        return `<article class="client-tile">
          <div class="client-tile__logo">${logoInner}</div>
          <span class="client-tile__name">${escapeHtml(c.name)}</span>
          <span class="client-tile__sub">${escapeHtml(c.subtitle || "")}</span>
        </article>`;
      })
      .join("");
  }

  function renderFeatured(projects) {
    const wrap = qs("[data-featured-scroll]");
    const emptyHint = qs("[data-featured-empty]");
    if (!wrap) return;

    const list = projects.filter((p) => p.is_featured);
    if (!list.length) {
      wrap.innerHTML = "";
      if (emptyHint) emptyHint.hidden = false;
      return;
    }

    if (emptyHint) emptyHint.hidden = true;

    wrap.innerHTML = list
      .map((p) => {
        const img = (p.image_url || "").trim();
        const vis = img
          ? `<img src="${escapeAttr(img)}" alt="" loading="lazy" />`
          : "";
        const ph = img
          ? ""
          : '<div class="featured-card__placeholder">Добавь обложку</div>';
        const href = (p.video_url || "").trim() || "work.html";
        const ext = p.video_url ? ' target="_blank" rel="noopener"' : "";
        return `<article class="featured-card">
          <a class="card-link" href="${escapeAttr(href)}"${ext}>
            <div class="featured-card__visual">
              ${vis}
              ${ph}
            </div>
            <div class="featured-card__body">
              <h3 class="featured-card__title">${escapeHtml(p.title)}</h3>
              <p class="featured-card__sub">${escapeHtml(
                p.subtitle || p.client_name || ""
              )}</p>
            </div>
          </a>
        </article>`;
      })
      .join("");
  }

  function renderServicePricing(settings) {
    const root = qs("[data-pricing]");
    if (!root) return;

    const title =
      settings.service_title || "Превью и монтаж видео (длинный формат)";
    const amount = settings.service_price_label || "Договорная";
    const desc =
      settings.service_description ||
      "Одна позиция в прайсе. Детали после брифа и просмотра исходников.";
    const feats = parseFeatures(settings.service_features);

    root.innerHTML = `<div class="price-solo">
      <p class="price-solo__label">Услуга</p>
      <h3 class="price-solo__title">${escapeHtml(title)}</h3>
      <p class="price-solo__amount">${escapeHtml(amount)}</p>
      <p class="price-solo__desc">${escapeHtml(desc)}</p>
      ${
        feats.length
          ? `<ul class="price-solo__list">${feats
              .map((f) => `<li>${escapeHtml(f)}</li>`)
              .join("")}</ul>`
          : ""
      }
    </div>`;
  }

  function renderFilters(projects, activeCat, onFilter) {
    const wrap = qs("[data-filter-bar]");
    if (!wrap) return;

    const cats = new Set(categoryFilters);
    projects.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    const list = ["Все", ...[...cats].filter((c) => c !== "Все")];

    wrap.innerHTML = list
      .map(
        (c) => `
      <button type="button" class="filter-pill ${c === activeCat ? "is-active" : ""}" data-cat="${escapeAttr(c)}">
        ${escapeHtml(c)}
      </button>`
      )
      .join("");

    wrap.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.getAttribute("data-cat");
        wrap.querySelectorAll(".filter-pill").forEach((b) =>
          b.classList.toggle("is-active", b === btn)
        );
        onFilter(cat);
      });
    });
  }

  function cardVisualHtml(p) {
    const img = (p.image_url || "").trim();
    if (img) {
      return `
        <img src="${escapeAttr(img)}" alt="${escapeAttr(p.title)}" loading="lazy" />
        <div class="card-shade"></div>`;
    }
    return `<div class="card-visual--empty">Загрузи превью в админке</div>`;
  }

  function renderGrid(projects, category) {
    const grid = qs("[data-portfolio-grid]");
    if (!grid) return;

    const filtered =
      !category || category === "Все"
        ? projects
        : projects.filter((p) => p.category === category);

    if (!filtered.length) {
      grid.innerHTML =
        '<p class="grid-empty">Пока нет работ — добавь проект в админке или выбери «Все».</p>';
      return;
    }

    grid.innerHTML = filtered
      .map((p) => {
        const tags = [];
        if (p.tag_label)
          tags.push(`<span class="card-tag">${escapeHtml(p.tag_label)}</span>`);
        if (p.is_featured)
          tags.push(`<span class="card-tag card-tag--accent">Избранное</span>`);

        const vurl = (p.video_url || "").trim();
        const href = vurl || "#";
        const ext = vurl ? ' target="_blank" rel="noopener"' : "";

        return `
      <article class="portfolio-card ${spanClass(p.grid_span)}" data-id="${escapeAttr(p.id)}">
        <a class="card-link" href="${escapeAttr(href)}"${ext}>
          <div class="card-visual">
            ${cardVisualHtml(p)}
            <div class="card-tags">${tags.join("")}</div>
            <div class="card-hover">
              <span class="card-cta">${vurl ? "Смотреть" : "Превью в админке"}</span>
            </div>
          </div>
          <div class="card-body">
            <h3 class="card-title">${escapeHtml(p.title)}</h3>
            <p class="card-sub">${escapeHtml(
              p.subtitle || p.client_name || ""
            )}</p>
            <div class="card-author">
              <span class="author-badge" aria-hidden="true">PR</span>
              <span class="author-name">PRODBYRES</span>
              <svg class="verified" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>
            </div>
          </div>
        </a>
      </article>`;
      })
      .join("");
  }

  function renderDemoBanner(isDemo) {
    const el = qs("[data-demo-banner]");
    if (!el) return;
    el.hidden = !isDemo;
  }

  async function start() {
    await window.PRODBYRES.initClient();
    const data = await window.PRODBYRES.fetchAll();

    const settings = data.site_settings || {};
    const projects = data.projects || [];
    const clients = data.clients || [];

    renderDemoBanner(!!data._demo);

    if (page === "home") {
      renderHero(settings);
      renderClientsSection(clients);
      renderFeatured(projects);
      renderServicePricing(settings);
    }

    const yearEl = qs("[data-year]");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    if (page === "works") {
      renderHero(settings);
      const mail = (settings.contact_email || "").trim();
      if (mail) {
        const href = "mailto:" + encodeURIComponent(mail);
        qsa("[data-hire-mail]").forEach((a) => {
          a.href = href;
        });
      }
      const runFilter = (cat) => renderGrid(projects, cat);
      renderFilters(projects, "Все", runFilter);
      renderGrid(projects, "Все");
    }

    qsa('a[href^="#"]').forEach((a) => {
      const h = a.getAttribute("href");
      if (!h || h === "#") return;
      if (h === "#contact" || h === "#pricing") {
        a.addEventListener("click", (e) => {
          const id = h.slice(1);
          const t = document.getElementById(id);
          if (t) {
            e.preventDefault();
            t.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        });
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
