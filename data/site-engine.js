(function () {
  const DATA = window.PROFILE_DATA;
  if (!DATA) return;

  function assetPath(rel) {
    if (!rel) return "";
    if (/^https?:\/\//i.test(rel)) return rel;
    return rel.replace(/^\.\.\//, "").replace(/^\.\//, "");
  }

  function getInitialLang() {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "en" || q === "zh") return q;
    try {
      const saved = localStorage.getItem("fhx-lang");
      if (saved === "en" || saved === "zh") return saved;
    } catch (_) {}
    return "en";
  }

  function getInitialTheme() {
    const q = new URLSearchParams(window.location.search).get("theme");
    if (q === "light" || q === "dark") return q;
    try {
      const saved = localStorage.getItem("fhx-theme");
      if (saved === "light" || saved === "dark") return saved;
    } catch (_) {}
    return "light";
  }

  const state = {
    lang: getInitialLang(),
    theme: getInitialTheme(),
    filter: "all",
    cvLang: getInitialLang()
  };

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("fhx-theme", theme); } catch (_) {}
  }

  function applyLang(lang) {
    state.lang = lang;
    state.cvLang = lang;
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    try { localStorage.setItem("fhx-lang", lang); } catch (_) {}
  }

  function t(obj) {
    if (obj == null) return "";
    if (typeof obj === "string") return obj;
    return obj[state.lang] ?? obj.en ?? "";
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    let el = document.getElementById("fhx-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "fhx-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      Object.assign(el.style, {
        position: "fixed",
        bottom: "24px",
        left: "50%",
        transform: "translateX(-50%) translateY(12px)",
        padding: "9px 18px",
        borderRadius: "999px",
        fontSize: "13px",
        fontWeight: "500",
        background: "var(--ink, #1e2b26)",
        color: "var(--bg, #faf8f4)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
        opacity: "0",
        pointerEvents: "none",
        transition: "opacity 220ms ease, transform 220ms ease",
        zIndex: "9999"
      });
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(() => {
      el.style.opacity = "1";
      el.style.transform = "translateX(-50%) translateY(0)";
    });
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(-50%) translateY(12px)";
    }, 1800);
  }

  function copyEmail() {
    const email = DATA.meta.email;
    const done = () => showToast(state.lang === "zh" ? `已复制邮箱：${email}` : `Copied: ${email}`);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(done).catch(() => fallbackCopy(email, done));
    } else {
      fallbackCopy(email, done);
    }
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); cb(); } catch (_) {}
    document.body.removeChild(ta);
  }

  function ensureCvModal() {
    let modal = document.getElementById("fhx-cv-modal");
    if (modal) return modal;
    modal = document.createElement("dialog");
    modal.id = "fhx-cv-modal";
    modal.setAttribute("aria-label", "Public CV Preview");
    modal.innerHTML = `
      <div class="fhx-cv-box">
        <div class="fhx-cv-bar">
          <div class="fhx-cv-title-group">
            <strong id="fhx-cv-heading">Public CV</strong>
            <div class="fhx-cv-tabs">
              <button type="button" data-cv-lang="en">EN</button>
              <button type="button" data-cv-lang="zh">中文</button>
            </div>
          </div>
          <div class="fhx-cv-actions">
            <a id="fhx-cv-download" download>Download PDF</a>
            <button type="button" id="fhx-cv-close" aria-label="Close">×</button>
          </div>
        </div>
        <div class="fhx-cv-body">
          <img id="fhx-cv-img" alt="Public CV preview" />
        </div>
      </div>
    `;
    const style = document.createElement("style");
    style.textContent = `
      #fhx-cv-modal { padding: 0; border: none; background: transparent; max-width: min(920px, 94vw); width: 100%; margin: auto; overflow: visible; }
      #fhx-cv-modal::backdrop { background: rgba(14, 20, 17, 0.65); backdrop-filter: blur(8px); }
      .fhx-cv-box { background: var(--paper, #fffefb); color: var(--ink, #1e2b26); border: 1px solid var(--border, #e4e0d5); border-radius: 14px; overflow: hidden; box-shadow: 0 24px 64px rgba(0,0,0,0.28); display: flex; flex-direction: column; max-height: 90vh; }
      .fhx-cv-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--border, #e4e0d5); background: var(--paper, #fffefb); flex-wrap: wrap; }
      .fhx-cv-title-group { display: flex; align-items: center; gap: 12px; }
      .fhx-cv-tabs { display: inline-flex; padding: 2px; border-radius: 8px; background: var(--soft-bg, #f2efe8); border: 1px solid var(--border, #e4e0d5); }
      .fhx-cv-tabs button { border: none; background: transparent; color: var(--muted, #6c7a73); padding: 4px 10px; font-size: 12px; font-weight: 600; border-radius: 6px; cursor: pointer; }
      .fhx-cv-tabs button.active { background: var(--accent, #2e6f5e); color: #fff; }
      .fhx-cv-actions { display: flex; align-items: center; gap: 10px; }
      #fhx-cv-download { text-decoration: none; font-size: 12.5px; font-weight: 600; padding: 6px 12px; border-radius: 8px; background: var(--accent, #2e6f5e); color: #fff; }
      #fhx-cv-close { border: 1px solid var(--border, #e4e0d5); background: transparent; color: var(--ink, #1e2b26); width: 32px; height: 32px; border-radius: 8px; font-size: 20px; line-height: 1; cursor: pointer; }
      .fhx-cv-body { overflow: auto; padding: 14px; background: #e8e6dc; display: flex; justify-content: center; }
      #fhx-cv-img { display: block; width: 100%; max-width: 780px; height: auto; border-radius: 4px; box-shadow: 0 6px 24px rgba(0,0,0,0.12); background: #f5f4ed; }
    `;
    document.head.appendChild(style);
    document.body.appendChild(modal);

    modal.querySelector("#fhx-cv-close").addEventListener("click", () => modal.close());
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
    modal.querySelectorAll("[data-cv-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cvLang = btn.dataset.cvLang;
        syncCvModal();
      });
    });
    return modal;
  }

  function syncCvModal() {
    const modal = ensureCvModal();
    const cv = DATA.meta.cv[state.cvLang] || DATA.meta.cv.en;
    modal.querySelector("#fhx-cv-heading").textContent = state.cvLang === "zh" ? "冯怀绪 · 公开简历" : "Huaixu Feng · Public CV";
    const dl = modal.querySelector("#fhx-cv-download");
    dl.href = assetPath(cv.pdf);
    dl.textContent = state.lang === "zh" ? "下载 PDF" : "Download PDF";
    modal.querySelector("#fhx-cv-img").src = assetPath(cv.preview);
    modal.querySelectorAll("[data-cv-lang]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.cvLang === state.cvLang);
    });
  }

  function openCvModal(preferredLang) {
    state.cvLang = preferredLang || state.lang;
    const modal = ensureCvModal();
    syncCvModal();
    if (!modal.open) modal.showModal();
  }

  const ICONS = {
    email: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`,
    github: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.7.5.6 5.6.6 11.9c0 5 3.3 9.3 7.9 10.8.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 .1.5 2.7 3.2 1.9.1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.6.1-3.1 0 0 1-.3 3.2 1.2.9-.3 1.9-.4 2.9-.4s2 .1 2.9.4c2.2-1.5 3.2-1.2 3.2-1.2.6 1.5.2 2.8.1 3.1.8.9 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6 4.6-1.5 7.9-5.8 7.9-10.8C23.4 5.6 18.3.5 12 .5Z"/></svg>`,
    orcid: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zM7.37 6.2c.6 0 1.07.47 1.07 1.07 0 .6-.47 1.07-1.07 1.07-.6 0-1.07-.47-1.07-1.07 0-.6.47-1.07 1.07-1.07zM6.56 9.35h1.62v8.87H6.56V9.35zm4.18 0h3.62c3.27 0 4.92 2.13 4.92 4.44 0 2.5-1.83 4.43-4.9 4.43h-3.64V9.35zm1.62 1.44v6h1.86c2.28 0 3.38-1.35 3.38-3.01 0-1.7-1.06-2.99-3.38-2.99h-1.86z"/></svg>`,
    cv: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>`,
    lab: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 8.5 12 14l10-5.5L12 3Z"/><path d="M6 11v5.2c0 1.2 2.7 2.8 6 2.8s6-1.6 6-2.8V11"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M20.5 13A8.5 8.5 0 0 1 11 3.5 8.5 8.5 0 1 0 20.5 13Z"/></svg>`,
    arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>`
  };

  applyTheme(state.theme);
  applyLang(state.lang);

  window.SITE_ENGINE = {
    DATA,
    state,
    assetPath,
    t,
    esc,
    ICONS,
    copyEmail,
    openCvModal,
    showToast,
    setLang(lang, rerender) {
      applyLang(lang);
      if (typeof rerender === "function") rerender();
    },
    toggleLang(rerender) {
      applyLang(state.lang === "en" ? "zh" : "en");
      if (typeof rerender === "function") rerender();
    },
    setTheme(theme, rerender) {
      applyTheme(theme);
      if (typeof rerender === "function") rerender();
    },
    toggleTheme(rerender) {
      applyTheme(state.theme === "dark" ? "light" : "dark");
      if (typeof rerender === "function") rerender();
    }
  };
})();
