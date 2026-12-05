const projectId = localStorage.getItem('fall-cloud-project');
const whiteboard = document.getElementById('whiteboard');
const saveStatus = document.getElementById('save-status');
const connectionStatus = document.getElementById('connection-status');
const characterCount = document.getElementById('character-count');
const socket = typeof window.io === 'function' ? window.io() : null;
let saveTimer; let applyingRemoteUpdate = false;
function updateCount() { characterCount.textContent = `${whiteboard.value.length.toLocaleString()} character${whiteboard.value.length === 1 ? '' : 's'}`; }
function insertAtCursor(text) { const start = whiteboard.selectionStart; const end = whiteboard.selectionEnd; whiteboard.setRangeText(text, start, end, 'end'); whiteboard.dispatchEvent(new Event('input')); whiteboard.focus(); }
async function saveBoard() { if (!projectId) return; saveStatus.textContent = 'Saving…'; try { const response = await fetch(`/api/projects/${projectId}/whiteboard`, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ content:whiteboard.value }) }); if (!response.ok) throw new Error('Save failed'); saveStatus.textContent = 'Saved to MySQL'; } catch { saveStatus.textContent = 'Save failed — retrying'; connectionStatus.textContent = '● Offline — changes will retry'; connectionStatus.className = 'connection-status offline'; } }
function queueSave() { updateCount(); if (applyingRemoteUpdate) return; clearTimeout(saveTimer); saveTimer = setTimeout(saveBoard, 500); }
document.querySelectorAll('[data-insert]').forEach(button => button.addEventListener('click', () => insertAtCursor(button.dataset.insert)));
document.getElementById('focus-board')?.addEventListener('click', () => { document.body.classList.toggle('focus-mode'); whiteboard.focus(); });
document.getElementById('clear-board')?.addEventListener('click', () => { if (!whiteboard.value || confirm('Clear this shared whiteboard for everyone?')) { whiteboard.value = ''; queueSave(); whiteboard.focus(); } });
whiteboard?.addEventListener('input', queueSave);
if (socket && projectId) { socket.emit('joinProject', projectId); socket.on('connect', () => { connectionStatus.textContent = '● Live with your team'; connectionStatus.className = 'connection-status connected'; }); socket.on('disconnect', () => { connectionStatus.textContent = '● Offline — reconnecting'; connectionStatus.className = 'connection-status offline'; }); socket.on('whiteboardUpdate', content => { applyingRemoteUpdate = true; whiteboard.value = content || ''; updateCount(); applyingRemoteUpdate = false; }); }
fetch(`/api/projects/${projectId}/state`).then(response => response.json()).then(data => { if (whiteboard && !whiteboard.value) whiteboard.value = data.whiteboard || ''; updateCount(); }).catch(() => { connectionStatus.textContent = '● Could not load board'; connectionStatus.className = 'connection-status offline'; });
