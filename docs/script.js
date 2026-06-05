const BR = window.BatchRename;

// ========== DOM ==========
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const fileBar = document.getElementById('fileBar');
const fileCount = document.getElementById('fileCount');
const clearFilesBtn = document.getElementById('clearFilesBtn');
const rulesSection = document.getElementById('rulesSection');
const rulesList = document.getElementById('rulesList');
const addRuleBtn = document.getElementById('addRuleBtn');
const previewSection = document.getElementById('previewSection');
const previewBody = document.getElementById('previewBody');
const downloadBtn = document.getElementById('downloadBtn');
const conflictWarn = document.getElementById('conflictWarn');

// ========== 状态 ==========
let files = [];
let rules = [];

// ========== 默认规则模板 ==========
const DEFAULT_RULE = { type: 'findReplace', find: '', replace: '', prefix: '', suffix: '', start: '1', padding: '2', position: 'prefix', mode: 'first', count: '0', pattern: '', replacement: '', text: '' };

// ========== 文件处理 ==========
dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', e => {
  e.preventDefault(); dropZone.classList.remove('dragover');
  handleFiles(e.dataTransfer.files);
});
fileInput.addEventListener('change', () => { handleFiles(fileInput.files); fileInput.value = ''; });

function handleFiles(fileList) {
  files = [...fileList];
  refresh();
}

clearFilesBtn.addEventListener('click', () => { files = []; rules = []; refresh(); });

// ========== 规则管理 ==========
addRuleBtn.addEventListener('click', () => {
  rules.push({ ...DEFAULT_RULE });
  renderRules();
  updatePreview();
});

function updateRule(index, field, value) {
  rules[index] = { ...rules[index], [field]: value };
  updatePreview();
}

function removeRule(index) {
  rules.splice(index, 1);
  renderRules();
  updatePreview();
}

function renderRules() {
  if (rules.length === 0) {
    rulesList.innerHTML = '<p style="color:var(--text-secondary);font-size:0.82rem;">还没有规则，点击下方按钮添加</p>';
    return;
  }

  rulesList.innerHTML = rules.map((rule, i) => {
    const typeOpts = Object.entries(BR.RULE_TYPES).map(([k, v]) =>
      `<option value="${k}" ${rule.type === k ? 'selected' : ''}>${v.name}</option>`
    ).join('');

    const paramsHTML = renderRuleParams(rule, i);

    return `
    <div class="rule-item">
      <select onchange="updateRule(${i},'type',this.value)">${typeOpts}</select>
      <div class="rule-params">${paramsHTML}</div>
      <button class="btn-remove-rule" onclick="removeRule(${i})">✕</button>
    </div>`;
  }).join('');
}

function renderRuleParams(rule, i) {
  switch (rule.type) {
    case 'findReplace':
      return `<input value="${escapeAttr(rule.find)}" placeholder="查找" onchange="updateRule(${i},'find',this.value)">
              <input value="${escapeAttr(rule.replace)}" placeholder="替换为" onchange="updateRule(${i},'replace',this.value)">`;
    case 'addPrefix':
      return `<input value="${escapeAttr(rule.prefix)}" placeholder="前缀" onchange="updateRule(${i},'prefix',this.value)">`;
    case 'addSuffix':
      return `<input value="${escapeAttr(rule.suffix)}" placeholder="后缀" onchange="updateRule(${i},'suffix',this.value)">`;
    case 'numbering':
      return `<input value="${rule.start}" type="number" placeholder="起始" style="width:60px" onchange="updateRule(${i},'start',this.value)">
              <input value="${rule.padding}" type="number" placeholder="位数" style="width:50px" onchange="updateRule(${i},'padding',this.value)">
              <select onchange="updateRule(${i},'position',this.value)">
                <option value="prefix" ${rule.position==='prefix'?'selected':''}>名前</option>
                <option value="suffix" ${rule.position==='suffix'?'selected':''}>名后</option>
              </select>`;
    case 'changeCase':
      return `<select onchange="updateRule(${i},'mode',this.value)">
                <option value="upper" ${rule.mode==='upper'?'selected':''}>全大写</option>
                <option value="lower" ${rule.mode==='lower'?'selected':''}>全小写</option>
                <option value="title" ${rule.mode==='title'?'selected':''}>首字母大写</option>
                <option value="camel" ${rule.mode==='camel'?'selected':''}>驼峰命名</option>
              </select>`;
    case 'removeChars':
      return `<select onchange="updateRule(${i},'mode',this.value)">
                <option value="first" ${rule.mode==='first'?'selected':''}>从开头删</option>
                <option value="last" ${rule.mode==='last'?'selected':''}>从末尾删</option>
              </select>
              <input value="${rule.count}" type="number" placeholder="字符数" style="width:60px" onchange="updateRule(${i},'count',this.value)">`;
    case 'regexReplace':
      return `<input value="${escapeAttr(rule.pattern)}" placeholder="正则" onchange="updateRule(${i},'pattern',this.value)">
              <input value="${escapeAttr(rule.replacement)}" placeholder="替换" onchange="updateRule(${i},'replacement',this.value)">`;
    case 'insertAt':
      return `<input value="${escapeAttr(rule.text)}" placeholder="插入文字" onchange="updateRule(${i},'text',this.value)">
              <input value="${rule.position}" type="number" placeholder="位置" style="width:55px" onchange="updateRule(${i},'position',this.value)">`;
    default:
      return '';
  }
}

