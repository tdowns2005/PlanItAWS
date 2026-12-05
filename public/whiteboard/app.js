const projectId = localStorage.getItem('fall-cloud-project');
const whiteboard = document.getElementById('whiteboard');
const saveStatus = document.getElementById('save-status');
const saveDetail = document.getElementById('save-detail');
const connectionStatus = document.getElementById('connection-status');
const wordCount = document.getElementById('word-count');
const lineCount = document.getElementById('line-count');
const characterCount = document.getElementById('character-count');
const socket = typeof window.io === 'function' ? window.io() : null;
let saveTimer;
let applyingRemoteUpdate = false;

function updateCount() {
  const value = whiteboard.value;
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const lines = value ? value.split('\n').length : 0;
  wordCount.textContent = `${words.toLocaleString()} word${words === 1 ? '' : 's'}`;
  lineCount.textContent = `${lines.toLocaleString()} line${lines === 1 ? '' : 's'}`;
  characterCount.textContent = `${value.length.toLocaleString()} character${value.length === 1 ? '' : 's'}`;
}

function markUnsaved() {
  if (saveStatus) saveStatus.textContent = 'Unsaved changes';
  if (saveDetail) saveDetail.textContent = 'Saving soon…';
}

function insertAtCursor(text) {
  const start = whiteboard.selectionStart;
  const end = whiteboard.selectionEnd;
  whiteboard.setRangeText(text, start, end, 'end');
  whiteboard.dispatchEvent(new Event('input'));
  whiteboard.focus();
}

function prefixSelectedLines(prefix) {
  const start = whiteboard.selectionStart;
  const end = whiteboard.selectionEnd;
  const lineStart = whiteboard.value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const nextBreak = whiteboard.value.indexOf('\n', end);
  const lineEnd = nextBreak === -1 ? whiteboard.value.length : nextBreak;
  const selected = whiteboard.value.slice(lineStart, lineEnd);
  const replacement = selected.split('\n').map(line => line.startsWith(prefix) ? line : prefix + line).join('\n');
  whiteboard.setRangeText(replacement, lineStart, lineEnd, 'select');
  whiteboard.dispatchEvent(new Event('input'));
  whiteboard.focus();
}

async function saveBoard() {
  if (!projectId) return;
  if (saveStatus) saveStatus.textContent = 'Saving…';
  if (saveDetail) saveDetail.textContent = 'Saving changes…';
  try {
    const response = await fetch(`/api/projects/${projectId}/whiteboard`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: whiteboard.value }) });
    if (!response.ok) throw new Error('Save failed');
    if (saveStatus) saveStatus.textContent = 'Saved to MySQL';
    if (saveDetail) saveDetail.textContent = `Saved ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  } catch {
    if (saveStatus) saveStatus.textContent = 'Save failed — retrying';
    if (saveDetail) saveDetail.textContent = 'Could not save';
    connectionStatus.textContent = '● Offline — changes will retry';
    connectionStatus.className = 'connection-status offline';
  }
}

function queueSave() {
  updateCount();
  if (applyingRemoteUpdate) return;
  markUnsaved();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveBoard, 700);
}

document.querySelectorAll('[data-prefix]').forEach(button => button.addEventListener('click', () => prefixSelectedLines(button.dataset.prefix)));
document.getElementById('insert-divider')?.addEventListener('click', () => insertAtCursor('\n────────────\n'));
document.getElementById('insert-timestamp')?.addEventListener('click', () => insertAtCursor(`[${new Date().toLocaleString()}] `));
document.getElementById('insert-template')?.addEventListener('click', () => insertAtCursor('\n## Project goal\n\n## Decisions\n\n## Open questions\n\n## Next steps\n☐ '));
document.getElementById('copy-board')?.addEventListener('click', async event => {
  const button = event.currentTarget;
  try { await navigator.clipboard.writeText(whiteboard.value); button.textContent = 'Copied'; setTimeout(() => { button.textContent = 'Copy'; }, 1200); } catch { button.textContent = 'Copy failed'; setTimeout(() => { button.textContent = 'Copy'; }, 1200); }
});
document.getElementById('download-board')?.addEventListener('click', () => {
  const blob = new Blob([whiteboard.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = 'planit-whiteboard.txt'; link.click();
  URL.revokeObjectURL(url);
});
document.getElementById('focus-board')?.addEventListener('click', event => { document.body.classList.toggle('focus-mode'); event.currentTarget.textContent = document.body.classList.contains('focus-mode') ? 'Exit focus' : 'Focus mode'; whiteboard.focus(); });
document.getElementById('clear-board')?.addEventListener('click', () => { if (!whiteboard.value || confirm('Clear this shared whiteboard for everyone?')) { whiteboard.value = ''; queueSave(); whiteboard.focus(); } });
whiteboard?.addEventListener('input', queueSave);
whiteboard?.addEventListener('keydown', event => { if (event.key === 'Tab') { event.preventDefault(); insertAtCursor('  '); } if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); clearTimeout(saveTimer); saveBoard(); } });

if (socket && projectId) {
  socket.emit('joinProject', projectId);
  socket.on('connect', () => { connectionStatus.textContent = '● Live with your team'; connectionStatus.className = 'connection-status connected'; });
  socket.on('disconnect', () => { connectionStatus.textContent = '● Offline — reconnecting'; connectionStatus.className = 'connection-status offline'; });
  socket.on('whiteboardUpdate', content => { applyingRemoteUpdate = true; whiteboard.value = content || ''; updateCount(); applyingRemoteUpdate = false; });
}

fetch(`/api/projects/${projectId}/state`).then(response => response.json()).then(data => { if (whiteboard && !whiteboard.value) whiteboard.value = data.whiteboard || ''; updateCount(); }).catch(() => { connectionStatus.textContent = '● Could not load board'; connectionStatus.className = 'connection-status offline'; });
