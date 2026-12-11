/* TimeBill business module: local time tracking + invoice draft builder.
   Flow: track time per project/client (timer or manual entry) → hourly/fixed rate →
   per-project hours and billable total → hand off to invoice tool or export CSV.
   AI (optional) suggests a rate from a short scope note. v1 does not create invoices.
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }.
   Manual and AI limits are soft (localStorage, resettable by clearing storage). */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'timebill',
  title: 'Time',
  order: 70,
  async init(ctx) {
    const api = makeTimeBill(ctx.config, ctx);
    ctx.timebill = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

export function makeTimeBill(config, ctx) {
  const cfg = config || {};
  const manualLimit = makeLimit({ prefix: cfg.limitPrefix || 'timebill_manual_', max: cfg.manualMax || 3 });
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'timebill_ai_', max: 20 });

  const RATE_PROMPT = 'You are a freelance pricing advisor. Given a short project scope note, suggest an hourly rate in USD. Respond with JSON only: {"rate": 65, "reason": "one line"}. JSON only.';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function nowIso() { return new Date().toISOString(); }
  function round2(n) { return Math.round(Number(n) * 100) / 100; }

  function mockRate() { return { rate: 65, reason: 'Based on scope and a mid-market rate for this kind of work.' }; }

  async function list() {
    const rows = await ctx.db.getAll('time_entries');
    return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  async function projectNames() {
    const rows = await ctx.db.getAll('time_entries');
    return [...new Set(rows.map((r) => r.project).filter(Boolean))];
  }

  async function addEntry(rec) {
    const project = String(rec.project || '').trim();
    if (!project) return { ok: false, error: 'Enter a project name.' };
    const hours = Number(rec.hours);
    if (!isFinite(hours) || hours <= 0) return { ok: false, error: 'Enter hours greater than zero.' };
    const existing = await projectNames();
    if (!existing.includes(project)) {
      if (!ctx.pro.isPro() && !manualLimit.canUse()) {
        return { ok: false, error: 'New-project limit reached for this month (up to ' + manualLimit.max + '). Pro removes the limit.' };
      }
      manualLimit.recordUsage();
    }
    const rate = Number(rec.rate) || 0;
    const amount = round2(hours * rate);
    const row = Object.assign({
      project, client: rec.client || '', date: rec.date || new Date().toISOString().slice(0, 10),
      hours: round2(hours), rate, amount, note: rec.note || '',
      source: 'manual', createdAt: nowIso(), updatedAt: nowIso()
    });
    const id = await ctx.db.add('time_entries', row);
    return { ok: true, id };
  }

  async function remove(id) { return ctx.db.remove('time_entries', id); }

  async function suggestRate(scope, opts) {
    opts = opts || {};
    if (!ctx.pro.isPro() && !aiLimit.canUse()) {
      return { ok: false, error: 'AI rate-suggestion limit reached for this month (up to ' + aiLimit.max + '). Pro removes the limit.' };
    }
    if (opts.mock) {
      aiLimit.recordUsage();
      return { ok: true, data: mockRate() };
    }
    const key = (ctx.settings && ctx.settings.getKey()) || '';
    const inputText = RATE_PROMPT + '\n\nScope note:\n' + (scope || '');
    const r = await ctx.gemini.extract(inputText, { apiKey: key, provider: 'gemini' });
    if (!r.ok) return r;
    const data = r.data || {};
    const rate = Number(data.rate);
    if (!isFinite(rate) || rate <= 0) return { ok: false, error: 'Suggestion did not return a valid rate. Try again.' };
    aiLimit.recordUsage();
    return { ok: true, data: { rate: round2(rate), reason: data.reason || '' } };
  }

  async function summary() {
    const rows = await ctx.db.getAll('time_entries');
    const map = {};
    for (const r of rows) {
      const k = r.project || 'Other';
      map[k] = map[k] || { project: k, client: r.client || '', hours: 0, rate: 0, amount: 0 };
      map[k].hours += Number(r.hours) || 0;
      map[k].rate = Number(r.rate) || map[k].rate;
      map[k].amount += Number(r.amount) || 0;
    }
    return Object.values(map).map((p) => ({ ...p, hours: round2(p.hours), amount: round2(p.amount) })).sort((a, b) => b.amount - a.amount);
  }

  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function exportCsv() {
    const rows = await list();
    const cols = ['project', 'client', 'date', 'hours', 'rate', 'amount', 'note', 'createdAt'];
    const esc = (v) => { const s = v == null ? '' : String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const lines = [cols.map(esc).join(',')];
    for (const r of rows) lines.push(cols.map((c) => esc(r[c])).join(','));
    download('timebill-entries.csv', lines.join('\r\n'), 'text/csv');
    return rows.length;
  }

  function render(el) {
    el.innerHTML =
      '<div class="panel narrow">' +
        '<h2>Time tracking</h2>' +
        '<div class="row between"><p class="muted small" data-x="limits"></p>' +
        '<button class="ghost" data-x="upgrade">Upgrade to Pro ($19)</button></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Timer</h3>' +
        '<div class="grid2">' +
          '<label><span>Project</span><input data-x="tProject" list="projList" placeholder="Website redesign" /></label>' +
          '<label><span>Client</span><input data-x="tClient" placeholder="Acme Co" /></label>' +
        '</div>' +
        '<datalist id="projList" data-x="projList"></datalist>' +
        '<div class="row"><button class="primary" data-x="start">Start timer</button>' +
        '<button class="ghost" data-x="stop" disabled>Stop and log</button>' +
        '<span class="muted small" data-x="tElapsed">—</span></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Manual entry</h3>' +
        '<div class="grid2">' +
          '<label><span>Project</span><input data-x="project" list="projList" placeholder="Website redesign" /></label>' +
          '<label><span>Client</span><input data-x="client" placeholder="Acme Co" /></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label><span>Date</span><input data-x="date" type="date" /></label>' +
          '<label><span>Hours</span><input data-x="hours" type="number" min="0.1" step="0.1" value="1" /></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label><span>Rate (USD/hour or fixed)</span><input data-x="rate" type="number" min="0" step="1" value="0" /></label>' +
          '<label><span>Note</span><input data-x="note" placeholder="Client call" /></label>' +
        '</div>' +
        '<button class="primary" data-x="add">Add entry</button>' +
        '<p class="muted small" data-x="status"></p>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Suggest rate (AI, optional)</h3>' +
        '<label><span>Short scope note</span><textarea data-x="scope" rows="2" placeholder="Full landing page, 5 sections, copy + build"></textarea></label>' +
        '<div class="row"><button class="ghost" data-x="suggest">Suggest rate</button>' +
        '<label class="inline"><input data-x="mock" type="checkbox" /> Mock (offline test)</label></div>' +
        '<p class="muted small" data-x="suggestOut"></p>' +
      '</div>' +
      '<div class="panel narrow"><h3>Summary</h3><div data-x="summary"></div></div>' +
      '<div class="panel narrow"><h3>Entries</h3>' +
        '<div class="row"><button class="ghost" data-x="export">Export CSV</button></div>' +
        '<div data-x="list"></div></div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const upgradeBtn = el.querySelector('[data-x="upgrade"]');
    if (upgradeBtn) upgradeBtn.addEventListener('click', () => ctx.pro && ctx.pro.openCheckout());
    const renderLimits = () => {
      q('limits').textContent = 'Free limits this month — new projects: ' + manualLimit.remaining() + '/' + manualLimit.max +
        ' · AI: ' + aiLimit.remaining() + '/' + aiLimit.max + '.';
    };
    const renderList = async () => {
      const rows = await list();
      const box = q('list');
      if (!rows.length) { box.innerHTML = '<p class="empty">No entries yet. Start the timer or add one above.</p>'; return; }
      box.innerHTML = '<div class="table-wrap"><table class="mini"><thead><tr>' +
        '<th>Project</th><th>Client</th><th>Date</th><th>Hours</th><th>Rate</th><th>Amount</th><th></th></tr></thead><tbody>' +
        rows.map((r) => '<tr><td>' + esc(r.project) + '</td><td>' + esc(r.client) + '</td><td>' + esc(r.date) + '</td>' +
          '<td>' + esc(r.hours) + '</td><td>' + esc(r.rate) + '</td><td>' + esc(r.amount) + '</td>' +
          '<td><button class="btn-inline danger" data-del="' + r.id + '">Delete</button></td></tr>').join('') +
        '</tbody></table></div>';
      box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Delete this entry?')) return;
        await remove(Number(b.dataset.del)); renderList(); renderSummary();
      }));
      q('projList').innerHTML = [...new Set(rows.map((r) => r.project).filter(Boolean))].map((p) => '<option value="' + esc(p) + '">').join('');
    };
    const renderSummary = async () => {
      const rows = await summary();
      const box = q('summary');
      if (!rows.length) { box.innerHTML = '<p class="empty muted">No projects yet.</p>'; return; }
      box.innerHTML = '<div class="table-wrap"><table class="mini"><thead><tr>' +
        '<th>Project</th><th>Client</th><th>Hours</th><th>Rate</th><th>Amount</th></tr></thead><tbody>' +
        rows.map((p) => '<tr><td>' + esc(p.project) + '</td><td>' + esc(p.client) + '</td><td>' + esc(p.hours) + '</td>' +
          '<td>' + esc(p.rate) + '</td><td>$' + esc(p.amount.toFixed(2)) + '</td></tr>').join('') +
        '</tbody></table></div>';
    };
    const updateTimer = () => {
      const t = JSON.parse(window.localStorage.getItem('timebill_timer') || 'null');
      const btn = q('stop');
      if (t && t.start) {
        btn.disabled = false;
        const secs = Math.round((Date.now() - t.start) / 1000);
        q('tElapsed').textContent = 'Running ' + Math.floor(secs / 3600) + 'h ' + Math.floor((secs % 3600) / 60) + 'm';
      } else {
        btn.disabled = true;
        q('tElapsed').textContent = '—';
      }
    };

    q('start').addEventListener('click', () => {
      const project = q('tProject').value.trim();
      if (!project) { q('status').textContent = 'Enter a project name for the timer.'; return; }
      window.localStorage.setItem('timebill_timer', JSON.stringify({ start: Date.now(), project, client: q('tClient').value.trim() }));
      q('status').textContent = 'Timer running for ' + project + '.';
      updateTimer();
    });
    q('stop').addEventListener('click', async () => {
      const t = JSON.parse(window.localStorage.getItem('timebill_timer') || 'null');
      if (!t || !t.start) return;
      const hours = round2((Date.now() - t.start) / 3600000);
      const res = await addEntry({ project: t.project, client: t.client, date: new Date().toISOString().slice(0, 10), hours, rate: Number(q('rate').value) || 0, note: 'Timer log' });
      if (!res.ok) { q('status').textContent = res.error; } else { q('status').textContent = 'Logged ' + hours + 'h for ' + t.project + '.'; }
      window.localStorage.removeItem('timebill_timer');
      updateTimer(); renderList(); renderSummary(); renderLimits();
    });
    q('add').addEventListener('click', async () => {
      const res = await addEntry({
        project: q('project').value, client: q('client').value, date: q('date').value || new Date().toISOString().slice(0, 10),
        hours: q('hours').value, rate: q('rate').value, note: q('note').value
      });
      if (!res.ok) { q('status').textContent = res.error; return; }
      q('project').value = ''; q('client').value = ''; q('note').value = ''; q('hours').value = '1'; q('rate').value = '0';
      q('status').textContent = 'Entry added.';
      renderLimits(); renderList(); renderSummary();
    });
    q('suggest').addEventListener('click', async () => {
      const scope = q('scope').value.trim();
      if (!scope) { q('suggestOut').textContent = 'Enter a scope note first.'; return; }
      const mock = q('mock').checked;
      q('suggestOut').textContent = mock ? 'Suggesting (mock)...' : 'Suggesting…';
      const r = await suggestRate(scope, { mock });
      if (!r.ok) { q('suggestOut').textContent = r.error; return; }
      q('suggestOut').textContent = 'Suggested rate: $' + r.data.rate + '/hour — ' + (r.data.reason || '');
      q('rate').value = String(r.data.rate);
      renderLimits();
    });
    q('export').addEventListener('click', async () => {
      const n = await exportCsv();
      q('status').textContent = n ? ('Exported ' + n + ' entries.') : 'No entries to export.';
    });
    q('date').value = new Date().toISOString().slice(0, 10);
    renderLimits(); renderList(); renderSummary(); updateTimer();
    setInterval(updateTimer, 15000);
  }

  return { list, addEntry, remove, suggestRate, summary, exportCsv, render };
}
