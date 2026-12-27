// Set the theme before first paint so dark mode never flashes white. A file, not inline: the site's
// Content-Security-Policy (vercel.json) runs no inline scripts.
try {
  var m = localStorage.getItem('a4.theme') || 'system';
  var d = m === 'dark' || (m === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = d ? 'dark' : 'light';
} catch (e) {}
