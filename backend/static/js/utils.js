const api = {
  async get(path, params) {
    let url = `/api${path}`;
    if (params) {
      const qs = new URLSearchParams(params).toString();
      if (qs) url += `?${qs}`;
    }
    const res = await fetch(url);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Request failed (${res.status})`);
    }
    return res.json();
  },
  async post(path, body = {}) {
    const res = await fetch(`/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Request failed (${res.status})`);
    }
    return res.json();
  },
  async put(path, body = {}) {
    const res = await fetch(`/api${path}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Request failed (${res.status})`);
    }
    return res.json();
  },
};

function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

function show(el) { if (typeof el === 'string') el = $(el); if (el) el.classList.remove('hidden'); }
function hide(el) { if (typeof el === 'string') el = $(el); if (el) el.classList.add('hidden'); }

function escHtml(str) {
  if (str == null) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function downloadJson(data, filename) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function icon(name, cls = '') {
  return `<span class="material-icons ${cls}">${name}</span>`;
}

function statusBadge(status) {
  const colors = {
    completed: 'bg-emerald-50 text-emerald-700', 'bg-emerald-500': true,
    accepted: 'bg-emerald-50 text-emerald-700',
    failed: 'bg-red-50 text-red-700',
    rejected: 'bg-red-50 text-red-700',
    running: 'bg-amber-50 text-amber-700',
    pending: 'bg-amber-50 text-amber-700',
  };
  const dotColors = {
    completed: 'bg-emerald-500', accepted: 'bg-emerald-500',
    failed: 'bg-red-500', rejected: 'bg-red-500',
    running: 'bg-amber-500', pending: 'bg-amber-500',
  };
  const cls = colors[status] || 'bg-slate-50 text-slate-700';
  const dot = dotColors[status] || 'bg-slate-500';
  return `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${cls}"><span class="w-1.5 h-1.5 rounded-full ${dot}"></span>${escHtml(status)}</span>`;
}

function scoreColor(score) {
  const s = Number(score) || 0;
  if (s >= 8) return 'text-emerald-600';
  if (s >= 5) return 'text-amber-600';
  return 'text-red-600';
}

function formatNum(n) {
  if (n == null) return '—';
  return Number(n).toLocaleString();
}
