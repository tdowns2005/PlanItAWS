import { escapeHtml, pipelineProgress } from '../shared/helpers.js';
import { activeProject, state } from '../shared/state.js';

const stagesEl = document.querySelector('#pipeline-stages');
const dialog = document.querySelector('#stage-dialog');
const form = document.querySelector('#stage-form');
const prerequisites = document.querySelector('#stage-prerequisites');

function stageStatus(stage) {
  if (stage.blocked) return { className: 'blocked', icon: '🔒', label: 'Blocked' };
  if (stage.isComplete) return { className: 'done', icon: '✓', label: 'Complete' };
  return { className: 'current', icon: String(stage.order || 1), label: 'In progress' };
}

function renderProgress() {
  const progress = pipelineProgress();
  document.querySelector('#pipeline-percent').textContent = `${progress}%`;
  document.querySelector('#pipeline-bar').style.width = `${progress}%`;
}

function render() {
  renderProgress();
  if (!state.stages.length) {
    stagesEl.innerHTML = '<p class="muted">No phases yet. Add the first phase to define the project workflow.</p>';
    return;
  }
  stagesEl.innerHTML = state.stages.map(stage => {
    const status = stageStatus(stage);
    const names = (stage.prerequisiteIds || [])
      .map(id => state.stages.find(item => item.id === id)?.name)
      .filter(Boolean);
    return `<article class="stage-card ${status.className}">
      <div class="stage-marker"><i>${status.icon}</i><span>${status.label}</span></div>
      <h3>${escapeHtml(stage.name)}</h3>
      <small>${stage.completedTaskCount || 0} of ${stage.taskCount || 0} tasks complete</small>
      ${names.length ? `<p class="stage-prerequisites">Requires: ${names.map(escapeHtml).join(', ')}</p>` : ''}
      <div class="stage-actions"><button class="button button-ghost" type="button" data-edit-stage="${escapeHtml(stage.id)}">Edit phase</button></div>
    </article>`;
  }).join('');
}

function populatePrerequisites(currentId = '') {
  prerequisites.innerHTML = state.stages
    .filter(stage => stage.id !== currentId)
    .map(stage => `<option value="${escapeHtml(stage.id)}">${escapeHtml(stage.name)}</option>`)
    .join('');
}

function openStageDialog(stage = null) {
  form.reset();
  form.dataset.stageId = stage?.id || '';
  dialog.querySelector('h2').textContent = stage ? 'Edit project phase' : 'Add project phase';
  form.querySelector('[value="default"]').textContent = stage ? 'Save phase' : 'Add phase';
  populatePrerequisites(stage?.id || '');
  form.elements.name.value = stage?.name || '';
  for (const option of prerequisites.options) option.selected = Boolean(stage?.prerequisiteIds?.includes(option.value));
  dialog.showModal();
}

form?.addEventListener('submit', async event => {
  event.preventDefault();
  const stageId = form.dataset.stageId;
  const payload = { name: form.elements.name.value.trim(), prerequisiteIds: [...prerequisites.selectedOptions].map(option => option.value) };
  const url = stageId ? `/api/projects/${activeProject.id}/stages/${stageId}` : `/api/projects/${activeProject.id}/stages`;
  const response = await fetch(url, { method: stageId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const data = await response.json();
  if (!response.ok) return window.alert(data.error || 'Could not save phase');
  if (stageId) state.stages = state.stages.map(stage => stage.id === stageId ? { ...stage, ...data } : stage);
  else state.stages.push(data);
  dialog.close();
  render();
  window.dispatchEvent(new Event('planner:statechange'));
});

document.querySelector('[data-action="new-stage"]')?.addEventListener('click', () => openStageDialog());
stagesEl?.addEventListener('click', event => {
  const button = event.target.closest('[data-edit-stage]');
  if (button) openStageDialog(state.stages.find(stage => stage.id === button.dataset.editStage));
});
window.addEventListener('planner:statechange', render);

export function initPipeline() { render(); }
