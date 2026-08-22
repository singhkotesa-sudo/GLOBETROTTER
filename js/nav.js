/* ============================================
   GLOBETROTTER — NAVIGATION / AUTH GUARD
   Runs on every page. Reads body[data-page] and
   body[data-auth] to decide what to render/guard.
   ============================================ */

const NAV_LINKS = [
  { page: 'dashboard', label: 'Dashboard', href: 'dashboard.html' },
  { page: 'my-trips', label: 'My Trips', href: 'my-trips.html' },
  { page: 'create-trip', label: 'Plan New Trip', href: 'create-trip.html' }
];

function buildHeader(currentPage, user) {
  const header = document.getElementById('site-header');
  if (!header) return;

  const linksHtml = NAV_LINKS.map(link => {
    const activeClass = link.page === currentPage ? ' is-active' : '';
    return `<a class="nav-link${activeClass}" href="${link.href}">${link.label}</a>`;
  }).join('');

  header.innerHTML = `
    <div class="container">
      <a class="brand" href="dashboard.html">
        <span class="brand-mark">GT</span>
        <span>Globetrotter</span>
      </a>
      <nav class="main-nav" id="main-nav">
        ${linksHtml}
      </nav>
      <div class="nav-user">
        <div class="user-chip">
          <span class="user-avatar">${escapeHtml(initials(user.name))}</span>
          <span class="chip-text">${escapeHtml(user.name)}</span>
        </div>
        <button class="btn btn-outline btn-sm btn-nav-logout" id="logout-btn" type="button">Log out</button>
        <button class="nav-toggle" id="nav-toggle" type="button" aria-label="Toggle menu" aria-expanded="false">&#9776;</button>
      </div>
    </div>
  `;

  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('main-nav');
  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    UserStore.logout();
    window.location.href = 'index.html';
  });
}

function buildFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;
  footer.innerHTML = `
    <div class="container">
      &copy; ${new Date().getFullYear()} Globetrotter &mdash; plan every stop, know every cost.
    </div>
  `;
}

function ensureConfirmModal() {
  if (document.getElementById('confirm-modal')) return;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'confirm-modal';
  overlay.innerHTML = `
    <div class="modal">
      <h3 id="confirm-modal-title">Are you sure?</h3>
      <p id="confirm-modal-message"></p>
      <div class="modal-actions">
        <button class="btn btn-ghost" id="confirm-modal-cancel" type="button">Cancel</button>
        <button class="btn btn-danger" id="confirm-modal-confirm" type="button">Confirm</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

document.addEventListener('DOMContentLoaded', async () => {
  const authRequired = document.body.dataset.auth === 'required';
  const currentPage = document.body.dataset.page || '';
  let user = UserStore.getCurrent();

  if (authRequired && !user) {
    if (UserStore.getToken()) {
      try {
        user = await UserStore.syncCurrentUser();
      } catch (err) {
        UserStore.logout();
        window.location.href = 'index.html';
        return;
      }
    } else {
      window.location.href = 'index.html';
      return;
    }
  }

  if (user) {
    buildHeader(currentPage, user);
  }
  buildFooter();
  ensureConfirmModal();

  if (!authRequired && user && (currentPage === 'login' || currentPage === 'signup')) {
    window.location.href = 'dashboard.html';
  }
});
