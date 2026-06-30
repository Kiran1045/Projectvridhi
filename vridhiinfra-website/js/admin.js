/**
 * Vridhi Infra — Admin Panel
 */

let projects = [];
let editingId = null;
let pendingImage = null;

document.addEventListener('DOMContentLoaded', () => {
  if (VridhiData.isLoggedIn()) {
    showDashboard();
  } else {
    showLogin();
  }
  initLogin();
  initNavigation();
  initProjectsPanel();
  initSettingsPanel();
  initModal();
});

function showLogin() {
  document.getElementById('login-page').style.display = 'flex';
  document.getElementById('admin-layout').classList.remove('active');
}

function showDashboard() {
  document.getElementById('login-page').style.display = 'none';
  document.getElementById('admin-layout').classList.add('active');
  loadDashboard();
}

function initLogin() {
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const password = document.getElementById('password').value;
    const errorEl = document.getElementById('login-error');

    if (VridhiData.login(password)) {
      errorEl.classList.remove('show');
      showDashboard();
    } else {
      errorEl.classList.add('show');
    }
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    VridhiData.logout();
    document.getElementById('password').value = '';
    showLogin();
  });
}

function initNavigation() {
  document.querySelectorAll('.admin-nav__item').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-nav__item').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`panel-${btn.dataset.panel}`).classList.add('active');
    });
  });
}

async function loadDashboard() {
  await VridhiData.fetchSiteData();
  projects = await VridhiData.loadProjects();
  renderProjectsList();
  loadSettingsForm();
}

function initProjectsPanel() {
  document.getElementById('add-project-btn').addEventListener('click', () => openProjectModal());
  document.getElementById('export-btn').addEventListener('click', () => {
    VridhiData.exportProjectsJson(projects);
    showToast('projects.json downloaded');
  });
  document.getElementById('reset-projects-btn').addEventListener('click', async () => {
    if (!confirm('Reset all projects to default? Your custom projects will be removed.')) return;
    const result = await VridhiData.clearProjects();
    projects = [];
    renderProjectsList();
    showToast(result.message || 'Projects reset', result.live ? 'success' : '');
  });
}

