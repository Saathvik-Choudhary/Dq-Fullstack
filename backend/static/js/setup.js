const STEPS = ['Connection', 'Metadata', 'Initialize'];
const TABLE_LIST = [
  { name: 'profile_runs', desc: 'Profiling execution history', columns: [
    ['run_id','STRING'],['table_full_name','STRING'],['status','STRING'],['started_at','TIMESTAMP'],
    ['completed_at','TIMESTAMP'],['row_count','BIGINT'],['column_count','INT'],['rules_generated','INT'],
    ['duration_seconds','DOUBLE'],['summary_stats','STRING (JSON)'],['column_profiles','STRING (JSON)'],
  ]},
  { name: 'quality_rules', desc: 'DQ rule definitions and statuses', columns: [
    ['rule_id','STRING'],['collection_id','STRING'],['table_full_name','STRING'],['column_name','STRING'],
    ['rule_name','STRING'],['check_type','STRING'],['expression','STRING'],['level','STRING'],
    ['status','STRING'],['confidence','DOUBLE'],['created_at','TIMESTAMP'],
  ]},
  { name: 'dq_metrics', desc: 'Quality check execution results', columns: [
    ['metric_id','STRING'],['table_full_name','STRING'],['collection_id','STRING'],['total_rows','BIGINT'],
    ['valid_rows','BIGINT'],['error_rows','BIGINT'],['warning_rows','BIGINT'],['trust_score','DOUBLE'],
    ['rules_evaluated','INT'],['rules_passed','INT'],['rules_failed','INT'],['checked_at','TIMESTAMP'],
  ]},
  { name: 'alerts', desc: 'Quality incident tracking', columns: [
    ['alert_id','STRING'],['table_full_name','STRING'],['alert_type','STRING'],['severity','STRING'],
    ['message','STRING'],['created_at','TIMESTAMP'],['acknowledged','BOOLEAN'],['assigned_to','STRING'],
  ]},
];

let state = {
  step: 0, warehouseId: '', dqCatalog: '', dqSchema: '',
  testing: false, connResult: null, connError: '',
  initializing: false, initResult: null, initError: '',
  expandedTable: null, reconfiguring: false, skipUC: true,
};

function renderIndicator() {
  const el = $('#step-indicator');
  el.innerHTML = STEPS.map((s, i) => {
    const done = state.step > i, active = state.step === i;
    const circle = done
      ? `<div class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 bg-emerald-100 text-emerald-700"><span class="material-icons" style="font-size:16px">check</span></div>`
      : `<div class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}">${i + 1}</div>`;
    const label = `<span class="text-sm font-medium hidden sm:inline ${active ? 'text-slate-900' : 'text-slate-400'}">${s}</span>`;
    const arrow = i < STEPS.length - 1 ? `<span class="material-icons text-slate-300" style="font-size:16px">chevron_right</span>` : '';
    return `<div class="flex items-center gap-2">${circle}${label}${arrow}</div>`;
  }).join('');
}

function goStep(n) { state.step = n; render(); }

function renderStep0() {
  const el = $('#step-0');
  el.innerHTML = `
    <h2 class="text-lg font-bold text-slate-900 mb-1">SQL Warehouse ID</h2>
    <p class="text-sm text-slate-500 mb-6">Find this in your Databricks workspace under <strong>SQL Warehouses</strong> &rarr; select a warehouse &rarr; <strong>Connection details</strong> tab &rarr; <code class="bg-slate-100 px-1 rounded">HTTP Path</code> (the last segment after <code class="bg-slate-100 px-1 rounded">/sql/1.0/warehouses/</code>).</p>
    <div class="mb-6">
      <label class="block text-sm font-semibold text-slate-700 mb-2">Warehouse ID <span class="text-red-500">*</span></label>
      <input id="wh-input" type="text" value="${escHtml(state.warehouseId)}" placeholder="e.g. a1b2c3d4e5f67890"
        class="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all placeholder:text-slate-300 font-mono">
      <p class="text-xs text-slate-400 mt-2">16-character hex string identifying your SQL Warehouse.</p>
    </div>
    <button id="btn-test" class="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
      <span class="material-icons" style="font-size:18px">cable</span> Test Connection
    </button>
    <div id="conn-result" class="hidden mt-4"></div>
    <div id="conn-error" class="hidden mt-4"></div>
    <button id="btn-next-0" class="hidden w-full mt-4 py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2">
      Continue <span class="material-icons" style="font-size:18px">arrow_forward</span>
    </button>`;
  const inp = $('#wh-input');
  inp.addEventListener('input', () => { state.warehouseId = inp.value; });
  $('#btn-test').addEventListener('click', testConn);
  $('#btn-next-0').addEventListener('click', () => goStep(1));
  if (state.connResult && state.connResult.success) {
    showConnSuccess();
    show('#btn-next-0');
  }
  if (state.connError) showConnError();
}

