/**
 * Vridhi Infra - Main JavaScript
 */

document.addEventListener('DOMContentLoaded', async () => {
  initHeader();
  initMobileMenu();
  initSmoothScroll();
  initActiveNav();
  if (typeof VridhiData !== 'undefined') {
    await VridhiData.fetchSiteData();
  }
  applySiteSettings();
  initProjects();
  initContactForm();
});

/* ---- Apply admin-managed site settings ---- */
function applySiteSettings() {
  if (typeof VridhiData === 'undefined') return;
  const s = VridhiData.getSettings();

  const taglineEl = document.getElementById('hero-tagline');
  if (taglineEl && s.heroTagline) {
    const parts = s.heroTagline.split(',');
    if (parts.length >= 2) {
      taglineEl.innerHTML = `${parts[0].trim()} <span>${parts.slice(1).join(',').trim()}</span>`;
    } else {
      taglineEl.textContent = s.heroTagline;
    }
  }

  setText('hero-description', s.heroDescription);
  setText('stat-projects', s.statProjects);
  setText('stat-years', s.statYears);
  setText('stat-clients', s.statClients);
  setText('contact-address', s.address);
  setText('contact-phone', s.phone);
  setText('contact-email', s.email);
  setText('contact-hours', s.hours);
  setText('footer-email', s.email);
  setText('footer-phone', s.phone);
  setText('footer-address', s.address.split(',')[0] || s.address);
  applyLogoSettings(s);
}

function applyLogoSettings(s) {
  const primary = s.logoNamePrimary || 'Vridhi';
  const accent = s.logoNameAccent || 'Infra';
  const letter = (s.logoLetter || 'V').charAt(0);
  const image = s.logoImage || '';

  ['header', 'footer'].forEach((prefix) => {
    const textEl = document.getElementById(`${prefix}-logo-text`);
    if (textEl) {
      textEl.innerHTML = `${escapeHtml(primary)} <span>${escapeHtml(accent)}</span>`;
    }
    renderLogoMark(`${prefix}-logo-mark`, image, letter);
  });
}

function renderLogoMark(elementId, image, letter) {
  const markEl = document.getElementById(elementId);
  if (!markEl) return;

  if (image) {
    markEl.innerHTML = `<img src="${image}" alt="Site logo">`;
  } else {
    markEl.textContent = letter;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el && value) el.textContent = value;
}

/* ---- Header scroll effect ---- */
function initHeader() {
  const header = document.querySelector('.header');
  if (!header) return;

  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 50);
  });
}

/* ---- Mobile menu ---- */
function initMobileMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    nav.classList.toggle('open');
    toggle.classList.toggle('active');
  });

  nav.querySelectorAll('.nav__link').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.classList.remove('active');
    });
  });
}

/* ---- Smooth scroll ---- */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

/* ---- Active nav on scroll ---- */
function initActiveNav() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav__link');

  window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach((section) => {
      const top = section.offsetTop - 100;
      if (window.scrollY >= top) {
        current = section.getAttribute('id');
      }
    });

    navLinks.forEach((link) => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${current}`) {
        link.classList.add('active');
      }
    });
  });
}

/* ---- Projects gallery ---- */
let allProjects = [];
let activeFilter = 'All';

async function initProjects() {
  const grid = document.getElementById('projects-grid');
  const filters = document.getElementById('projects-filters');
  if (!grid) return;

  if (typeof VridhiData !== 'undefined') {
    await VridhiData.fetchSiteData();
    allProjects = await VridhiData.loadProjects();
  } else {
    try {
      const response = await fetch('data/projects.json');
      allProjects = await response.json();
    } catch {
      allProjects = [];
    }
  }

  if (!Array.isArray(allProjects)) {
    allProjects = [];
  }

  const categories = ['All', ...new Set(allProjects.map((p) => p.category))];

  if (filters) {
    filters.style.display = allProjects.length ? '' : 'none';
    filters.innerHTML = categories
      .map(
        (cat) =>
          `<button class="filter-btn ${cat === 'All' ? 'active' : ''}" data-filter="${cat}">${cat}</button>`
      )
      .join('');

    filters.addEventListener('click', (e) => {
      if (!e.target.classList.contains('filter-btn')) return;
      filters.querySelectorAll('.filter-btn').forEach((btn) => btn.classList.remove('active'));
      e.target.classList.add('active');
      activeFilter = e.target.dataset.filter;
      renderProjects();
    });
  }

  renderProjects();
  initLightbox();
}

function renderProjects() {
  const grid = document.getElementById('projects-grid');
  const filtered =
    activeFilter === 'All'
      ? allProjects
      : allProjects.filter((p) => p.category === activeFilter);

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="projects-empty" style="grid-column: 1 / -1; text-align: center; padding: 48px 24px; color: var(--color-text-light);">
        <p>No projects yet. Check back soon!</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (project) => `
    <article class="project-card" data-id="${project.id}">
      <div class="project-card__image">
        <img src="${project.image}" alt="${project.title}" loading="lazy">
        <span class="project-card__category">${project.category}</span>
      </div>
      <div class="project-card__body">
        <h3 class="project-card__title">${project.title}</h3>
        <p class="project-card__meta">${project.location} · ${project.year}</p>
        <p class="project-card__desc">${project.description}</p>
      </div>
    </article>
  `
    )
    .join('');

  grid.querySelectorAll('.project-card').forEach((card) => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.id, 10);
      const project = allProjects.find((p) => p.id === id);
      if (project) openLightbox(project);
    });
  });
}

function initLightbox() {
  const lightbox = document.getElementById('lightbox');
  if (!lightbox) return;

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target.classList.contains('lightbox__close')) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });
}

function openLightbox(project) {
  const lightbox = document.getElementById('lightbox');
  lightbox.querySelector('.lightbox__image').src = project.image;
  lightbox.querySelector('.lightbox__image').alt = project.title;
  lightbox.querySelector('.lightbox__category').textContent = project.category;
  lightbox.querySelector('.lightbox__title').textContent = project.title;
  lightbox.querySelector('.lightbox__meta').textContent = `${project.location} · ${project.year}`;
  lightbox.querySelector('.lightbox__desc').textContent = project.description;
  lightbox.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  const lightbox = document.getElementById('lightbox');
  lightbox.classList.remove('active');
  document.body.style.overflow = '';
}

/* ---- Contact form ---- */
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const success = document.getElementById('form-success');
    success.classList.add('show');
    form.reset();
    setTimeout(() => success.classList.remove('show'), 5000);
  });
}
