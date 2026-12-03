// GitHub Actions の schedule 起動（予備の安全網）が発行してよい時間帯。
// 本命は Cloudflare Workers Cron からの workflow_dispatch（5:17 / 11:47 JST）。
// GitHub の schedule は数時間〜20時間遅れて起動することがあり、日付が変わった後に走ると
// 本命より先にその日の号を出してしまう（2026-12-02〜03 に朝刊 1:06 JST、昼刊 10:09 JST の発行が発生）。
// 窓は予備cron（朝刊 5:17・7:47、昼刊 11:47・13:17 JST）を含む幅にしている。
export const SCHEDULE_WINDOWS_JST = {
  morning: { start: '05:00', end: '09:00' },
  midday: { start: '11:30', end: '15:00' },
};

function jstHhmm(now) {
  const jst = new Date(now.getTime() + 9 * 3600 * 1000);
  return jst.toISOString().slice(11, 16);
}

// schedule 起動以外（workflow_dispatch・手動・ローカル）は常に許可する。
export function scheduleWindowCheck(edition, now = new Date(), eventName = process.env.GITHUB_EVENT_NAME) {
  if (eventName !== 'schedule') return { allowed: true };
  const win = SCHEDULE_WINDOWS_JST[edition];
  if (!win) return { allowed: true };
  const hhmm = jstHhmm(now);
  const allowed = hhmm >= win.start && hhmm < win.end;
  return { allowed, hhmm, window: win };
}