function renderProjectsList() {
  const container = document.getElementById('projects-list');

  if (!projects.length) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <p>No projects yet. Click <strong>+ Add Project</strong> to upload your first photo.</p>
      </div>`;
    return;
  }

  container.innerHTML = projects
    .map(
      (p) => `
    <div class="admin-project-card" data-id="${p.id}">
      <img class="admin-project-card__img" src="${p.image}" alt="${escapeHtml(p.title)}">
      <div class="admin-project-card__body">
        <span class="admin-project-card__cat">${escapeHtml(p.category)}</span>
        <div class="admin-project-card__title">${escapeHtml(p.title)}</div>
        <div class="admin-project-card__meta">${escapeHtml(p.location)} · ${escapeHtml(p.year)}</div>
        <div class="admin-project-card__actions">
          <button class="btn btn--secondary btn--sm edit-btn" data-id="${p.id}">Edit</button>
          <button class="btn btn--danger btn--sm delete-btn" data-id="${p.id}">Delete</button>
        </div>
      </div>
    </div>`
    )
    .join('');

  container.querySelectorAll('.edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const project = projects.find((p) => p.id === parseInt(btn.dataset.id, 10));
      if (project) openProjectModal(project);
    });
  });

  container.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = parseInt(btn.dataset.id, 10);
      const project = projects.find((p) => p.id === id);
      if (project && confirm(`Delete "${project.title}"?`)) {
        projects = projects.filter((p) => p.id !== id);
        try {
          const result = await VridhiData.saveProjects(projects);
          renderProjectsList();
          showToast(result.message || 'Project deleted', result.live ? 'success' : '');
        } catch (err) {
          alert(err.message);
        }
      }
    });
  });
}

function initModal() {
  const modal = document.getElementById('project-modal');
  const form = document.getElementById('project-form');

  document.getElementById('modal-close').addEventListener('click', closeProjectModal);
  document.getElementById('modal-cancel').addEventListener('click', closeProjectModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeProjectModal();
  });

  document.querySelectorAll('.image-upload-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.image-upload-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.image-tab-panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
    });
  });

  document.getElementById('project-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      pendingImage = await VridhiData.readImageFile(file);
      showPreview(pendingImage);
    } catch (err) {
      alert(err.message);
      e.target.value = '';
    }
  });

  document.getElementById('project-image-url').addEventListener('input', (e) => {
    const url = e.target.value.trim();
    if (url) {
      pendingImage = url;
      showPreview(url);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('project-title').value.trim();
    const category = document.getElementById('project-category').value;
    const year = document.getElementById('project-year').value.trim();
    const location = document.getElementById('project-location').value.trim();
    const description = document.getElementById('project-description').value.trim();

    let image = pendingImage;
    if (!image && editingId) {
      const existing = projects.find((p) => p.id === editingId);
      image = existing?.image;
    }
    if (!image) {
      alert('Please upload a photo or enter an image URL.');
      return;
    }

    const projectData = { title, category, year, location, description, image };

    try {
      if (editingId) {
        projects = projects.map((p) => (p.id === editingId ? { ...p, ...projectData } : p));
      } else {
        projects.push({ id: VridhiData.nextId(projects), ...projectData });
      }

      const result = await VridhiData.saveProjects(projects);
      renderProjectsList();
      closeProjectModal();
      showToast(result.message || (editingId ? 'Project updated' : 'Project added'), result.live ? 'success' : '');
    } catch (err) {
      alert(err.message);
    }
  });
}

function openProjectModal(project = null) {
  editingId = project?.id ?? null;
  pendingImage = project?.image ?? null;

  document.getElementById('modal-title').textContent = project ? 'Edit Project' : 'Add Project';
  document.getElementById('project-id').value = project?.id ?? '';
  document.getElementById('project-title').value = project?.title ?? '';
  document.getElementById('project-category').value = project?.category ?? 'Luxury Homes';
  document.getElementById('project-year').value = project?.year ?? new Date().getFullYear();
  document.getElementById('project-location').value = project?.location ?? '';
  document.getElementById('project-description').value = project?.description ?? '';
  document.getElementById('project-file').value = '';
  document.getElementById('project-image-url').value =
    project?.image && !project.image.startsWith('data:') ? project.image : '';

  if (project?.image) {
    showPreview(project.image);
  } else {
    document.getElementById('image-preview').classList.remove('show');
  }

  document.getElementById('project-modal').classList.add('active');
}

function closeProjectModal() {
  document.getElementById('project-modal').classList.remove('active');
  editingId = null;
  pendingImage = null;
  document.getElementById('project-form').reset();
  document.getElementById('image-preview').classList.remove('show');
}

function showPreview(src) {
  const preview = document.getElementById('image-preview');
  preview.src = src;
  preview.classList.add('show');
}

function initSettingsPanel() {
  document.getElementById('set-logo-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await VridhiData.readImageFile(file);
      document.getElementById('set-logo-image').value = dataUrl;
      showLogoPreview(dataUrl);
    } catch (err) {
      alert(err.message);
      e.target.value = '';
    }
  });

  document.getElementById('remove-logo-btn').addEventListener('click', () => {
    document.getElementById('set-logo-image').value = '';
    document.getElementById('set-logo-file').value = '';
    showLogoPreview('');
  });

  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const settings = {
      phone: form.phone.value.trim(),
      email: form.email.value.trim(),
      address: form.address.value.trim(),
      hours: form.hours.value.trim(),
      heroTagline: form.heroTagline.value.trim(),
      heroDescription: form.heroDescription.value.trim(),
      statProjects: form.statProjects.value.trim(),
      statYears: form.statYears.value.trim(),
      statClients: form.statClients.value.trim(),
      logoImage: form.logoImage.value,
      logoNamePrimary: form.logoNamePrimary.value.trim() || 'Vridhi',
      logoNameAccent: form.logoNameAccent.value.trim() || 'Infra',
      logoLetter: (form.logoLetter.value.trim() || 'V').charAt(0),
    };
    try {
      const result = await VridhiData.saveSettings(settings);
      showToast(result.message || 'Settings saved', result.live ? 'success' : '');
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById('reset-settings-btn').addEventListener('click', async () => {
    if (!confirm('Reset all site settings to default?')) return;
    try {
      const result = await VridhiData.clearSettings();
      loadSettingsForm();
      showToast(result.message || 'Settings reset', result.live ? 'success' : '');
    } catch (err) {
      alert(err.message);
    }
  });
}

function loadSettingsForm() {
  const s = VridhiData.getSettings();
  const form = document.getElementById('settings-form');
  form.phone.value = s.phone;
  form.email.value = s.email;
  form.address.value = s.address;
  form.hours.value = s.hours;
  form.heroTagline.value = s.heroTagline;
  form.heroDescription.value = s.heroDescription;
  form.statProjects.value = s.statProjects;
  form.statYears.value = s.statYears;
  form.statClients.value = s.statClients;
  form.logoNamePrimary.value = s.logoNamePrimary || 'Vridhi';
  form.logoNameAccent.value = s.logoNameAccent || 'Infra';
  form.logoLetter.value = s.logoLetter || 'V';
  form.logoImage.value = s.logoImage || '';
  showLogoPreview(s.logoImage || '');
}

function showLogoPreview(src) {
  const preview = document.getElementById('logo-settings-preview');
  const removeBtn = document.getElementById('remove-logo-btn');
  if (src) {
    preview.src = src;
    preview.classList.add('show');
    removeBtn.style.display = 'inline-flex';
  } else {
    preview.src = '';
    preview.classList.remove('show');
    removeBtn.style.display = 'none';
  }
}

function showToast(message, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast show' + (type ? ` toast--${type}` : '');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
