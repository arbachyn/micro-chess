import { $ } from './dom.js';
import { isMuted, toggleMute } from '../audio/sound.js';

function refreshMuteButton() {
  const muted = isMuted(), btn = $('#muteBtn');
  btn.title = muted ? 'Turn sound on' : 'Mute sound';
  btn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute sound');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17V5l11-2v12M9 8l11-2"/><circle cx="6" cy="18" r="3" fill="currentColor" stroke="none"/><circle cx="17" cy="15" r="3" fill="currentColor" stroke="none"/>' + (muted ? '<path d="M4 21 21 4"/>' : '') + '</svg>';
}

export function initMuteButton() {
  $('#muteBtn').onclick = () => { toggleMute(); refreshMuteButton(); };
  refreshMuteButton();
}
