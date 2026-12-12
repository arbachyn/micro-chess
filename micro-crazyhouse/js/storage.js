/* localStorage that never throws (private mode, blocked storage). Keys keep their original names. */
export const KEYS = {
  muted: 'micro-mute',
  rulesSeen: 'micro-crazyhouse-rules-seen',
  settingsSeen: 'micro-crazyhouse-settings-seen',
};

export const store = {
  get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* ignore */ } },
};