async function testConn() {
  state.warehouseId = $('#wh-input').value.trim();
  if (!state.warehouseId) return;
  state.testing = true; state.connResult = null; state.connError = '';
  const btn = $('#btn-test');
  btn.disabled = true;
  btn.innerHTML = `<span class="material-icons animate-spin" style="font-size:18px">sync</span> Testing Connection...`;
  hide('#conn-result'); hide('#conn-error'); hide('#btn-next-0');
  try {
    state.connResult = await api.post('/setup/test-connection', { warehouse_id: state.warehouseId });
    showConnSuccess();
    show('#btn-next-0');
  } catch (e) {
    state.connError = e.message;
    showConnError();
  }
  state.testing = false;
  btn.disabled = false;
  btn.innerHTML = `<span class="material-icons" style="font-size:18px">cable</span> Test Connection`;
}

function showConnSuccess() {
  const r = state.connResult;
  if (!r) return;
  const el = $('#conn-result');
  el.className = 'mt-4 p-4 rounded-xl border text-sm bg-emerald-50 border-emerald-200';
  el.innerHTML = `<div class="flex items-start gap-3"><span class="material-icons text-emerald-600 mt-0.5 shrink-0">check_circle</span><div><p class="font-bold text-emerald-800">Connection Successful</p><p class="text-emerald-700 mt-1">Authenticated as <strong>${escHtml(r.user)}</strong></p><p class="text-emerald-700">${r.available_catalogs.length} catalog(s) accessible</p></div></div>`;
  show(el);
}

function showConnError() {
  const el = $('#conn-error');
  el.className = 'mt-4 p-4 rounded-xl border bg-red-50 border-red-200 text-sm';
  el.innerHTML = `<div class="flex items-start gap-3"><span class="material-icons text-red-600 mt-0.5 shrink-0">error</span><div><p class="font-bold text-red-800">Connection Failed</p><p class="text-red-600 mt-1">${escHtml(state.connError)}</p></div></div>`;
  show(el);
}

