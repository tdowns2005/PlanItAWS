export const STORAGE_KEY = 'fall-cloud-project';
export const STATUSES = ['TO-DO', 'IN-PROGRESS', 'COMPLETE'];
export const STATUS_LABELS = { 'TO-DO': 'To-do', 'IN-PROGRESS': 'In progress', COMPLETE: 'Complete' };
export let state = { stages: [], tasks: [], events: [], files: [], whiteboard: '' };
export let activeProject = null;
export async function loadRemoteState() { const projects = await fetch('/api/projects').then(r => r.json()); if (!projects.length) { const created = await fetch('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'My first project', description: 'Start planning here.' }) }).then(r => r.json()); projects.push(created); } const saved = localStorage.getItem(STORAGE_KEY); activeProject = projects.find(p => String(p.id) === saved) || projects[0]; localStorage.setItem(STORAGE_KEY, activeProject.id); state = await fetch(`/api/projects/${activeProject.id}/state`).then(r => r.json()); window.dispatchEvent(new Event('planner:statechange')); return state; }
export async function saveState() { if (!activeProject) return; await fetch(`/api/projects/${activeProject.id}/whiteboard`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: state.whiteboard }) }); const status = document.querySelector('#save-status'); if (status) status.textContent = 'Saved to MySQL'; window.dispatchEvent(new Event('planner:statechange')); }
export async function resetState() { state = { ...state, tasks: [], events: [], files: [], whiteboard: '' }; await saveState(); }
export function createId(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }
