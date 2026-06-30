/**
 * Shared data layer — loads from cloud API so admin changes appear on the live site.
 */
const VridhiData = (() => {
  const KEYS = {
    projects: 'vridhi_projects',
    settings: 'vridhi_settings',
    session: 'vridhi_admin_session',
    password: 'vridhi_admin_pw',
  };

  const ADMIN_PASSWORD = 'vridhi2026';

  const DEFAULT_SETTINGS = {
    phone: '+91 98765 43210',
    email: 'info@vridhiinfra.com',
    address: '123 Construction Avenue, Hyderabad, Telangana 500001',
    hours: 'Mon – Sat: 9:00 AM – 6:00 PM',
    statProjects: '10+',
    statYears: '3+',
    statClients: '30+',
    heroTagline: 'Building Dreams, Creating Landmarks',
    heroDescription:
      'Vridhi Infra specializes in building luxury homes and duplex homes with premium materials and modern design. We also provide JCB, water supply, and tractor services for your project needs.',
    logoImage: '',
    logoNamePrimary: 'Vridhi',
    logoNameAccent: 'Infra',
    logoLetter: 'V',
  };

  let cache = {
    settings: { ...DEFAULT_SETTINGS },
    projects: [],
    source: 'defaults',
  };

  function isLoggedIn() {
    return sessionStorage.getItem(KEYS.session) === 'true';
  }

  function login(password) {
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem(KEYS.session, 'true');
      sessionStorage.setItem(KEYS.password, password);
      return true;
    }
    return false;
  }

  function logout() {
    sessionStorage.removeItem(KEYS.session);
    sessionStorage.removeItem(KEYS.password);
  }

  function getAdminPassword() {
    return sessionStorage.getItem(KEYS.password) || ADMIN_PASSWORD;
  }

  function updateCache(settings, projects, source) {
    cache = {
      settings: { ...DEFAULT_SETTINGS, ...settings },
      projects: Array.isArray(projects) ? projects : [],
      source: source || cache.source,
    };
    localStorage.setItem(KEYS.settings, JSON.stringify(cache.settings));
    localStorage.setItem(KEYS.projects, JSON.stringify(cache.projects));
  }

  function loadFromLocalCache() {
    try {
      const settings = localStorage.getItem(KEYS.settings);
      const projects = localStorage.getItem(KEYS.projects);
      if (settings) {
        cache.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(settings) };
      }
      if (projects) {
        cache.projects = JSON.parse(projects);
      }
      cache.source = 'local';
    } catch {
      /* use defaults */
    }
  }

  async function fetchSiteData() {
    try {
      const res = await fetch('/api/site-data', { cache: 'no-store' });
      if (!res.ok) throw new Error('API unavailable');
      const data = await res.json();
      updateCache(data.settings, data.projects, data.source || 'cloud');
      return cache;
    } catch {
      loadFromLocalCache();
      try {
        const res = await fetch('data/projects.json');
        if (res.ok && !cache.projects.length) {
          cache.projects = await res.json();
        }
      } catch {
        /* ignore */
      }
      return cache;
    }
  }

  async function saveSiteData(settings, projects) {
    const password = getAdminPassword();
    const payload = {
      password,
      settings: { ...DEFAULT_SETTINGS, ...settings },
      projects: Array.isArray(projects) ? projects : [],
    };

    try {
      const res = await fetch('/api/site-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));

      if (res.ok) {
        updateCache(payload.settings, payload.projects, 'cloud');
        return { ok: true, live: true, message: 'Saved — live site updated for everyone.' };
      }

      if (res.status === 503) {
        updateCache(payload.settings, payload.projects, 'local');
        return {
          ok: true,
          live: false,
          message: 'Saved on this device only. Connect Upstash Redis in Vercel → Storage tab (see steps below).',
        };
      }

      throw new Error(result.error || 'Save failed');
    } catch (err) {
      if (err.message.includes('live') || err.message.includes('Save failed')) {
        throw err;
      }
      updateCache(payload.settings, payload.projects, 'local');
      return { ok: true, live: false, message: 'Saved locally (offline mode).' };
    }
  }

  function getSettings() {
    return { ...cache.settings };
  }

  async function loadProjects() {
    if (cache.source === 'defaults') {
      await fetchSiteData();
    }
    return [...cache.projects];
  }

  async function saveProjects(projects) {
    return saveSiteData(getSettings(), projects);
  }

  async function saveSettings(settings) {
    return saveSiteData(settings, cache.projects);
  }

  async function clearProjects() {
    return saveSiteData(getSettings(), []);
  }

  async function clearSettings() {
    return saveSiteData({ ...DEFAULT_SETTINGS }, cache.projects);
  }

  function nextId(projects) {
    if (!projects.length) return 1;
    return Math.max(...projects.map((p) => p.id)) + 1;
  }

  function exportProjectsJson(projects) {
    const blob = new Blob([JSON.stringify(projects, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'projects.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function readImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file.'));
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        reject(new Error('Image must be under 2 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read image.'));
      reader.readAsDataURL(file);
    });
  }

  return {
    KEYS,
    ADMIN_PASSWORD,
    DEFAULT_SETTINGS,
    isLoggedIn,
    login,
    logout,
    fetchSiteData,
    saveSiteData,
    getSettings,
    loadProjects,
    saveProjects,
    saveSettings,
    clearProjects,
    clearSettings,
    nextId,
    exportProjectsJson,
    readImageFile,
  };
})();