function renderStep1() {
  const el = $('#step-1');
  const cats = state.connResult?.available_catalogs || [];
  const catsHint = cats.length ? `<p class="text-xs text-slate-400 mt-2">Existing catalogs: <span class="font-mono">${cats.map(c => escHtml(c)).join(', ')}</span></p>` : '';
  const ucEnabled = !state.skipUC;
  el.innerHTML = `
    <h2 class="text-lg font-bold text-slate-900 mb-1">Metadata Storage <span class="text-sm font-normal text-slate-400">(optional)</span></h2>
    <p class="text-sm text-slate-500 mb-5">If you have Unity Catalog access, configure where UnityTrust stores profiling history, rules, and metrics. Otherwise, skip this step.</p>
    <div class="mb-6">
      <label class="relative inline-flex items-center cursor-pointer gap-3">
        <input id="uc-toggle" type="checkbox" ${ucEnabled ? 'checked' : ''} class="sr-only peer">
        <div class="w-11 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-blue-200 rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
        <span class="text-sm font-semibold text-slate-700">Enable Unity Catalog metadata storage</span>
      </label>
    </div>
    <div id="uc-fields" class="${ucEnabled ? '' : 'hidden opacity-50 pointer-events-none'}">
      <div class="mb-5">
        <label class="block text-sm font-semibold text-slate-700 mb-2">Catalog Name</label>
        <input id="cat-input" type="text" value="${escHtml(state.dqCatalog)}" placeholder="dq_app" class="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all placeholder:text-slate-300 font-mono">
        ${catsHint}
      </div>
      <div class="mb-6">
        <label class="block text-sm font-semibold text-slate-700 mb-2">Schema Name</label>
        <input id="sch-input" type="text" value="${escHtml(state.dqSchema)}" placeholder="metadata" class="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all placeholder:text-slate-300 font-mono">
      </div>
      <div class="bg-slate-50 rounded-xl p-4 mb-4 border border-slate-200">
        <p class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Metadata tables (auto-created)</p>
        <div id="table-previews" class="space-y-1.5"></div>
      </div>
      <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-sm">
        <div class="flex items-start gap-2">
          <span class="material-icons text-blue-500 mt-0.5 shrink-0" style="font-size:16px">info</span>
          <div>
            <p class="font-semibold text-blue-800">Runtime tables</p>
            <p class="text-blue-700 mt-1">When you apply quality checks, DQX also creates two output tables <strong>alongside each source table</strong>:</p>
            <div class="mt-1.5 space-y-0.5 font-mono text-xs text-blue-700">
              <p><code class="bg-blue-100 px-1 rounded">&lt;source_table&gt;_dq_output</code> &mdash; rows that passed</p>
              <p><code class="bg-blue-100 px-1 rounded">&lt;source_table&gt;_dq_quarantine</code> &mdash; rows that failed</p>
            </div>
            <p class="text-blue-600 mt-1.5 text-xs">The service principal needs <code class="bg-blue-100 px-1 rounded">CREATE TABLE</code> on the source schema.</p>
          </div>
        </div>
      </div>
    </div>
    <div class="flex gap-3">
      <button id="btn-back-1" class="px-6 py-3 bg-white border border-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors hover:bg-slate-50">Back</button>
      <button id="btn-next-1" class="flex-1 py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
        Review & Initialize <span class="material-icons" style="font-size:18px">arrow_forward</span>
      </button>
    </div>`;
  const toggle = $('#uc-toggle');
  toggle.addEventListener('change', () => {
    state.skipUC = !toggle.checked;
    const fields = $('#uc-fields');
    if (toggle.checked) {
      fields.classList.remove('hidden', 'opacity-50', 'pointer-events-none');
      if (!state.dqCatalog) state.dqCatalog = 'dq_app';
      if (!state.dqSchema) state.dqSchema = 'metadata';
    } else {
      fields.classList.add('hidden', 'opacity-50', 'pointer-events-none');
      state.dqCatalog = '';
      state.dqSchema = '';
    }
  });
  if (ucEnabled) {
    const catInp = $('#cat-input'), schInp = $('#sch-input');
    catInp.addEventListener('input', () => { state.dqCatalog = catInp.value; renderTablePreviews(); });
    schInp.addEventListener('input', () => { state.dqSchema = schInp.value; renderTablePreviews(); });
    renderTablePreviews();
  }
  $('#btn-back-1').addEventListener('click', () => goStep(0));
  $('#btn-next-1').addEventListener('click', () => goStep(2));
}

function renderTablePreviews() {
  const container = $('#table-previews');
  if (!container) return;
  container.innerHTML = TABLE_LIST.map((t, i) => {
    const expanded = state.expandedTable === i;
    const cols = expanded ? `<div class="ml-8 mt-1.5 mb-2 text-xs border-l-2 border-blue-200 pl-3 space-y-0.5">
      <p class="text-slate-500 mb-1">${escHtml(t.desc)}</p>
      ${t.columns.map(c => `<div class="flex gap-2 text-slate-600 font-mono"><span class="text-slate-800">${c[0]}</span><span class="text-slate-400">${c[1]}</span></div>`).join('')}
    </div>` : '';
    return `<div>
      <div class="flex items-center gap-3 text-sm cursor-pointer group" onclick="toggleTable(${i})">
        <span class="material-icons text-blue-500" style="font-size:18px">table_chart</span>
        <code class="font-mono text-xs text-slate-700">${escHtml(state.dqCatalog)}.${escHtml(state.dqSchema)}.${t.name}</code>
        <span class="text-xs text-slate-400 ml-auto hidden sm:inline">${escHtml(t.desc)}</span>
        <span class="material-icons text-slate-400 group-hover:text-slate-600 transition-colors" style="font-size:16px">${expanded ? 'expand_less' : 'expand_more'}</span>
      </div>${cols}</div>`;
  }).join('');
}

