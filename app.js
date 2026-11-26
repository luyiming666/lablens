/* LabLens · 科研数据体检站 —— 纯前端，零依赖 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  /* ---------------- 示例数据（演示用，非真实实验结果） ---------------- */
  const DEMO_AGREEMENT_TEXT = [
    'item_id,rater_a,rater_b',
    'img001,fish,fish',
    'img002,fish,fish',
    'img003,coral,coral',
    'img004,debris,debris',
    'img005,fish,fish',
    'img006,other,other',
    'img007,fish,fish',
    'img008,coral,coral',
    'img009,fish,other',
    'img010,debris,debris',
    'img011,fish,fish',
    'img012,coral,coral',
    'img013,fish,fish',
    'img014,other,other',
    'img015,debris,fish',
    'img016,fish,fish',
    'img017,coral,coral',
    'img018,fish,fish',
    'img019,other,other',
    'img020,debris,debris',
    'img021,fish,fish',
    'img022,coral,fish',
    'img023,fish,fish',
    'img024,debris,debris',
    'img025,other,other',
    'img026,fish,fish',
    'img027,coral,coral',
    'img028,fish,coral',
    'img029,debris,debris',
    'img030,fish,fish',
    'img031,other,other',
    'img032,fish,fish',
    'img033,coral,coral',
    'img034,debris,other',
    'img035,fish,fish',
    'img036,other,other',
    'img037,fish,fish',
    'img038,coral,coral',
    'img039,debris,debris',
    'img040,fish,fish'
  ].join('\n');

  const DEMO_ABLATION_TEXT = [
    'group,tier,metric,value',
    'A,occ0,mAP50,0.700',
    'A,occ10,mAP50,0.640',
    'A,occ20,mAP50,0.520',
    'A,occ30,mAP50,0.372',
    'A,occ40,mAP50,0.259',
    'A,occ50,mAP50,0.326',
    'B,occ0,mAP50,0.701',
    'B,occ10,mAP50,0.655',
    'B,occ20,mAP50,0.548',
    'B,occ30,mAP50,0.401',
    'B,occ40,mAP50,0.301',
    'B,occ50,mAP50,0.289',
    'C,occ0,mAP50,0.705',
    'C,occ10,mAP50,0.672',
    'C,occ20,mAP50,0.586',
    'C,occ30,mAP50,0.458',
    'C,occ40,mAP50,0.362',
    'C,occ50,mAP50,0.351',
    'D,occ0,mAP50,0.698',
    'D,occ10,mAP50,0.661',
    'D,occ20,mAP50,0.570',
    'D,occ30,mAP50,0.430',
    'D,occ40,mAP50,0.334',
    'D,occ50,mAP50,0.322',
    'E,occ0,mAP50,0.699',
    'E,occ10,mAP50,0.648',
    'E,occ20,mAP50,0.533',
    'E,occ30,mAP50,0.389',
    'E,occ40,mAP50,0.287',
    'E,occ50,mAP50,0.276'
  ].join('\n');

  const CHECKLIST_ITEMS = [
    { id: 'authors', title: '作者顺序与署名拼写', desc: '逐位核对姓名、单位、ORCID；英文署名统一“名在前、姓在后”。' },
    { id: 'corresponding', title: '通讯作者与邮箱', desc: '确认通讯作者标记、邮箱可用、会议系统账号一致。' },
    { id: 'coi', title: '利益冲突声明（COI）', desc: '如审稿人或 chair 存在关联，提前向会务组书面声明。' },
    { id: 'funding', title: '基金 / 项目资助编号', desc: '核对基金号、项目名称与致谢中的拼写。' },
    { id: 'data', title: '数据可用性声明', desc: '说明数据集来源、DOI / 仓库链接与访问条件。' },
    { id: 'ethics', title: '伦理审批与知情同意', desc: '涉及人类或动物数据时附审批号；不涉及则写明豁免。' },
    { id: 'repro', title: '图表与原始数据可复现', desc: '每张图能追溯到原始 CSV / 脚本，随机种子已记录。' },
    { id: 'refs', title: '参考文献格式与自引检查', desc: '按会议模板统一格式，检查近三年文献与自引比例。' },
    { id: 'template', title: '会议模板与页数限制', desc: '使用官方 LaTeX / Word 模板，确认页数、盲审要求。' },
    { id: 'ai', title: 'AI 工具使用声明', desc: '按会议政策说明 AI 辅助范围，保留生成记录截图。' }
  ];

  const COLORS = ['#2563eb', '#0ea5e9', '#0f9d6d', '#d97706', '#7c3aed', '#db2777'];

  const state = {
    agreementText: '',
    agreement: null,
    ablationText: '',
    ablation: null,
    ablationRecords: [],
    ablationSkipped: [],
    agreementHealth: null,
    ablationHealth: null,
    checklist: loadChecklist()
  };

  /* ---------------- 工具函数 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function parseCSV(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const rows = [];
    let row = [], cur = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; } else { quoted = false; }
        } else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') { row.push(cur.trim()); cur = ''; }
      else if (ch === '\n') {
        row.push(cur.trim());
        if (row.some((c) => c !== '')) rows.push(row);
        row = []; cur = '';
      } else if (ch !== '\r') cur += ch;
    }
    row.push(cur.trim());
    if (row.some((c) => c !== '')) rows.push(row);
    return rows;
  }

  function preview(text, box) {
    const lines = text.trim().split(/\r?\n/);
    const shown = lines.slice(0, 7).join('\n');
    box.textContent = shown + (lines.length > 7 ? '\n… 共 ' + lines.length + ' 行' : '');
  }

  function showError(id, msg) {
    const el = $(id);
    el.textContent = msg;
    el.hidden = false;
  }
  function hideError(id) { $(id).hidden = true; }

  function mdEscapeCell(text) {
    return String(text == null ? '' : text)
      .replace(/\r\n|\n|\r/g, ' ')
      .replace(/\|/g, '\\|');
  }

  const AGREEMENT_FORMAT_HINT = '未解析到有效标注数据：请检查文件格式，表头需为 item_id,rater_a,rater_b（无表头则按第 1/2/3 列解析），每行需包含两列非空标注。原审计结果保持不变。';
  const ABLATION_FORMAT_HINT = '未解析到有效消融数据：请检查文件格式，表头需为 group,tier,metric,value（无表头则按第 1/2/3/4 列解析），value 列必须为数值。原看板保持不变。';
  const HEALTH_DETAIL_LIMIT = 5;
  const HEAT_BASE = 0.08, HEAT_SLOPE = 0.55, HEAT_CAP = 0.63;

  function download(filename, content, mime) {
    const blob = new Blob(['\ufeff' + content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ---------------- 模块 1：标注一致性 ---------------- */
  function parseAgreement(text) {
    const rows = parseCSV(text);
    if (!rows.length) return [];
    const head = rows[0].map((s) => s.toLowerCase());
    const hasHeader = head.includes('rater_a') && head.includes('rater_b');
    let idx = { id: 0, a: 1, b: 2 };
    if (hasHeader) {
      idx.id = head.indexOf('item_id') >= 0 ? head.indexOf('item_id') : 0;
      idx.a = head.indexOf('rater_a');
      idx.b = head.indexOf('rater_b');
    }
    return rows.slice(hasHeader ? 1 : 0)
      .filter((r) => r.length > Math.max(idx.a, idx.b))
      .map((r) => ({ id: r[idx.id] || '', a: r[idx.a], b: r[idx.b] }))
      .filter((r) => r.a && r.b);
  }

  function computeAgreement(rows) {
    const cats = Array.from(new Set(rows.flatMap((r) => [r.a, r.b]))).sort();
    const k = cats.length, n = rows.length;
    const counts = {}, conf = {};
    cats.forEach((c) => { counts[c] = 0; conf[c] = {}; cats.forEach((d) => { conf[c][d] = 0; }); });

    let agree = 0;
    rows.forEach((r) => {
      conf[r.a][r.b]++;
      if (r.a === r.b) { agree++; counts[r.a] += 2; }
      else { counts[r.a]++; counts[r.b]++; }
    });

    const pa = n ? agree / n : 0;
    let pc = 0;
    if (k > 1 && n > 0) {
      pc = cats.reduce((sum, c) => {
        const p = counts[c] / (2 * n);
        return sum + p * (1 - p);
      }, 0) / (k - 1);
    }
    const ac1Valid = k > 1 && n > 0 && (1 - pc) > 0;
    const ac1 = ac1Valid ? (pa - pc) / (1 - pc) : null;

    const perClass = cats.map((c) => {
      const union = cats.reduce((sum, d) => sum + conf[c][d] + conf[d][c], 0) - conf[c][c];
      return { cat: c, agree: conf[c][c], union, rate: union ? conf[c][c] / union : 0 };
    });
    const conflicts = rows.filter((r) => r.a !== r.b);
    return { cats, n, pa, pc, ac1, ac1Valid, conf, perClass, conflicts };
  }

  function renderAgreement() {
    const res = state.agreement;
    if (!res || !res.n) {
      $('agreementMetrics').innerHTML = ['AC1', '观测一致率', '样本数', '类别数']
        .map((l) => '<div class="metric"><span class="metric-label">' + l + '</span><strong>—</strong></div>').join('');
      $('confusionMatrix').textContent = '—';
      $('classAgreement').textContent = '—';
      $('disagreementList').textContent = '—';
      return;
    }
    const vals = [res.ac1Valid ? res.ac1.toFixed(3) : '—', (res.pa * 100).toFixed(1) + '%', String(res.n), String(res.cats.length)];
    const labels = ['AC1', '观测一致率', '样本数', '类别数'];
    $('agreementMetrics').innerHTML = labels.map((l, i) =>
      '<div class="metric"><span class="metric-label">' + l + '</span><strong>' + esc(vals[i]) + '</strong></div>'
    ).join('');

    let html = '<table><thead><tr><th class="left">A \\ B</th>' +
      res.cats.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>';
    let maxCount = 0;
    res.cats.forEach((x) => res.cats.forEach((y) => { if (res.conf[x][y] > maxCount) maxCount = res.conf[x][y]; }));
    res.cats.forEach((a) => {
      html += '<tr><th class="left">' + esc(a) + '</th>' +
        res.cats.map((b) => {
          const v = res.conf[a][b];
          let style = '';
          if (v > 0 && maxCount > 0) {
            const alpha = Math.min(HEAT_BASE + HEAT_SLOPE * (v / maxCount), HEAT_CAP).toFixed(3);
            const rgb = a === b ? '37, 99, 235' : '217, 119, 6';
            style = ' style="background:rgba(' + rgb + ',' + alpha + ')"';
          }
          return '<td' + style + '>' + v + '</td>';
        }).join('') + '</tr>';
    });
    $('confusionMatrix').innerHTML = html + '</tbody></table>';

    $('classAgreement').innerHTML = res.perClass.map((c) =>
      '<div class="bar-row"><span>' + esc(c.cat) + '</span>' +
      '<div class="bar-track"><div class="bar-fill" style="width:' + (c.rate * 100).toFixed(1) + '%"></div></div>' +
      '<span class="bar-val">' + (c.rate * 100).toFixed(0) + '%</span></div>'
    ).join('');

    if (!res.conflicts.length) {
      $('disagreementList').innerHTML = '<div class="alert ok">没有发现不一致样本，标注一致性良好。</div>';
    } else {
      let t = '<table><thead><tr><th class="left">item_id</th><th>标注者 A</th><th>标注者 B</th></tr></thead><tbody>';
      res.conflicts.forEach((r) => {
        t += '<tr class="conflict"><td class="left">' + esc(r.id) + '</td><td>' + esc(r.a) + '</td><td>' + esc(r.b) + '</td></tr>';
      });
      $('disagreementList').innerHTML = t + '</tbody></table>';
    }
  }

  /* ---------------- 模块 2：消融看板 ---------------- */
  function parseAblation(text) {
    const rows = parseCSV(text);
    const records = [], skipped = [];
    if (!rows.length) return { records, skipped };
    const head = rows[0].map((s) => s.toLowerCase());
    const hasHeader = head.includes('group') && head.includes('tier');
    let idx = { group: 0, tier: 1, metric: 2, value: 3 };
    if (hasHeader) {
      idx.group = head.indexOf('group');
      idx.tier = head.indexOf('tier');
      idx.metric = head.indexOf('metric') >= 0 ? head.indexOf('metric') : 2;
      idx.value = head.indexOf('value') >= 0 ? head.indexOf('value') : 3;
    }
    const start = hasHeader ? 1 : 0;
    rows.slice(start).forEach((r, i) => {
      const lineNo = i + start + 1;
      const raw = r.join(',');
      if (r.length <= Math.max(idx.group, idx.tier, idx.value)) {
        skipped.push({ line: lineNo, raw, reason: '列数不足' });
        return;
      }
      const group = r[idx.group], tier = r[idx.tier];
      const value = Number(r[idx.value]);
      if (!group || !tier) { skipped.push({ line: lineNo, raw, reason: 'group 或 tier 为空' }); return; }
      if (!Number.isFinite(value)) { skipped.push({ line: lineNo, raw, reason: 'value 非数值' }); return; }
      records.push({ group, tier, metric: r[idx.metric] || 'metric', value });
    });
    return { records, skipped };
  }

  function tierKey(t) {
    const m = String(t).match(/(\d+)$/);
    return m ? Number(m[1]) : 0;
  }

  function buildAblation(rows, activeMetric) {
    const metrics = Array.from(new Set(rows.map((r) => r.metric)));
    const metric = activeMetric && metrics.indexOf(activeMetric) >= 0 ? activeMetric : metrics[0];
    const filtered = rows.filter((r) => r.metric === metric);
    const groups = Array.from(new Set(filtered.map((r) => r.group)));
    const tiers = Array.from(new Set(filtered.map((r) => r.tier))).sort((a, b) => tierKey(a) - tierKey(b));
    const matrix = {};
    filtered.forEach((r) => {
      matrix[r.group] = matrix[r.group] || {};
      matrix[r.group][r.tier] = r.value;
    });
    const anomalies = [];
    groups.forEach((g) => {
      for (let i = 1; i < tiers.length; i++) {
        const prev = matrix[g][tiers[i - 1]], cur = matrix[g][tiers[i]];
        if (prev != null && cur != null && cur > prev + 1e-9) {
          anomalies.push({ group: g, from: tiers[i - 1], to: tiers[i], prev, cur, delta: cur - prev });
        }
      }
    });
    return { metric, metrics, groups, tiers, matrix, anomalies };
  }

  function renderChart(data) {
    if (!data || !data.groups.length || !data.tiers.length) { $('ablationChart').textContent = '—'; return; }
    const W = 560, H = 240, L = 48, R = 14, T = 16, B = 34;
    const vals = data.groups.flatMap((g) => data.tiers.map((t) => data.matrix[g][t]).filter((v) => v != null));
    const max = Math.max.apply(null, vals.concat([0.1]));
    const top = Math.ceil(max * 10) / 10;
    const x = (i) => L + i * (W - L - R) / Math.max(1, data.tiers.length - 1);
    const y = (v) => T + (1 - v / top) * (H - T - B);
    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">';
    for (let i = 0; i <= 4; i++) {
      const v = top * i / 4, yy = y(v);
      svg += '<line x1="' + L + '" y1="' + yy + '" x2="' + (W - R) + '" y2="' + yy + '" stroke="#e8edf4" stroke-width="1"/>';
      svg += '<text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="10" fill="#64748b">' + v.toFixed(2) + '</text>';
    }
    data.tiers.forEach((t, i) => {
      svg += '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="10" fill="#64748b">' + esc(t) + '</text>';
    });
    data.groups.forEach((g, gi) => {
      const color = COLORS[gi % COLORS.length];
      const pts = data.tiers.map((t, i) => {
        const v = data.matrix[g][t];
        return v == null ? null : { x: x(i), y: y(v), t, v };
      }).filter(Boolean);
      if (pts.length > 1) {
        svg += '<polyline fill="none" stroke="' + color + '" stroke-width="2" points="' +
          pts.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ') + '"/>';
      }
      pts.forEach((p) => {
        svg += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3.5" fill="' + color + '"><title>' +
          esc(g + ' / ' + p.t + ' / ' + p.v) + '</title></circle>';
      });
    });
    svg += '</svg>';
    $('ablationChart').innerHTML = svg;
    $('ablationLegend').innerHTML = data.groups.map((g, i) =>
      '<span><i style="background:' + COLORS[i % COLORS.length] + '"></i>' + esc(g) + '</span>'
    ).join('');
    $('metricBadge').textContent = data.metric;
  }

  function renderAblation() {
    const data = state.ablation;
    if (!data || !data.groups.length) {
      $('ablationChart').textContent = '—';
      $('ablationAnomalies').textContent = '—';
      $('ablationTable').textContent = '—';
      return;
    }
    renderChart(data);

    const skippedHtml = (state.ablationSkipped || []).map((s) =>
      '<div class="alert">第 ' + s.line + ' 行：' + esc(s.raw) + '（' + esc(s.reason) + '），该行已跳过，不参与绘图与回弹检测。</div>'
    ).join('');

    if (!data.anomalies.length) {
      $('ablationAnomalies').innerHTML = skippedHtml +
        '<div class="alert ok">未发现非单调回弹，各分组指标随遮挡增强单调下降。</div>';
    } else {
      $('ablationAnomalies').innerHTML = skippedHtml + data.anomalies.map((a) =>
        '<div class="alert">分组 <strong>' + esc(a.group) + '</strong>：' + esc(a.from) + ' → ' + esc(a.to) +
        ' 从 ' + a.prev.toFixed(3) + ' 升至 ' + a.cur.toFixed(3) + '（+' + a.delta.toFixed(3) + '），建议复核该档遮挡样本或评测脚本。</div>'
      ).join('');
    }

    let t = '<table><thead><tr><th class="left">分组</th>' +
      data.tiers.map((x) => '<th>' + esc(x) + '</th>').join('') + '</tr></thead><tbody>';
    data.groups.forEach((g) => {
      t += '<tr><th class="left">' + esc(g) + '</th>' +
        data.tiers.map((x) => '<td>' + (data.matrix[g][x] != null ? data.matrix[g][x].toFixed(3) : '—') + '</td>').join('') + '</tr>';
    });
    $('ablationTable').innerHTML = t + '</tbody></table>';
  }

  /* ---------------- 体检卡（Enh-4）与指标切换（Enh-1） ---------------- */
  function makeHealthReport(domain, issues, severity, note) {
    return {
      domain,
      conclusion: issues.length ? '发现 ' + issues.length + ' 项问题' : '体检通过',
      severity,
      note: note || '',
      issues
    };
  }

  function inspectAgreement(text) {
    const rows = parseCSV(text);
    const issues = [];
    const missing = [];
    const idCounts = {};
    let hasId = false;
    const head = rows.length ? rows[0].map((s) => s.toLowerCase()) : [];
    const hasHeader = head.includes('rater_a') && head.includes('rater_b');
    let idx = { id: 0, a: 1, b: 2 };
    if (hasHeader) {
      idx.id = head.indexOf('item_id') >= 0 ? head.indexOf('item_id') : 0;
      idx.a = head.indexOf('rater_a');
      idx.b = head.indexOf('rater_b');
    }
    const start = hasHeader ? 1 : 0;
    rows.slice(start).forEach((r, i) => {
      const lineNo = i + start + 1;
      const raw = r.join(',');
      const id = r.length > idx.id ? r[idx.id] : '';
      const va = r.length > idx.a ? r[idx.a] : '';
      const vb = r.length > idx.b ? r[idx.b] : '';
      if (r.length <= Math.max(idx.a, idx.b, idx.id) || !id || !va || !vb) {
        missing.push({ label: '第 ' + lineNo + ' 行', detail: raw });
      }
      if (id) { hasId = true; idCounts[id] = (idCounts[id] || 0) + 1; }
    });
    if (missing.length) {
      issues.push({ type: '缺失值', count: missing.length, items: missing });
    }
    if (hasId) {
      const dups = Object.keys(idCounts).filter((k) => idCounts[k] >= 2);
      if (dups.length) {
        issues.push({
          type: '重复 item_id',
          count: dups.length,
          items: dups.map((d) => ({ label: d, detail: '出现 ' + idCounts[d] + ' 次' }))
        });
      }
    }
    return makeHealthReport('agreement', issues, 'warning');
  }

  function inspectAblation(parsed) {
    const issues = [];
    const missing = [], badValue = [];
    (parsed.skipped || []).forEach((s) => {
      if (s.reason === 'value 非数值') badValue.push({ label: '第 ' + s.line + ' 行', detail: s.raw });
      else missing.push({ label: '第 ' + s.line + ' 行', detail: s.raw });
    });
    if (missing.length) issues.push({ type: '缺失值', count: missing.length, items: missing });
    if (badValue.length) issues.push({ type: '非数值取值', count: badValue.length, items: badValue });
    const combo = {};
    parsed.records.forEach((r) => {
      const key = r.group + ' / ' + r.tier + ' / ' + r.metric;
      combo[key] = (combo[key] || 0) + 1;
    });
    const dups = Object.keys(combo).filter((k) => combo[k] >= 2);
    if (dups.length) {
      issues.push({
        type: '重复记录',
        count: dups.length,
        items: dups.map((d) => ({ label: d, detail: '出现 ' + combo[d] + ' 次' }))
      });
    }
    return makeHealthReport('ablation', issues, 'warning');
  }

  function renderHealthCard(containerId, report) {
    const box = $(containerId);
    if (!report) { box.innerHTML = ''; return; }
    let html = '';
    if (report.severity === 'blocking') {
      html = '<div class="alert"><strong>数据体检未通过：</strong>' + esc(report.note) + '</div>';
    } else if (!report.issues.length) {
      html = '<div class="alert ok"><strong>数据体检：</strong>' + esc(report.conclusion) + '，未发现缺失值、异常取值或重复记录。</div>';
    } else {
      html = '<div class="alert"><strong>数据体检：</strong>' + esc(report.conclusion) + '（以下问题仅作提示，不影响审计与看板结果）</div>';
      report.issues.forEach((iss) => {
        const shown = iss.items.slice(0, HEALTH_DETAIL_LIMIT)
          .map((it) => esc(it.label) + '：' + esc(it.detail)).join('；');
        const more = iss.items.length > HEALTH_DETAIL_LIMIT ? '……等共 ' + iss.items.length + ' 处' : '';
        html += '<div class="alert">' + esc(iss.type) + '（' + iss.count + ' 处）：' + shown + more + '</div>';
      });
    }
    box.innerHTML = html;
  }

  function fillMetricSwitcher(metrics, selected) {
    $('metricSwitcher').innerHTML = metrics.map((m) =>
      '<option value="' + esc(m) + '"' + (m === selected ? ' selected' : '') + '>' + esc(m) + '</option>'
    ).join('');
  }

  function applyAblationMetric(metric) {
    if (!state.ablationRecords.length) return;
    state.ablation = buildAblation(state.ablationRecords, metric);
    renderAblation();
  }

  /* ---------------- 模块 3：投稿清单 ---------------- */
  function loadChecklist() {
    try { return JSON.parse(localStorage.getItem('lablens_checklist_v1') || '{}') || {}; }
    catch (e) { return {}; }
  }
  function saveChecklist() {
    try { localStorage.setItem('lablens_checklist_v1', JSON.stringify(state.checklist)); } catch (e) { /* 隐私模式下忽略 */ }
  }
  function renderChecklist() {
    $('checklist').innerHTML = CHECKLIST_ITEMS.map((it) =>
      '<label class="check-item"><input type="checkbox" data-id="' + it.id + '"' + (state.checklist[it.id] ? ' checked' : '') + '>' +
      '<span><strong>' + esc(it.title) + '</strong><small>' + esc(it.desc) + '</small></span></label>'
    ).join('');
    Array.prototype.forEach.call($('checklist').querySelectorAll('input'), (box) => {
      box.addEventListener('change', () => {
        state.checklist[box.dataset.id] = box.checked;
        saveChecklist();
        updateProgress();
      });
    });
    updateProgress();
  }
  function updateProgress() {
    const done = CHECKLIST_ITEMS.filter((it) => state.checklist[it.id]).length;
    const total = CHECKLIST_ITEMS.length;
    $('checkProgressText').textContent = done + ' / ' + total;
    $('checkProgressBar').style.width = (total ? done / total * 100 : 0) + '%';
  }

  /* ---------------- 导入 / 导出 ---------------- */
  function loadAgreement(text) {
    const rows = parseAgreement(text);
    if (!rows.length) {
      showError('agreementError', AGREEMENT_FORMAT_HINT);
      state.agreementHealth = makeHealthReport('agreement', [], 'blocking', AGREEMENT_FORMAT_HINT);
      renderHealthCard('agreementHealth', state.agreementHealth);
      return;
    }
    hideError('agreementError');
    state.agreementText = text;
    preview(text, $('agreementPreview'));
    state.agreement = computeAgreement(rows);
    renderAgreement();
    state.agreementHealth = inspectAgreement(text);
    renderHealthCard('agreementHealth', state.agreementHealth);
  }
  function loadAblation(text) {
    const parsed = parseAblation(text);
    if (!parsed.records.length) {
      showError('ablationError', ABLATION_FORMAT_HINT);
      state.ablationHealth = makeHealthReport('ablation', [], 'blocking', ABLATION_FORMAT_HINT);
      renderHealthCard('ablationHealth', state.ablationHealth);
      return;
    }
    hideError('ablationError');
    state.ablationText = text;
    preview(text, $('ablationPreview'));
    state.ablationRecords = parsed.records;
    state.ablationSkipped = parsed.skipped;
    state.ablation = buildAblation(parsed.records);
    fillMetricSwitcher(state.ablation.metrics, state.ablation.metric);
    renderAblation();
    state.ablationHealth = inspectAblation(parsed);
    renderHealthCard('ablationHealth', state.ablationHealth);
  }
  function loadDemoAll() {
    loadAgreement(DEMO_AGREEMENT_TEXT);
    loadAblation(DEMO_ABLATION_TEXT);
    switchTab('agreement');
  }
  function readFile(input, cb) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result));
    reader.readAsText(file, 'utf-8');
  }
  function downloadDisagreements() {
    if (!state.agreement || !state.agreement.conflicts.length) return;
    const lines = ['item_id,rater_a,rater_b'].concat(state.agreement.conflicts.map((r) =>
      [r.id, r.a, r.b].map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')
    ));
    download('LabLens_冲突样本.csv', lines.join('\n'), 'text/csv;charset=utf-8');
  }
  function downloadAblation() {
    if (!state.ablationText) return;
    download('LabLens_消融结果.csv', state.ablationText, 'text/csv;charset=utf-8');
  }
  function downloadChecklist() {
    const lines = ['# 投稿合规清单', '', '> 由 LabLens 生成，勾选状态仅保存在本地浏览器。', ''];
    CHECKLIST_ITEMS.forEach((it) => {
      lines.push('- [' + (state.checklist[it.id] ? 'x' : ' ') + '] **' + it.title + '** — ' + it.desc);
    });
    download('LabLens_投稿合规清单.md', lines.join('\n'), 'text/markdown;charset=utf-8');
  }
  function downloadReport() {
    const a = state.agreement, b = state.ablation;
    const lines = ['# LabLens 科研数据体检报告', '', '生成时间：' + new Date().toLocaleString('zh-CN'), ''];
    lines.push('## 1. 标注一致性审计');
    if (a && a.n) {
      lines.push('- Gwet\'s AC1：**' + (a.ac1Valid ? a.ac1.toFixed(3) : '—') + '**');
      lines.push('- 观测一致率：' + (a.pa * 100).toFixed(1) + '%');
      lines.push('- 样本数：' + a.n + '，类别数：' + a.cats.length);
      lines.push('- 待复核冲突样本：' + a.conflicts.length + ' 条');
      lines.push('', '**混淆矩阵明细**（行 = 标注者 A，列 = 标注者 B）', '');
      lines.push('| A \\ B | ' + a.cats.map((c) => mdEscapeCell(c)).join(' | ') + ' |');
      lines.push('|---|' + a.cats.map(() => '---|').join(''));
      a.cats.forEach((row) => {
        lines.push('| ' + mdEscapeCell(row) + ' | ' + a.cats.map((col) => a.conf[row][col]).join(' | ') + ' |');
      });
      lines.push('', '**各类别一致率明细**', '');
      lines.push('| 类别 | 一致数 | 并集数 | 一致率 |');
      lines.push('|---|---|---|---|');
      a.perClass.forEach((c) => {
        lines.push('| ' + mdEscapeCell(c.cat) + ' | ' + c.agree + ' | ' + c.union + ' | ' + (c.rate * 100).toFixed(0) + '% |');
      });
    } else {
      lines.push('- 未加载数据');
      lines.push('- 明细：暂无数据');
    }
    lines.push('', '## 2. 消融实验看板');
    if (b && b.groups.length) {
      lines.push('- 指标：' + mdEscapeCell(b.metric) + '，分组：' + b.groups.map((g) => mdEscapeCell(g)).join(' / '));
      lines.push('- 遮挡等级：' + b.tiers.map((t) => mdEscapeCell(t)).join(' → '));
      if (b.anomalies.length) {
        b.anomalies.forEach((x) => lines.push('- 回弹：' + mdEscapeCell(x.group) + ' ' + mdEscapeCell(x.from) + '→' + mdEscapeCell(x.to) + '（+' + x.delta.toFixed(3) + '）'));
      } else lines.push('- 未发现非单调回弹');
    } else lines.push('- 未加载数据');
    lines.push('', '## 3. 投稿合规清单');
    CHECKLIST_ITEMS.forEach((it) => lines.push('- [' + (state.checklist[it.id] ? 'x' : ' ') + '] ' + it.title));
    lines.push('', '> 注：示例数据仅用于功能演示，不代表真实实验结果。');
    download('LabLens_体检报告.md', lines.join('\n'), 'text/markdown;charset=utf-8');
  }

  function switchTab(name) {
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), (t) => {
      t.classList.toggle('active', t.dataset.tab === name);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.panel'), (p) => {
      p.classList.toggle('active', p.id === 'panel-' + name);
    });
  }

  /* ---------------- 事件绑定 ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), (t) => {
    t.addEventListener('click', () => switchTab(t.dataset.tab));
  });
  $('loadDemoAll').addEventListener('click', loadDemoAll);
  $('exportAll').addEventListener('click', downloadReport);
  $('runAgreement').addEventListener('click', () => {
    if (!state.agreementText) { alert('请先选择 CSV 文件。'); return; }
    loadAgreement(state.agreementText);
  });
  $('fileAgreement').addEventListener('change', (e) => readFile(e.target, loadAgreement));
  $('runAblation').addEventListener('click', () => {
    if (!state.ablationText) { alert('请先选择 CSV 文件。'); return; }
    loadAblation(state.ablationText);
  });
  $('fileAblation').addEventListener('change', (e) => readFile(e.target, loadAblation));
  $('exportDisagreements').addEventListener('click', downloadDisagreements);
  $('exportAblation').addEventListener('click', downloadAblation);
  $('exportChecklist').addEventListener('click', downloadChecklist);
  $('metricSwitcher').addEventListener('change', (e) => applyAblationMetric(e.target.value));

  /* ---------------- 初始化 ---------------- */
  renderChecklist();
  loadDemoAll();
})();
