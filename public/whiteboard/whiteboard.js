import { state, activeProject } from '../shared/state.js';

export async function initWhiteboardPreview() {
  const preview = document.querySelector('#whiteboard-preview');
  if (!preview) return;

  try {
    preview.textContent = state.whiteboard || 'Your team whiteboard is ready for ideas.';
    if (typeof window.io !== 'function') return;
    const socket = window.io(); socket.emit('joinProject', activeProject.id);
    socket.on('whiteboardUpdate', content => {
      preview.textContent = content || 'Your team whiteboard is ready for ideas.';
    });
  } catch (error) {
    preview.textContent = 'Shared whiteboard is unavailable. Start the Fall Cloud server to reconnect.';
    console.error(error);
  }
}