function toggleTable(i) {
  state.expandedTable = state.expandedTable === i ? null : i;
  renderTablePreviews();
}

function renderStep2() {
  const el = $('#step-2');
  const useUC = !state.skipUC && state.dqCatalog && state.dqSchema;
  const tables = useUC ? TABLE_LIST.map(t =>
    `<code class="block font-mono text-xs text-slate-700">${escHtml(state.dqCatalog)}.${escHtml(state.dqSchema)}.${t.name}</code>`
  ).join('') : '';
  const ucRows = useUC ? `
      <div class="flex justify-between text-sm"><span class="text-slate-500 font-medium">Metadata Catalog</span><code class="font-mono text-xs text-slate-900 bg-white px-2 py-1 rounded border border-slate-200">${escHtml(state.dqCatalog)}</code></div>
      <div class="flex justify-between text-sm"><span class="text-slate-500 font-medium">Metadata Schema</span><code class="font-mono text-xs text-slate-900 bg-white px-2 py-1 rounded border border-slate-200">${escHtml(state.dqCatalog)}.${escHtml(state.dqSchema)}</code></div>` : `
      <div class="flex justify-between text-sm"><span class="text-slate-500 font-medium">Unity Catalog</span><span class="text-slate-400 text-xs italic">Not configured</span></div>`;
  const tablesRow = useUC
    ? `<div class="text-sm pt-2 border-t border-slate-200"><span class="text-slate-500 font-medium">Tables</span><div class="mt-1 space-y-1">${tables}</div></div>`
    : '';
  el.innerHTML = `
    <h2 class="text-lg font-bold text-slate-900 mb-1">Review Configuration</h2>
    <p class="text-sm text-slate-500 mb-6">Confirm the settings below and initialize.</p>
    <div class="bg-slate-50 rounded-xl p-5 mb-6 border border-slate-200 space-y-3">
      <div class="flex justify-between text-sm"><span class="text-slate-500 font-medium">SQL Warehouse</span><code class="font-mono text-xs text-slate-900 bg-white px-2 py-1 rounded border border-slate-200">${escHtml(state.warehouseId)}</code></div>
      ${ucRows}
      <div class="flex justify-between text-sm"><span class="text-slate-500 font-medium">Authenticated User</span><span class="text-slate-900 font-medium">${escHtml(state.connResult?.user || '—')}</span></div>
      ${tablesRow}
    </div>
    <div id="init-error" class="hidden mb-4"></div>
    <div class="flex gap-3">
      <button id="btn-back-2" class="px-6 py-3 bg-white border border-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors hover:bg-slate-50">Back</button>
      <button id="btn-init" class="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
        <span class="material-icons" style="font-size:18px">rocket_launch</span> Initialize UnityTrust
      </button>
    </div>`;
  $('#btn-back-2').addEventListener('click', () => goStep(1));
  $('#btn-init').addEventListener('click', doInit);
  if (state.initError) showInitError();
}

async function doInit() {
  state.initializing = true; state.initError = '';
  const btn = $('#btn-init');
  btn.disabled = true;
  btn.innerHTML = `<span class="material-icons animate-spin" style="font-size:18px">sync</span> Creating Tables...`;
  hide('#init-error');
  try {
    const useUC = !state.skipUC && state.dqCatalog && state.dqSchema;
    state.initResult = await api.post('/setup/initialize', {
      warehouse_id: state.warehouseId.trim(),
      dq_catalog: useUC ? state.dqCatalog.trim() : '',
      dq_schema: useUC ? state.dqSchema.trim() : '',
    });
    state.step = 3;
    render();
  } catch (e) {
    state.initError = e.message;
    showInitError();
    btn.disabled = false;
    btn.innerHTML = `<span class="material-icons" style="font-size:18px">rocket_launch</span> Initialize UnityTrust`;
  }
  state.initializing = false;
}

