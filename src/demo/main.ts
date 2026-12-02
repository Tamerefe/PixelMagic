// Dev-only: runs the real content script on a mock article page so decorations
// can be tested without loading the extension. Not shipped in the extension.
import '../content/index';
import { THEMES } from '../data/themes';
import { loadSettings, saveSettings } from '../lib/storage';

const select = document.getElementById('theme') as HTMLSelectElement;
select.innerHTML = `<option value="">Automatic</option>` + THEMES.map((t) => `<option value="${t.id}">${t.name.en}</option>`).join('');
loadSettings().then((s) => (select.value = s.pinnedThemeId ?? ''));
select.addEventListener('change', async () => {
  const s = await loadSettings();
  await saveSettings({ ...s, pinnedThemeId: select.value || null, enabled: true });
});
