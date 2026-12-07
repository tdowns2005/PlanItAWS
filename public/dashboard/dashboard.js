import { activeProject, state } from '../shared/state.js';
import {
  dateLabel,
  empty,
  eventRow,
  eventSort,
  escapeHtml,
  openTasks,
  pipelineProgress,
  taskRow
} from '../shared/helpers.js';

export function renderDashboard() {
  const progress = pipelineProgress();
  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };
  const setWidth = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.style.width = value;
  };

  setText('#dashboard-progress', `${progress}%`);
  setWidth('#dashboard-progress-bar', `${progress}%`);
  setText(
    '#dashboard-stage',
    `${state.tasks.filter(task => task.status === 'COMPLETE').length} of ${state.tasks.length} tasks complete`
  );
  setText('#open-task-count', String(openTasks().length));
  setText(
    '#event-count',
    String(state.events.filter(event =>
      new Date(`${event.date}T${event.time || '12:00'}`) >= new Date()
    ).length)
  );
  setText('#file-count', String(state.files.length));

  const dueThisWeek = openTasks().filter(task =>
    task.dueDate && task.dueDate <= '2026-10-07'
  ).length;
  setText('#overdue-count', `${dueThisWeek} due this week`);

  const tasks = document.querySelector('#dashboard-tasks');
  if (tasks) {
    tasks.innerHTML = state.tasks
      .slice()
      .sort((a, b) => (a.dueDate || 'z').localeCompare(b.dueDate || 'z'))
      .slice(0, 4)
      .map(taskRow)
      .join('') || empty('No tasks yet.');
  }

  const events = document.querySelector('#dashboard-events');
  if (events) {
    events.innerHTML = state.events
      .slice()
      .sort(eventSort)
      .slice(0, 4)
      .map(eventRow)
      .join('') || empty('No upcoming events.');
  }

  const preview = document.querySelector('#whiteboard-preview');
  if (preview && !preview.textContent) {
    preview.textContent = state.whiteboard || 'Your team whiteboard is ready for ideas.';
  }

  const date = document.querySelector('#dashboard-date');
  if (date) {
    date.textContent = new Date().toLocaleDateString(undefined, {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
    });
  }
  setText('#dashboard-today', dateLabel('2026-10-01', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  }));
}

export function initDashboard() {
  renderDashboard();
  const editButton = document.querySelector('#edit-project-button');
  editButton?.addEventListener('click', () => {
    const dialog = document.createElement('dialog');
    dialog.innerHTML = `<form method="dialog" class="project-edit-form"><div class="dialog-heading"><h2>Manage project</h2><button value="cancel" class="icon-button" aria-label="Close">×</button></div><label>Project name<input name="name" required maxlength="160" value="${escapeHtml(activeProject.name)}"></label><label>Description<textarea name="description" rows="3">${escapeHtml(activeProject.description || '')}</textarea></label><p class="muted" data-project-message role="status"></p><div class="dialog-actions"><button class="button button-danger" type="button" data-delete-project>Delete project</button><span></span><button value="cancel" class="button button-ghost">Cancel</button><button value="default" class="button button-primary">Save changes</button></div></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    form.addEventListener('submit', async event => { event.preventDefault(); const response = await fetch(`/api/projects/${activeProject.id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(Object.fromEntries(new FormData(form))) }); if (!response.ok) { form.querySelector('[data-project-message]').textContent = 'Could not save project.'; return; } dialog.close(); window.location.reload(); });
    dialog.querySelector('[data-delete-project]').addEventListener('click', async () => { if (!confirm(`Delete ${activeProject.name}? This cannot be undone.`)) return; const response = await fetch(`/api/projects/${activeProject.id}`, { method:'DELETE' }); if (!response.ok) { form.querySelector('[data-project-message]').textContent = 'Could not delete project.'; return; } const data = await response.json(); if (data.nextProjectId) localStorage.setItem('fall-cloud-project', data.nextProjectId); else localStorage.removeItem('fall-cloud-project'); window.location.href = '/'; });
    dialog.addEventListener('close', () => dialog.remove());
    dialog.showModal();
  });
  window.addEventListener('planner:statechange', renderDashboard);
}
