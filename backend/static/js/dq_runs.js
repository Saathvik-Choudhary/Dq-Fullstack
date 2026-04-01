const selectedTables = new Set();
const expandedCatalogs = {};
const expandedSchemas = {};
let catalogsData = [];

function escJs(s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }

// ── Table Browser ──────────────────────────────────────────────

async function loadCatalogs() {
  try {
    catalogsData = await api.get('/catalogs');
    renderBrowser();
  } catch (e) {
    $('#table-browser').innerHTML = `<div class="text-center py-12"><p class="text-red-500 text-sm">${escHtml(e.message)}</p><button onclick="loadCatalogs()" class="mt-3 text-sm text-blue-600 hover:underline">Retry</button></div>`;
  }
}

async function toggleCatalog(catalogName) {
  if (expandedCatalogs[catalogName]) {
    delete expandedCatalogs[catalogName];
    renderBrowser();
    return;
  }
  expandedCatalogs[catalogName] = { loading: true, schemas: [] };
  renderBrowser();
  try {
    const schemas = await api.get(`/catalogs/${encodeURIComponent(catalogName)}/schemas`);
    expandedCatalogs[catalogName] = { loading: false, schemas };
  } catch (e) {
    expandedCatalogs[catalogName] = { loading: false, schemas: [], error: e.message };
  }
  renderBrowser();
}

async function toggleSchema(catalogName, schemaName) {
  const key = `${catalogName}.${schemaName}`;
  if (expandedSchemas[key]) {
    delete expandedSchemas[key];
    renderBrowser();
    return;
  }
  expandedSchemas[key] = { loading: true, tables: [] };
  renderBrowser();
  try {
    const tables = await api.get(`/catalogs/${encodeURIComponent(catalogName)}/schemas/${encodeURIComponent(schemaName)}/tables`);
    expandedSchemas[key] = { loading: false, tables };
  } catch (e) {
    expandedSchemas[key] = { loading: false, tables: [], error: e.message };
  }
  renderBrowser();
}

function toggleTableSelect(fullName) {
  if (selectedTables.has(fullName)) selectedTables.delete(fullName);
  else selectedTables.add(fullName);
  updateSelectionUI();
  renderBrowser();
}

function selectAllInSchema(catalogName, schemaName) {
  const key = `${catalogName}.${schemaName}`;
  const data = expandedSchemas[key];
  if (!data || !data.tables) return;
  const allSelected = data.tables.every(t => selectedTables.has(`${catalogName}.${schemaName}.${t.name}`));
  data.tables.forEach(t => {
    const fn = `${catalogName}.${schemaName}.${t.name}`;
    if (allSelected) selectedTables.delete(fn);
    else selectedTables.add(fn);
  });
  updateSelectionUI();
  renderBrowser();
}

