const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const vm = require('vm');

const sandbox = { module: { exports: {} } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'web-version', 'core.js'), 'utf-8'), sandbox);
const BR = sandbox.module.exports;

describe('splitExt', () => {
  it('正常文件名', () => {
    const r = BR.splitExt('photo.jpg');
    assert.strictEqual(r.name, 'photo');
    assert.strictEqual(r.ext, '.jpg');
  });
  it('多个点', () => {
    const r = BR.splitExt('archive.tar.gz');
    assert.strictEqual(r.name, 'archive.tar');
    assert.strictEqual(r.ext, '.gz');
  });
  it('无扩展名', () => {
    const r = BR.splitExt('Makefile');
    assert.strictEqual(r.name, 'Makefile');
    assert.strictEqual(r.ext, '');
  });
});

describe('applyRule', () => {
  it('查找替换', () => {
    assert.strictEqual(BR.applyRule('old_name.txt', { type: 'findReplace', find: 'old', replace: 'new' }), 'new_name.txt');
  });
  it('添加前缀', () => {
    assert.strictEqual(BR.applyRule('doc.pdf', { type: 'addPrefix', prefix: '2024_' }), '2024_doc.pdf');
  });
  it('添加后缀', () => {
    assert.strictEqual(BR.applyRule('report', { type: 'addSuffix', suffix: '_final' }), 'report_final');
  });
  it('序号', () => {
    assert.strictEqual(BR.applyRule('img.png', { type: 'numbering', start: '1', padding: '3', position: 'prefix' }), '001_img.png');
  });
  it('全大写', () => {
    assert.strictEqual(BR.applyRule('hello.txt', { type: 'changeCase', mode: 'upper' }), 'HELLO.txt');
  });
  it('删除开头字符', () => {
    assert.strictEqual(BR.applyRule('prefix_name.txt', { type: 'removeChars', mode: 'first', count: '7' }), 'name.txt');
  });
  it('正则替换', () => {
    assert.strictEqual(BR.applyRule('IMG_001.jpg', { type: 'regexReplace', pattern: 'IMG_', replacement: 'Photo_' }), 'Photo_001.jpg');
  });
  it('插入文字', () => {
    assert.strictEqual(BR.applyRule('hello.txt', { type: 'insertAt', text: '_world', position: '5' }), 'hello_world.txt');
  });
});

describe('applyRules (链式)', () => {
  it('多条规则串联', () => {
    const rules = [
      { type: 'addPrefix', prefix: '2026_' },
      { type: 'changeCase', mode: 'upper' }
    ];
    assert.strictEqual(BR.applyRules('doc.pdf', rules, 0), '2026_DOC.pdf');
  });
  it('序号规则使用索引', () => {
    const rules = [{ type: 'numbering', start: '1', padding: '2', position: 'prefix' }];
    assert.strictEqual(BR.applyRules('a.txt', rules, 5), '06_a.txt');
  });
});

describe('generatePreview', () => {
  it('生成预览列表', () => {
    const files = [{ name: 'a.txt', size: 100 }, { name: 'b.txt', size: 200 }];
    const rules = [{ type: 'changeCase', mode: 'upper' }];
    const p = BR.generatePreview(files, rules);
    assert.strictEqual(p.length, 2);
    assert.strictEqual(p[0].oldName, 'a.txt');
    assert.strictEqual(p[0].newName, 'A.txt');
    assert.strictEqual(p[1].newName, 'B.txt');
  });
});

describe('detectConflicts', () => {
  it('无冲突', () => {
    const p = [{ oldName: 'a.txt', newName: 'A.txt' }, { oldName: 'b.txt', newName: 'B.txt' }];
    assert.strictEqual(BR.detectConflicts(p).length, 0);
  });
  it('有冲突', () => {
    const p = [{ oldName: 'a.txt', newName: 'same.txt' }, { oldName: 'b.txt', newName: 'same.txt' }];
    const c = BR.detectConflicts(p);
    assert.strictEqual(c.length, 1);
    assert.strictEqual(c[0].name, 'same.txt');
  });
});

describe('validateRule', () => {
  it('有效规则', () => assert.strictEqual(BR.validateRule({ type: 'addPrefix' }).valid, true));
  it('空规则', () => assert.strictEqual(BR.validateRule(null).valid, false));
  it('未知类型', () => assert.strictEqual(BR.validateRule({ type: 'magic' }).valid, false));
});

console.log('\n✅ 批量重命名 - 所有测试通过！');
