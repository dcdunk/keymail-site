// Download buttons link to the latest release page. On click, go straight to that release's zip;
// if GitHub's API doesn't answer (it allows 60 requests an hour per visitor), the plain link still works.
document.querySelectorAll('a.btn[href$="/keymail-app/releases/latest"]').forEach(a => a.addEventListener('click', async e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  let url = a.href;
  try {
    const r = await fetch('https://api.github.com/repos/dcdunk/keymail-app/releases/latest', { signal: AbortSignal.timeout(4000) });
    if (r.ok) url = (await r.json()).assets.find(x => /^Keymail-[\d.]+\.zip$/.test(x.name))?.browser_download_url || url;
  } catch {}
  location.href = url;
}));