function updateSelectionUI() {
  const count = selectedTables.size;
  const badge = $('#selected-count');
  if (count > 0) {
    badge.textContent = `${count} selected`;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
  $('#btn-run-now').disabled = count === 0;
  $('#btn-schedule').disabled = count === 0;
}

function renderBrowser() {
  const el = $('#table-browser');
  if (!catalogsData.length) {
    el.innerHTML = '<p class="text-sm text-slate-400 text-center py-8">No catalogs found.</p>';
    return;
  }
  el.innerHTML = catalogsData.map(c => {
    const expanded = expandedCatalogs[c.name];
    const chevron = expanded ? 'expand_more' : 'chevron_right';
    let inner = '';
    if (expanded) {
      if (expanded.loading) {
        inner = '<div class="ml-8 py-2 text-xs text-slate-400 flex items-center gap-1"><span class="material-icons animate-spin" style="font-size:14px">sync</span> Loading schemas...</div>';
      } else if (expanded.error) {
        inner = `<div class="ml-8 py-2 text-xs text-red-500">${escHtml(expanded.error)}</div>`;
      } else {
        inner = expanded.schemas.map(s => renderSchemaNode(c.name, s)).join('');
      }
    }
    return `<div class="mb-1">
      <div class="flex items-center gap-2 py-2 px-3 rounded-lg hover:bg-slate-50 cursor-pointer group" onclick="toggleCatalog('${escJs(c.name)}')">
        <span class="material-icons text-slate-400 group-hover:text-slate-600" style="font-size:18px">${chevron}</span>
        <span class="material-icons text-amber-500" style="font-size:18px">folder</span>
        <span class="text-sm font-medium text-slate-800">${escHtml(c.name)}</span>
      </div>${inner}</div>`;
  }).join('');
}

function renderSchemaNode(catalog, schema) {
  const key = `${catalog}.${schema.name}`;
  const expanded = expandedSchemas[key];
  const chevron = expanded ? 'expand_more' : 'chevron_right';
  let inner = '';
  if (expanded) {
    if (expanded.loading) {
      inner = '<div class="ml-8 py-2 text-xs text-slate-400 flex items-center gap-1"><span class="material-icons animate-spin" style="font-size:14px">sync</span> Loading tables...</div>';
    } else if (expanded.error) {
      inner = `<div class="ml-8 py-2 text-xs text-red-500">${escHtml(expanded.error)}</div>`;
    } else if (expanded.tables.length === 0) {
      inner = '<div class="ml-14 py-1 text-xs text-slate-400 italic">No tables</div>';
    } else {
      const allSel = expanded.tables.every(t => selectedTables.has(`${catalog}.${schema.name}.${t.name}`));
      const selAllCls = allSel ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 hover:border-blue-400';
      inner = `<div class="ml-8">
        <div class="flex items-center gap-2 py-1 px-2">
          <button onclick="event.stopPropagation(); selectAllInSchema('${escJs(catalog)}','${escJs(schema.name)}')" class="w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 ${selAllCls}">${allSel ? '✓' : ''}</button>
          <span class="text-[11px] text-slate-400 font-medium">Select all</span>
        </div>
        ${expanded.tables.map(t => renderTableNode(catalog, schema.name, t)).join('')}
      </div>`;
    }
  }
  return `<div class="ml-6">
    <div class="flex items-center gap-2 py-1.5 px-3 rounded-lg hover:bg-slate-50 cursor-pointer group" onclick="toggleSchema('${escJs(catalog)}','${escJs(schema.name)}')">
      <span class="material-icons text-slate-400 group-hover:text-slate-600" style="font-size:16px">${chevron}</span>
      <span class="material-icons text-blue-400" style="font-size:16px">schema</span>
      <span class="text-sm text-slate-700">${escHtml(schema.name)}</span>
    </div>${inner}</div>`;
}

function renderTableNode(catalog, schema, table) {
  const fullName = `${catalog}.${schema}.${table.name}`;
  const checked = selectedTables.has(fullName);
  const cls = checked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 hover:border-blue-400';
  return `<div class="flex items-center gap-2 py-1 px-2 rounded hover:bg-blue-50 cursor-pointer" onclick="toggleTableSelect('${escJs(fullName)}')">
    <div class="w-4 h-4 rounded border flex items-center justify-center text-[10px] shrink-0 ${cls}">${checked ? '✓' : ''}</div>
    <span class="material-icons text-slate-400" style="font-size:14px">table_chart</span>
    <span class="text-sm text-slate-700 font-mono">${escHtml(table.name)}</span>
  </div>`;
}

// ── Run Now ────────────────────────────────────────────────────

$('#btn-run-now').addEventListener('click', async () => {
  if (selectedTables.size === 0) return;
  const btn = $('#btn-run-now');
  const resultEl = $('#run-result');
  btn.disabled = true;
  btn.innerHTML = '<span class="material-icons animate-spin" style="font-size:18px">sync</span> Running...';
  hide(resultEl);
  try {
    const data = await api.post('/profiling/batch-run', { tables: [...selectedTables] });
    const ok = data.results.filter(r => r.status === 'completed').length;
    const fail = data.results.filter(r => r.status === 'failed').length;
    resultEl.className = 'mt-4 p-3 rounded-xl border text-sm ' + (fail === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200');
    resultEl.innerHTML = `<p class="font-semibold ${fail === 0 ? 'text-emerald-800' : 'text-amber-800'}">${ok} completed, ${fail} failed</p>
      ${data.results.map(r => `<p class="text-xs mt-1 ${r.status === 'completed' ? 'text-emerald-700' : 'text-red-600'}"><code>${escHtml(r.table)}</code>: ${r.status}${r.error ? ' — ' + escHtml(r.error) : ''}</p>`).join('')}`;
    show(resultEl);
  } catch (e) {
    resultEl.className = 'mt-4 p-3 rounded-xl border text-sm bg-red-50 border-red-200';
    resultEl.innerHTML = `<p class="font-semibold text-red-800">Run failed</p><p class="text-xs text-red-600 mt-1">${escHtml(e.message)}</p>`;
    show(resultEl);
  }
  btn.disabled = selectedTables.size === 0;
  btn.innerHTML = '<span class="material-icons" style="font-size:18px">play_arrow</span> Run DQ Check';
});

// ── Schedule ───────────────────────────────────────────────────

$('#schedule-preset').addEventListener('change', function () {
  const custom = $('#schedule-cron');
  if (this.value === 'custom') {
    custom.classList.remove('hidden');
    custom.focus();
  } else {
    custom.classList.add('hidden');
  }
});

$('#btn-schedule').addEventListener('click', async () => {
  if (selectedTables.size === 0) return;
  const name = $('#schedule-name').value.trim() || `DQ Run — ${selectedTables.size} table(s)`;
  const preset = $('#schedule-preset').value;
  const cron = preset === 'custom' ? $('#schedule-cron').value.trim() : preset;
  if (!cron) { alert('Please enter a cron expression'); return; }
  const btn = $('#btn-schedule');
  btn.disabled = true;
  btn.innerHTML = '<span class="material-icons animate-spin" style="font-size:18px">sync</span> Creating...';
  try {
    await api.post('/schedules', { name, tables: [...selectedTables], cron });
    $('#schedule-name').value = '';
    loadSchedules();
  } catch (e) {
    alert('Failed to create schedule: ' + e.message);
  }
  btn.disabled = selectedTables.size === 0;
  btn.innerHTML = '<span class="material-icons" style="font-size:18px">event</span> Create Schedule';
});

// ── Schedule List ──────────────────────────────────────────────

async function loadSchedules() {
  try {
    const schedules = await api.get('/schedules');
    renderSchedules(schedules);
  } catch (e) {
    $('#schedules-list').innerHTML = `<p class="text-sm text-red-500 text-center py-4">${escHtml(e.message)}</p>`;
  }
}

function renderSchedules(schedules) {
  const el = $('#schedules-list');
  if (!schedules.length) {
    el.innerHTML = '<p class="text-sm text-slate-400 text-center py-6">No scheduled runs yet. Select tables and create a schedule above.</p>';
    return;
  }
  el.innerHTML = `<div class="divide-y divide-slate-100">${schedules.map(s => {
    const statusCls = s.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500';
    const statusDot = s.enabled ? 'bg-emerald-500' : 'bg-slate-400';
    const statusText = s.enabled ? 'Active' : 'Paused';
    const lastRun = s.last_run_at ? new Date(s.last_run_at).toLocaleString() : 'Never';
    return `<div class="py-4 px-2 flex items-start gap-4">
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 mb-1">
          <p class="font-semibold text-sm text-slate-900 truncate">${escHtml(s.name)}</p>
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${statusCls}">
            <span class="w-1.5 h-1.5 rounded-full ${statusDot}"></span>${statusText}
          </span>
        </div>
        <p class="text-xs text-slate-500 font-mono mb-1">${escHtml(s.cron)}</p>
        <div class="flex flex-wrap gap-1 mb-1">${s.tables.map(t => `<span class="inline-block bg-slate-100 text-slate-600 text-[11px] font-mono px-2 py-0.5 rounded">${escHtml(t)}</span>`).join('')}</div>
        <p class="text-[11px] text-slate-400">Last run: ${escHtml(lastRun)}${s.last_status ? ' · ' + escHtml(s.last_status) : ''}</p>
      </div>
      <div class="flex items-center gap-1 shrink-0">
        <button onclick="toggleSch('${s.id}')" class="p-1.5 rounded-lg hover:bg-slate-100 transition-colors" title="${s.enabled ? 'Pause' : 'Enable'}">
          <span class="material-icons text-slate-500" style="font-size:18px">${s.enabled ? 'pause_circle' : 'play_circle'}</span>
        </button>
        <button onclick="runSchNow('${s.id}')" class="p-1.5 rounded-lg hover:bg-slate-100 transition-colors" title="Run now">
          <span class="material-icons text-blue-500" style="font-size:18px">play_arrow</span>
        </button>
        <button onclick="deleteSch('${s.id}')" class="p-1.5 rounded-lg hover:bg-red-50 transition-colors" title="Delete">
          <span class="material-icons text-red-400" style="font-size:18px">delete</span>
        </button>
      </div>
    </div>`;
  }).join('')}</div>`;
}

async function toggleSch(id) {
  try { await api.post(`/schedules/${id}/toggle`); loadSchedules(); }
  catch (e) { alert(e.message); }
}

async function runSchNow(id) {
  try { await api.post(`/schedules/${id}/run-now`); loadSchedules(); }
  catch (e) { alert(e.message); }
}

async function deleteSch(id) {
  if (!confirm('Delete this schedule?')) return;
  try { await fetch(`/api/schedules/${id}`, { method: 'DELETE' }); loadSchedules(); }
  catch (e) { alert(e.message); }
}

// ── Init ───────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  loadCatalogs();
  loadSchedules();
  updateSelectionUI();
});
