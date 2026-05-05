(function () {
  const $ = (id) => document.getElementById(id);
  const qsa = (sel, r) => [...(r || document).querySelectorAll(sel)];

  const cfg = window.PRODBYRES_CONFIG;

  function show(el, on) {
    el.hidden = !on;
  }

  function setMsg(el, text, kind) {
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || "";
    el.className = "msg " + (kind || "");
  }

  function isConfigured() {
    return (
      cfg &&
      cfg.supabaseUrl &&
      cfg.supabaseAnonKey &&
      !String(cfg.supabaseUrl).includes("YOUR_PROJECT") &&
      !String(cfg.supabaseAnonKey).includes("YOUR_ANON")
    );
  }

  let supa = null;

  function getClient() {
    if (!isConfigured()) {
      alert("Заполни js/config.js — URL и anon key из Supabase.");
      return null;
    }
    if (!supa) {
      supa = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    }
    return supa;
  }

  async function uploadToMedia(sb, file, folder) {
    if (!file || !file.size) return null;
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_") || "file";
    const path = `${folder}/${Date.now()}-${safe}`;
    const { error } = await sb.storage.from("media").upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    });
    if (error) throw error;
    const { data } = sb.storage.from("media").getPublicUrl(path);
    return data.publicUrl;
  }

  async function refreshAll() {
    const sb = getClient();
    if (!sb) return;

    const [setRes, projRes, cliRes] = await Promise.all([
      sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("projects").select("*").order("sort_order", { ascending: true }),
      sb.from("clients").select("*").order("sort_order", { ascending: true }),
    ]);

    if (setRes.error) console.error(setRes.error);
    if (projRes.error) console.error(projRes.error);
    if (cliRes.error) console.error(cliRes.error);

    const s = setRes.data;
    if (s) {
      $("hero_title").value = s.hero_title || "";
      $("hero_subtitle").value = s.hero_subtitle || "";
      $("hero_description").value = s.hero_description || "";
      $("hero_media_url").value = s.hero_media_url || "";
      $("hero_media_type").value = s.hero_media_type || "image";
      $("contact_email").value = s.contact_email || "";
      $("service_title").value = s.service_title || "";
      $("service_price_label").value = s.service_price_label || "";
      $("service_description").value = s.service_description || "";
      $("service_features").value = featuresToText(s.service_features);
    }

    if ($("hero_file")) $("hero_file").value = "";
    if ($("p_image_file")) $("p_image_file").value = "";
    if ($("c_logo_file")) $("c_logo_file").value = "";

    renderProjects(projRes.data || []);
    renderClients(cliRes.data || []);
  }

  function renderProjects(rows) {
    const tbody = $("projectsBody");
    tbody.innerHTML = rows
      .map(
        (p) => `<tr>
        <td class="truncate">${esc(p.title)}</td>
        <td>${esc(p.category || "")}</td>
        <td>${esc(p.grid_span || "")}</td>
        <td>
          <div class="inline-actions">
            <button type="button" data-edit-project="${p.id}">Правка</button>
            <button type="button" class="danger" data-del-project="${p.id}">Удалить</button>
          </div>
        </td>
      </tr>`
      )
      .join("");

    tbody.querySelectorAll("[data-edit-project]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-edit-project");
        const p = rows.find((x) => x.id === id);
        if (!p) return;
        $("project_id").value = p.id;
        $("p_title").value = p.title || "";
        $("p_subtitle").value = p.subtitle || "";
        $("p_image_url").value = p.image_url || "";
        $("p_video_url").value = p.video_url || "";
        $("p_category").value = p.category || "";
        $("p_client").value = p.client_name || "";
        $("p_grid").value = p.grid_span || "1x1";
        $("p_tag").value = p.tag_label || "";
        $("p_order").value = p.sort_order ?? 0;
        $("p_featured").checked = !!p.is_featured;
        if ($("p_image_file")) $("p_image_file").value = "";
        $("projectSubmit").textContent = "Обновить";
      });
    });

    tbody.querySelectorAll("[data-del-project]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Удалить проект?")) return;
        const id = btn.getAttribute("data-del-project");
        const sb = getClient();
        const { error } = await sb.from("projects").delete().eq("id", id);
        if (error) alert(error.message);
        await refreshAll();
      });
    });
  }

  function renderClients(rows) {
    const tbody = $("clientsBody");
    tbody.innerHTML = rows
      .map(
        (c) => `<tr>
        <td>${esc(c.name)}</td>
        <td>${esc(c.subtitle || "")}</td>
        <td>
          <div class="inline-actions">
            <button type="button" data-edit-client="${c.id}">Правка</button>
            <button type="button" class="danger" data-del-client="${c.id}">Удалить</button>
          </div>
        </td>
      </tr>`
      )
      .join("");

    tbody.querySelectorAll("[data-edit-client]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-edit-client");
        const c = rows.find((x) => x.id === id);
        if (!c) return;
        $("client_id").value = c.id;
        $("c_name").value = c.name || "";
        $("c_sub").value = c.subtitle || "";
        $("c_logo").value = c.logo_url || "";
        $("c_order").value = c.sort_order ?? 0;
        $("clientSubmit").textContent = "Обновить";
        if ($("c_logo_file")) $("c_logo_file").value = "";
      });
    });

    tbody.querySelectorAll("[data-del-client]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Удалить клиента?")) return;
        const id = btn.getAttribute("data-del-client");
        const sb = getClient();
        const { error } = await sb.from("clients").delete().eq("id", id);
        if (error) alert(error.message);
        await refreshAll();
      });
    });
  }

  function featuresToText(f) {
    if (Array.isArray(f)) return f.join("\n");
    try {
      const j = typeof f === "string" ? JSON.parse(f || "[]") : f;
      return Array.isArray(j) ? j.join("\n") : "";
    } catch {
      return "";
    }
  }

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function parseFeatures(text) {
    return String(text || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  }

  function bindTabs() {
    qsa(".tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const name = tab.getAttribute("data-tab");
        qsa(".tab").forEach((t) => t.classList.toggle("is-active", t === tab));
        qsa(".panel").forEach((p) =>
          p.classList.toggle("is-visible", p.getAttribute("data-panel") === name)
        );
      });
    });
  }

  async function boot() {
    bindTabs();

    if (!isConfigured()) {
      setMsg($("authMsg"), "Сначала заполни js/config.js", "error");
      show($("authMsg"), true);
      return;
    }

    const sb = getClient();

    const {
      data: { session },
    } = await sb.auth.getSession();

    if (session) {
      show($("authPanel"), false);
      show($("appPanel"), true);
      show($("logoutBtn"), true);
      await refreshAll();
    } else {
      show($("authPanel"), true);
      show($("appPanel"), false);
      show($("logoutBtn"), false);
    }

    $("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = $("email").value.trim();
      const password = $("password").value;
      setMsg($("authMsg"), "");
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        setMsg($("authMsg"), error.message, "error");
        return;
      }
      show($("authPanel"), false);
      show($("appPanel"), true);
      show($("logoutBtn"), true);
      await refreshAll();
    });

    $("logoutBtn").addEventListener("click", async () => {
      await sb.auth.signOut();
      location.reload();
    });

    $("settingsForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      setMsg($("settingsMsg"), "");
      let heroUrl = $("hero_media_url").value.trim();
      try {
        const hf = $("hero_file").files[0];
        if (hf) heroUrl = await uploadToMedia(sb, hf, "hero");
      } catch (err) {
        setMsg($("settingsMsg"), err.message || String(err), "error");
        return;
      }

      const payload = {
        id: 1,
        hero_title: $("hero_title").value.trim(),
        hero_subtitle: $("hero_subtitle").value.trim(),
        hero_description: $("hero_description").value.trim(),
        hero_media_url: heroUrl,
        hero_media_type: $("hero_media_type").value,
        contact_email: $("contact_email").value.trim(),
        service_title: $("service_title").value.trim(),
        service_price_label: $("service_price_label").value.trim(),
        service_description: $("service_description").value.trim(),
        service_features: parseFeatures($("service_features").value),
        updated_at: new Date().toISOString(),
      };
      const { error } = await sb.from("site_settings").upsert(payload, { onConflict: "id" });
      if (error) setMsg($("settingsMsg"), error.message, "error");
      else {
        $("hero_media_url").value = heroUrl;
        if ($("hero_file")) $("hero_file").value = "";
        setMsg($("settingsMsg"), "Сохранено", "ok");
      }
    });

    $("projectForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      setMsg($("projectMsg"), "");
      const id = $("project_id").value.trim();
      let imageUrl = $("p_image_url").value.trim();
      try {
        const pf = $("p_image_file").files[0];
        if (pf) imageUrl = await uploadToMedia(sb, pf, "projects");
      } catch (err) {
        setMsg($("projectMsg"), err.message || String(err), "error");
        return;
      }
      if (!imageUrl) {
        setMsg($("projectMsg"), "Загрузи обложку или вставь URL.", "error");
        return;
      }

      const row = {
        title: $("p_title").value.trim(),
        subtitle: $("p_subtitle").value.trim(),
        image_url: imageUrl,
        video_url: $("p_video_url").value.trim(),
        category: $("p_category").value.trim() || "Все",
        client_name: $("p_client").value.trim(),
        grid_span: $("p_grid").value,
        tag_label: $("p_tag").value.trim(),
        sort_order: Number($("p_order").value) || 0,
        is_featured: $("p_featured").checked,
      };

      let err;
      if (id) {
        const r = await sb.from("projects").update(row).eq("id", id);
        err = r.error;
      } else {
        const r = await sb.from("projects").insert(row);
        err = r.error;
      }
      if (err) setMsg($("projectMsg"), err.message, "error");
      else {
        setMsg($("projectMsg"), "Готово", "ok");
        $("projectForm").reset();
        $("project_id").value = "";
        $("p_order").value = "0";
        $("projectSubmit").textContent = "Добавить / обновить";
        await refreshAll();
      }
    });

    $("projectReset").addEventListener("click", () => {
      $("projectForm").reset();
      $("project_id").value = "";
      $("projectSubmit").textContent = "Добавить / обновить";
      setMsg($("projectMsg"), "");
    });

    $("clientForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      setMsg($("clientMsg"), "");
      const id = $("client_id").value.trim();
      let logoUrl = $("c_logo").value.trim();
      try {
        const lf = $("c_logo_file").files[0];
        if (lf) logoUrl = await uploadToMedia(sb, lf, "clients");
      } catch (err) {
        setMsg($("clientMsg"), err.message || String(err), "error");
        return;
      }

      const row = {
        name: $("c_name").value.trim(),
        subtitle: $("c_sub").value.trim(),
        logo_url: logoUrl,
        sort_order: Number($("c_order").value) || 0,
      };
      let err;
      if (id) {
        const r = await sb.from("clients").update(row).eq("id", id);
        err = r.error;
      } else {
        const r = await sb.from("clients").insert(row);
        err = r.error;
      }
      if (err) setMsg($("clientMsg"), err.message, "error");
      else {
        setMsg($("clientMsg"), "Готово", "ok");
        $("clientForm").reset();
        $("client_id").value = "";
        $("c_order").value = "0";
        $("clientSubmit").textContent = "Добавить / обновить";
        await refreshAll();
      }
    });

    $("clientReset").addEventListener("click", () => {
      $("clientForm").reset();
      $("client_id").value = "";
      $("clientSubmit").textContent = "Добавить / обновить";
      setMsg($("clientMsg"), "");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
