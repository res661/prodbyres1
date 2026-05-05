(function () {
  const config = window.PRODBYRES_CONFIG;
  const demo = window.PRODBYRES_DEMO;

  function isConfigured() {
    return (
      config &&
      config.supabaseUrl &&
      config.supabaseAnonKey &&
      !String(config.supabaseUrl).includes("YOUR_PROJECT") &&
      !String(config.supabaseAnonKey).includes("YOUR_ANON")
    );
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  window.PRODBYRES = {
    client: null,
    useDemo: false,

    async initClient() {
      if (!isConfigured()) {
        this.useDemo = true;
        return null;
      }
      await loadScript(
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"
      );
      const supabase = window.supabase.createClient(
        config.supabaseUrl,
        config.supabaseAnonKey
      );
      this.client = supabase;
      return supabase;
    },

    async fetchAll() {
      if (this.useDemo || !this.client) {
        return { ...demo, _demo: true };
      }

      const [settingsRes, projectsRes, clientsRes] = await Promise.all([
        this.client.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        this.client
          .from("projects")
          .select("*")
          .order("sort_order", { ascending: true }),
        this.client
          .from("clients")
          .select("*")
          .order("sort_order", { ascending: true }),
      ]);

      const fatal =
        settingsRes.error || projectsRes.error || clientsRes.error;
      if (fatal) {
        console.warn("Supabase fetch failed, demo data:", fatal.message);
        return { ...demo, _demo: true, _error: fatal.message };
      }

      return {
        site_settings: settingsRes.data || demo.site_settings,
        projects: Array.isArray(projectsRes.data) ? projectsRes.data : [],
        clients: Array.isArray(clientsRes.data) ? clientsRes.data : [],
        pricing_plans: [],
        _demo: false,
      };
    },
  };
})();
