const loginPage = document.body.dataset.authPage === "login";

function redirectToLogin() {
  const returnTo = `${window.location.pathname}${window.location.search}`;
  window.location.replace(`/login.html?returnTo=${encodeURIComponent(returnTo)}`);
}

export let currentUser = null;
function applyTheme() {
  const theme = localStorage.getItem('fall-cloud-theme') || 'light';
  document.body.classList.toggle('theme-dark', theme === 'dark');
  const button = document.querySelector('#theme-toggle');
  if (button) { button.textContent = theme === 'dark' ? '☀ Light' : '☾ Dark'; button.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`); }
}

function setupThemeToggle() {
  const target = document.querySelector('#theme-control') || ((document.body.dataset.settingsPage || document.body.dataset.homePage || document.body.dataset.friendsPage) ? document.querySelector('.topbar-actions') : null);
  if (!target || document.querySelector('#theme-toggle')) return;
  const button = document.createElement('button'); button.id = 'theme-toggle'; button.className = 'button button-ghost theme-toggle'; button.type = 'button';
  button.addEventListener('click', () => { const next = document.body.classList.contains('theme-dark') ? 'light' : 'dark'; localStorage.setItem('fall-cloud-theme', next); applyTheme(); });
  target.append(button); applyTheme();
}
function setupSettingsLink() {
  const nav = document.querySelector('.nav');
  if (nav && !document.querySelector('#settings-link')) { const link = document.createElement('a'); link.id = 'settings-link'; link.className = 'nav-link'; link.href = '/settings.html'; link.textContent = '⚙ Settings'; nav.append(link); }
  if (!nav && !document.body.dataset.homePage && !document.body.dataset.settingsPage) { const actions = document.querySelector('.topbar-actions'); if (actions && !document.querySelector('#settings-link')) { const link = document.createElement('a'); link.id = 'settings-link'; link.className = 'button button-ghost'; link.href = '/settings.html'; link.textContent = 'Settings'; actions.prepend(link); } }
}
function setupFriendsLink() {
  const nav = document.querySelector('.nav');
  if (nav && !document.querySelector('#friends-link')) { const link = document.createElement('a'); link.id = 'friends-link'; link.className = 'nav-link'; link.href = '/friends.html'; link.textContent = '♧ Friends'; nav.append(link); }
  if (!nav && (document.body.dataset.settingsPage || document.body.dataset.homePage)) { const actions = document.querySelector('.topbar-actions'); if (actions && !document.querySelector('#friends-link')) { const link = document.createElement('a'); link.id = 'friends-link'; link.className = 'button button-ghost'; link.href = '/friends.html'; link.textContent = 'Friends'; actions.prepend(link); } }
}
function setupSignOut() {
  let button = document.querySelector('#signout-button');
  if (!button && document.body.dataset.homePage) { button = document.createElement('button'); button.id = 'signout-button'; button.className = 'button button-ghost'; button.type = 'button'; button.textContent = 'Sign out'; document.querySelector('.topbar-actions')?.append(button); }
  if (!button) return;
  button.addEventListener('click', async () => { button.disabled = true; await fetch('/api/auth/logout', { method: 'POST' }); window.location.replace('/login.html'); });
}
function updateProfile(user) {
  const name = user.displayName || user.email || "Team member";
  const initials = name.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase();
  document.querySelectorAll(".avatar").forEach(element => {
    element.textContent = initials;
    element.title = `${name} (${user.email || ""})`;
  });
  const footerDetails = document.querySelector(".sidebar-footer div");
  if (footerDetails) footerDetails.innerHTML = `<strong>${name}</strong><small>${user.email || "Signed in"}</small>`;

  const actions = document.querySelector(".topbar-actions");
  applyTheme();
  setupThemeToggle(); setupSettingsLink(); setupFriendsLink(); setupSignOut();
}

async function setupProjects() {
  const actions = document.querySelector('.topbar-actions');
  if (!actions || document.querySelector('#project-switcher')) return;
  const projects = await fetch('/api/projects').then(r => r.json());
  const select = document.createElement('select'); select.id = 'project-switcher'; select.title = 'Active project';
  projects.forEach(project => { const option = new Option(project.name, project.id); select.add(option); });
  const saved = localStorage.getItem('fall-cloud-project'); if (saved) select.value = saved;
  select.addEventListener('change', () => { localStorage.setItem('fall-cloud-project', select.value); window.location.reload(); });
  const create = document.createElement('button'); create.id = 'create-project-button'; create.className = 'button button-ghost'; create.textContent = '+ Project'; create.type = 'button';
  create.addEventListener('click', () => {
    let dialog = document.querySelector('#project-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.id = 'project-dialog';
      dialog.innerHTML = `<form method="dialog" id="project-form"><div class="dialog-heading"><h2>New project</h2><button value="cancel" class="icon-button" aria-label="Close">×</button></div><label>Project name<input name="name" required maxlength="160" placeholder="e.g. Website launch"></label><label>Description<textarea name="description" rows="3" placeholder="What is this project about?"></textarea></label><label>Project type<select name="projectType"><option value="private">Private — only me</option><option value="shared">Shared — selected people</option><option value="organizational">Organizational — a group</option></select></label><p id="project-form-message" class="muted" role="status"></p><div class="dialog-actions"><button value="cancel" class="button button-ghost">Cancel</button><button type="submit" class="button button-primary">Create project</button></div></form>`;
      document.body.append(dialog);
      dialog.querySelector('form').addEventListener('submit', async event => {
        event.preventDefault(); const form = event.currentTarget; const message = dialog.querySelector('#project-form-message'); const submit = form.querySelector('[type="submit"]'); submit.disabled = true; message.textContent = 'Creating project…';
        try { const response = await fetch('/api/projects', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(Object.fromEntries(new FormData(form))) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Could not create project'); localStorage.setItem('fall-cloud-project', data.id); dialog.close(); window.location.reload(); } catch (error) { message.textContent = error.message; submit.disabled = false; }
      });
    }
    dialog.querySelector('form').reset(); dialog.showModal(); dialog.querySelector('input[name="name"]').focus();
  });
  if (document.body.dataset.homePage) { create.hidden = true; create.style.display = 'none'; document.body.append(create); } else { actions.prepend(create, select); }
}

async function handleLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const message = document.querySelector("#auth-message");
  if (button) button.disabled = true;
  if (message) message.textContent = "Signing in…";
  try {
    const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    const data = await response.json(); if (!response.ok) throw new Error(data.error);
    window.location.replace(new URLSearchParams(window.location.search).get('returnTo') || '/');
  } catch (error) {
    if (message) message.textContent = error.message || "We could not sign you in. Please try again.";
    if (button) button.disabled = false;
  }
}

export const ready = (async () => {
  if (loginPage) { applyTheme(); document.querySelector('#login-form')?.addEventListener('submit', handleLogin); document.querySelector('#register-form')?.addEventListener('submit', async event => { event.preventDefault(); const form = event.currentTarget; const message = document.querySelector('#auth-message'); const response = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) }); const data = await response.json(); if (!response.ok) { message.textContent = data.error; return; } window.location.replace('/'); }); document.documentElement.classList.add('auth-ready'); return null; }
  const response = await fetch('/api/auth/me'); if (!response.ok) { redirectToLogin(); return null; } const data = await response.json(); currentUser = data.user; updateProfile(currentUser); await setupProjects(); document.documentElement.classList.add('auth-ready'); return currentUser;
})();