// ========== 预览更新 ==========
function updatePreview() {
  if (files.length === 0) return;

  const preview = BR.generatePreview(files, rules);
  const conflicts = BR.detectConflicts(preview);

  conflictWarn.style.display = conflicts.length > 0 ? 'inline' : 'none';

  const conflictNames = new Set(conflicts.flatMap(c => [c.name]));

  previewBody.innerHTML = preview.map(p => {
    const isConflict = conflictNames.has(p.newName);
    const size = p.size ? (p.size < 1024 ? p.size + ' B' : p.size < 1048576 ? (p.size/1024).toFixed(1) + ' KB' : (p.size/1048576).toFixed(1) + ' MB') : '-';
    return `
    <tr class="${isConflict ? 'conflict-row' : ''}">
      <td class="old-name" title="${escapeAttr(p.oldName)}">${escapeHTML(p.oldName)}</td>
      <td class="arrow">→</td>
      <td class="new-name" title="${escapeAttr(p.newName)}">${escapeHTML(p.newName)}</td>
      <td class="size">${size}</td>
    </tr>`;
  }).join('');
}

// ========== 下载 ==========
downloadBtn.addEventListener('click', async () => {
  if (files.length === 0) return;

  downloadBtn.disabled = true;
  downloadBtn.textContent = '⏳ 打包中…';

  try {
    const preview = BR.generatePreview(files, rules);
    const conflicts = BR.detectConflicts(preview);
    if (conflicts.length > 0) {
      if (!confirm(`发现 ${conflicts.length} 个命名冲突，重名文件将相互覆盖。确定继续？`)) {
        downloadBtn.disabled = false;
        downloadBtn.textContent = '📥 下载全部';
        return;
      }
    }

    // 用 JSZip 打包
    const zip = new JSZip();
    for (let i = 0; i < files.length; i++) {
      zip.file(preview[i].newName, files[i]);
    }

    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, 'renamed_files.zip');

    showToast('✅ 下载完成！');
  } catch (e) {
    showToast('❌ ' + e.message);
  } finally {
    downloadBtn.disabled = false;
    downloadBtn.textContent = '📥 下载全部';
  }
});

// ========== 刷新 ==========
function refresh() {
  fileCount.textContent = files.length + ' 个文件';
  fileBar.style.display = files.length > 0 ? 'flex' : 'none';
  rulesSection.style.display = files.length > 0 ? 'block' : 'none';
  previewSection.style.display = files.length > 0 ? 'block' : 'none';

  if (files.length === 0) {
    dropZone.style.display = 'block';
  }

  renderRules();
  updatePreview();
}

// ========== 工具 ==========
function escapeHTML(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function escapeAttr(s) { return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function showToast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2500);
}

// ========== 全局函数 ==========
window.updateRule = updateRule;
window.removeRule = removeRule;

refresh();
