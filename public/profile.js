const form = document.querySelector('#profile-form');
const message = document.querySelector('#profile-message');

async function loadProfile() {
  const response = await fetch('/api/profile');
  if (!response.ok) return;
  const profile = await response.json();
  for (const [name, value] of Object.entries(profile)) {
    const field = form?.elements.namedItem(name);
    if (field && name !== 'email') field.value = value || '';
  }
  const email = document.querySelector('#profile-email');
  if (email) email.value = profile.email || '';
}

form?.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const response = await fetch('/api/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not save profile');
    message.textContent = 'Profile saved.';
  } catch (error) { message.textContent = error.message; }
  submit.disabled = false;
});

await loadProfile();
