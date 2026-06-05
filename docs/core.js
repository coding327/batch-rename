/**
 * 文件批量重命名工具 - 核心逻辑
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.BatchRename = factory();
  }
}(this, function () {

  // ========== 规则类型 ==========
  const RULE_TYPES = {
    findReplace: { name: '查找替换', params: ['find', 'replace'] },
    addPrefix: { name: '添加前缀', params: ['prefix'] },
    addSuffix: { name: '添加后缀', params: ['suffix'] },
    numbering: { name: '序号编号', params: ['start', 'padding', 'position'] },
    changeCase: { name: '大小写转换', params: ['mode'] },
    removeChars: { name: '删除字符', params: ['mode', 'count'] },
    regexReplace: { name: '正则替换', params: ['pattern', 'replacement'] },
    insertAt: { name: '插入文字', params: ['text', 'position'] }
  };

  // ========== 分离文件名和扩展名 ==========
  function splitExt(filename) {
    const idx = filename.lastIndexOf('.');
    if (idx <= 0) return { name: filename, ext: '' };
    return { name: filename.substring(0, idx), ext: filename.substring(idx) };
  }

  // ========== 应用单条规则 ==========
  function applyRule(filename, rule) {
    const { name, ext } = splitExt(filename);

    switch (rule.type) {
      case 'findReplace':
        return name.replaceAll(rule.find || '', rule.replace || '') + ext;

      case 'addPrefix':
        return (rule.prefix || '') + name + ext;

      case 'addSuffix':
        return name + (rule.suffix || '') + ext;

      case 'numbering': {
        const start = parseInt(rule.start) || 1;
        const pad = parseInt(rule.padding) || 2;
        const pos = rule.position || 'prefix';
        const num = String(start).padStart(pad, '0');
        return pos === 'prefix' ? `${num}_${name}${ext}` : `${name}_${num}${ext}`;
      }

      case 'changeCase': {
        let newName;
        switch (rule.mode) {
          case 'upper': newName = name.toUpperCase(); break;
          case 'lower': newName = name.toLowerCase(); break;
          case 'title': newName = name.replace(/\b\w/g, c => c.toUpperCase()); break;
          case 'camel': newName = name.replace(/[_\-\s]+(.)/g, (_, c) => c.toUpperCase())
            .replace(/^./, c => c.toLowerCase()); break;
          default: newName = name;
        }
        return newName + ext;
      }

      case 'removeChars': {
        const count = parseInt(rule.count) || 0;
        if (count <= 0) return filename;
        switch (rule.mode) {
          case 'first': return name.substring(count) + ext;
          case 'last': return name.substring(0, Math.max(0, name.length - count)) + ext;
          default: return filename;
        }
      }

      case 'regexReplace': {
        try {
          const re = new RegExp(rule.pattern || '', 'g');
          return name.replace(re, rule.replacement || '') + ext;
        } catch { return filename; }
      }

      case 'insertAt': {
        const pos = parseInt(rule.position) || 0;
        const text = rule.text || '';
        const idx = Math.min(Math.max(0, pos), name.length);
        return name.substring(0, idx) + text + name.substring(idx) + ext;
      }

      default:
        return filename;
    }
  }

  // ========== 应用规则链 ==========
  function applyRules(filename, rules, index) {
    let result = filename;
    for (const rule of rules) {
      // numbering 规则需要索引号
      if (rule.type === 'numbering') {
        result = applyRule(result, { ...rule, start: (parseInt(rule.start) || 1) + (index || 0) });
      } else {
        result = applyRule(result, rule);
      }
    }
    return result;
  }

  // ========== 生成预览 ==========
  function generatePreview(files, rules) {
    return files.map((file, i) => ({
      oldName: file.name,
      newName: applyRules(file.name, rules, i),
      size: file.size
    }));
  }

  // ========== 冲突检测 ==========
  function detectConflicts(preview) {
    const newNames = preview.map(p => p.newName);
    const conflicts = [];
    const seen = new Map();
    for (let i = 0; i < newNames.length; i++) {
      const name = newNames[i];
      if (seen.has(name)) {
        conflicts.push({ index1: seen.get(name), index2: i, name });
      } else {
        seen.set(name, i);
      }
    }
    return conflicts;
  }

  // ========== 规则校验 ==========
  function validateRule(rule) {
    if (!rule || !rule.type) return { valid: false, error: '请选择规则类型' };
    if (!RULE_TYPES[rule.type]) return { valid: false, error: '未知规则类型' };
    return { valid: true, error: null };
  }

  // ========== 暴露 ==========
  return {
    RULE_TYPES,
    splitExt,
    applyRule,
    applyRules,
    generatePreview,
    detectConflicts,
    validateRule
  };
}));