function showInitError() {
  const el = $('#init-error');
  el.className = 'mb-4 p-4 rounded-xl border bg-red-50 border-red-200 text-sm';
  el.innerHTML = `<div class="flex items-start gap-3"><span class="material-icons text-red-600 mt-0.5 shrink-0">error</span><div><p class="font-bold text-red-800">Initialization Failed</p><p class="text-red-600 mt-1">${escHtml(state.initError)}</p></div></div>`;
  show(el);
}

function renderStep3() {
  const el = $('#step-3');
  const r = state.initResult;
  const hasUC = r && r.catalog_created && r.schema_created;
  const tablesHtml = r && r.tables_created.length ? r.tables_created.map(t =>
    `<div class="flex items-center gap-2"><span class="material-icons text-emerald-500" style="font-size:16px">check</span><span>Table: <code class="font-mono text-xs">${escHtml(t)}</code></span></div>`
  ).join('') : '';
  const resourcesHtml = hasUC ? `
      <div class="bg-slate-50 rounded-xl p-4 mb-6 border border-slate-200 text-left text-sm">
        <p class="font-bold text-slate-700 mb-2">Created Resources</p>
        <div class="space-y-1">
          <div class="flex items-center gap-2"><span class="material-icons text-emerald-500" style="font-size:16px">check</span><span>Catalog: <code class="font-mono text-xs">${escHtml(r.catalog_created)}</code></span></div>
          <div class="flex items-center gap-2"><span class="material-icons text-emerald-500" style="font-size:16px">check</span><span>Schema: <code class="font-mono text-xs">${escHtml(r.schema_created)}</code></span></div>
          ${tablesHtml}
        </div>
      </div>` : `
      <div class="bg-slate-50 rounded-xl p-4 mb-6 border border-slate-200 text-left text-sm">
        <p class="font-bold text-slate-700 mb-2">Configuration</p>
        <div class="space-y-1">
          <div class="flex items-center gap-2"><span class="material-icons text-emerald-500" style="font-size:16px">check</span><span>SQL Warehouse connected</span></div>
          <div class="flex items-center gap-2"><span class="material-icons text-slate-400" style="font-size:16px">remove</span><span class="text-slate-400">Unity Catalog not configured</span></div>
        </div>
      </div>`;
  el.innerHTML = `
    <div class="text-center">
      <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mb-4">
        <span class="material-icons" style="font-size:32px">check_circle</span>
      </div>
      <h2 class="text-xl font-bold text-slate-900 mb-2">Setup Complete</h2>
      <p class="text-sm text-slate-500 mb-2">${escHtml(r?.message || '')}</p>
      ${resourcesHtml}
      <a href="/dashboard" class="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2">
        <span class="material-icons" style="font-size:18px">dashboard</span> Open Dashboard
      </a>
    </div>`;
}

function render() {
  renderIndicator();
  for (let i = 0; i <= 3; i++) {
    const el = $(`#step-${i}`);
    if (i === state.step) { el.classList.remove('hidden'); } else { el.classList.add('hidden'); }
  }
  if (state.step === 0) renderStep0();
  if (state.step === 1) renderStep1();
  if (state.step === 2) renderStep2();
  if (state.step === 3) renderStep3();
}

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const status = await api.get('/setup/status');
    if (status.warehouse_id) state.warehouseId = status.warehouse_id;
    if (status.dq_catalog) state.dqCatalog = status.dq_catalog;
    if (status.dq_schema) state.dqSchema = status.dq_schema;
    state.skipUC = !status.has_unity_catalog;
    if (status.configured) {
      state.reconfiguring = true;
      $('#subtitle').textContent = 'Update your workspace connection and metadata configuration.';
      const link = $('#back-link');
      link.classList.remove('hidden');
      link.style.display = 'inline-flex';
    }
  } catch (e) {}
  render();
});
