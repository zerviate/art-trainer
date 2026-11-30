// Applies a saved light/dark choice before first paint, so the page doesn't
// flash the other theme. Loaded as a file (not inline) so the CSP allows it.
// The key must match THEME_KEY in src/lib/preferences.js.
try {
	var theme = localStorage.getItem('art-trainer:theme');
	if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
} catch (e) {
	// Storage blocked: follow the system setting.
}
