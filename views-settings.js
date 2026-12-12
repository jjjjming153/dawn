/* Dawn · views: data & settings (数据与设置) + custom modules */
(function () {
  'use strict';

  var Settings = { title: '数据与设置', sub: '外观、数据、回收站和自定义模块', actions: {}, forms: {}, changes: {} };

  var THEMES = [
    { key: 'warm', label: '暖白', color: '#f6f3ee' },
    { key: 'sky', label: '浅蓝', color: '#eef4fb' },
    { key: 'mint', label: '浅绿', color: '#eff6f1' },
    { key: 'rose', label: '浅粉', color: '#faf1f1' }
  ];

  var KINDS = {
    todo: '待办', memo: '备忘', plan: '计划', study: '学习目标', work: '工作事项',
    achv: '工作成就', comp: '比赛', exam: '考试', award: '奖项', ent: '娱乐', fit: '训练',
    customEntry: '自定义记录', customModule: '自定义模块'
  };

  var ICONS = [
    { key: 'file', label: '文件' }, { key: 'book', label: '学习' }, { key: 'star', label: '星标' },
    { key: 'pulse', label: '运动' }, { key: 'calendar', label: '日程' }, { key: 'briefcase', label: '工作' },
    { key: 'game', label: '娱乐' }
  ];

  var CUSTOM_ICONS = ICONS.map(function (i) { return i.key; });

  function state() { return Store.state; }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
  }

  function lastBackupText() {
    var stamp = 0;
    try { stamp = Number(localStorage.getItem('dawn.lastExport')) || 0; } catch (e) { stamp = 0; }
    if (!stamp) return '还没有导出过备份';
    var iso = U.toISO(new Date(stamp));
    return '上次备份：' + U.fmtDate(iso) + '（' + U.fmtRelative(iso) + '）';
  }

  function section(title, hint, body) {
    return '<section class="card set-card"><div class="card-h"><h2>' + title + '</h2>' + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>' + body + '</section>';
  }

  function installBlock() {
    var st = window.App ? window.App.installState() : 'unavailable';
    if (st === 'installed') {
      return '<p class="set-line">已经安装，当前在独立窗口里运行。</p>';
    }
    if (st === 'ready') {
      return '<p class="set-line">浏览器已就绪，可以装成独立应用。</p>' +
        '<button class="btn btn-primary btn-sm" type="button" data-action="install-pwa" style="margin-top:8px">立即安装</button>';
    }
    return '<p class="set-line">当前浏览器没有给出安装入口。</p>' +
      '<p class="hint">用 Edge 或 Chrome 打开 http://127.0.0.1:8080，点地址栏右侧的安装图标；或打开菜单 → 应用 → 安装此站点。</p>';
  }

  Settings.applyTheme = applyTheme;

  Settings.render = function () {
    var s = state();
    var kb = (JSON.stringify(s).length / 1024).toFixed(1);

    /* appearance */
    var themes = '<div class="theme-row">' + THEMES.map(function (t) {
      return '<button class="theme-swatch' + (s.settings.theme === t.key ? ' is-on' : '') + '" type="button" ' +
        'data-action="theme-set" data-theme="' + t.key + '">' +
        '<span class="theme-dot" style="background:' + t.color + '"></span>' +
        '<span>' + t.label + '</span>' +
      '</button>';
    }).join('') + '</div>';

    /* data */
    var dataBlock = '<p class="set-line">当前占用约 <b>' + kb + ' KB</b>（浏览器本地存储）</p>' +
      '<p class="set-line">' + U.esc(lastBackupText()) + '</p>' +
      '<div class="data-row" style="margin-top:10px">' +
        '<button class="btn btn-primary" type="button" data-action="export-pdf">' + UI.icon('download') + '导出 PDF</button>' +
        '<button class="btn" type="button" data-action="import-backup">' + UI.icon('upload') + '导入备份</button>' +
      '</div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="export-backup" style="margin-top:8px">导出数据文件（JSON，用于恢复）</button>' +
      '<p class="hint" style="margin-top:8px">PDF 用于查看和打印；要恢复或换设备，请用 JSON 数据文件。</p>';

    /* recycle bin */
    var trash = s.trash.slice(0, 50);
    var trashBody = trash.length
      ? '<div class="trash-list">' + trash.map(function (t) {
          return '<div class="trash-row">' +
            '<span class="trash-kind">' + U.esc(KINDS[t.kind] || t.kind) + '</span>' +
            '<span class="trash-label">' + U.esc(t.label || '未命名') + '</span>' +
            '<span class="trash-time">' + U.esc(U.fmtRelative(U.toISO(new Date(t.deletedAt)))) + '</span>' +
            '<button class="btn btn-sm" type="button" data-action="trash-restore" data-id="' + t.id + '">恢复</button>' +
            '<button class="icon-btn" type="button" data-action="trash-purge" data-id="' + t.id + '" aria-label="彻底删除">' + UI.icon('x') + '</button>' +
          '</div>';
        }).join('') + '</div>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="trash-empty" style="margin-top:8px">清空回收站</button>'
      : '<p class="hint">回收站是空的。删除的待办、计划、比赛、奖项等记录会先放到这里。</p>';

    /* custom modules */
    var modules = s.custom.length
      ? '<div class="trash-list">' + s.custom.map(function (m) {
          return '<div class="trash-row">' +
            '<span class="trash-kind">' + UI.icon(m.icon || 'file') + '</span>' +
            '<span class="trash-label">' + U.esc(m.name) + '<span class="hint"> · ' + m.entries.length + ' 条</span></span>' +
            '<button class="btn btn-sm" type="button" data-go="custom:' + m.id + '">打开</button>' +
            '<button class="icon-btn" type="button" data-action="custom-del" data-id="' + m.id + '" aria-label="删除模块">' + UI.icon('trash') + '</button>' +
          '</div>';
        }).join('') + '</div>'
      : '<p class="hint">还没有自定义模块。比如「读书」「旅行」「理财」，建一个自己的记录本。</p>';

    return '<div class="settings-grid">' +
      section('安装到桌面', '变成一个独立 App', installBlock()) +
      section('外观', '换一个背景色', themes) +
      section('数据', '', dataBlock) +
      '<section class="card set-card">' +
        '<div class="card-h"><h2>回收站</h2><span class="hint">' + s.trash.length + ' 条</span></div>' + trashBody +
      '</section>' +
      '<section class="card set-card">' +
        '<div class="card-h"><h2>自定义模块</h2><span class="hint">' + s.custom.length + ' 个</span></div>' + modules +
        '<button class="btn btn-primary btn-sm" type="button" data-action="custom-create" style="margin-top:10px">新建模块</button>' +
      '</section>' +
    '</div>';
  };

  /* ---------- custom module page ---------- */
  Settings.renderCustom = function (id) {
    var m = state().custom.filter(function (x) { return x.id === id; })[0];
    if (!m) return '<div class="card">' + UI.empty('file', '模块不存在', '可能已经被删除了。') + '</div>';
    var today = U.todayISO();
    var entries = m.entries.slice().sort(function (a, b) {
      if (!!a.done !== !!b.done) return a.done ? 1 : -1;
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    var form = '<form class="quick-add" data-form="custom-entry-add" data-id="' + m.id + '">' +
      '<input class="input" type="date" name="date" value="' + today + '" aria-label="日期" />' +
      '<input type="text" name="title" placeholder="记一条' + U.esc(m.name) + '" autocomplete="off" maxlength="80" />' +
      '<input class="input" name="note" placeholder="备注（可空）" maxlength="120" />' +
      '<button class="btn btn-primary" type="submit">加</button>' +
    '</form>';

    var cards = entries.map(function (e) {
      return '<article class="custom-card' + (e.done ? ' is-done' : '') + '">' +
        '<div class="custom-head">' + UI.check(e.done, 'custom-entry-toggle', { id: m.id, entry: e.id }) +
          '<span class="custom-date">' + U.esc(U.fmtShort(e.date)) + '</span>' +
          '<h3>' + U.esc(e.title) + '</h3>' +
          '<button class="icon-btn" type="button" data-action="custom-entry-del" data-id="' + m.id + '" data-entry="' + e.id + '" aria-label="删除">' + UI.icon('x') + '</button>' +
        '</div>' +
        (e.note ? '<p class="custom-note">' + U.esc(e.note) + '</p>' : '') +
      '</article>';
    }).join('');

    return '<div class="page-actions">' + form + '</div>' +
      (entries.length ? '<div class="custom-grid">' + cards + '</div>'
        : '<div class="card">' + UI.empty(m.icon || 'file', '还没有记录', '在上面的输入框里写一条，回车就存下了。') + '</div>');
  };

  /* ---------- actions ---------- */
  Settings.actions['theme-set'] = function (data) {
    state().settings.theme = data.theme;
    applyTheme(data.theme);
    Store.save();
    App.refresh();
    UI.toast('背景色已切换');
  };

  Settings.actions['trash-restore'] = function (data) {
    var entry = state().trash.filter(function (x) { return x.id === data.id; })[0];
    if (!entry) return;
    var s = state();
    var map = {
      todo: 'todos', memo: 'memos', plan: 'plans', study: 'study', work: 'work',
      achv: 'achievements', comp: 'comps', exam: 'exams', award: 'awards', ent: 'ents', fit: 'fitness'
    };
    var ok = false;
    if (entry.kind === 'customModule') {
      s.custom.push(entry.data); ok = true;
    } else if (entry.kind === 'customEntry') {
      var mod = s.custom.filter(function (m) { return m.id === entry.moduleId; })[0];
      if (mod) { mod.entries.push(entry.data); ok = true; }
    } else if (map[entry.kind]) {
      s[map[entry.kind]].push(entry.data); ok = true;
    }
    if (!ok) { UI.toast('这个模块已经不在了，无法恢复', 'error'); return; }
    s.trash = s.trash.filter(function (x) { return x.id !== data.id; });
    Store.save(); App.refresh();
    UI.toast('已恢复');
  };

  Settings.actions['trash-purge'] = function (data) {
    state().trash = state().trash.filter(function (x) { return x.id !== data.id; });
    Store.save(); App.refresh();
  };

  Settings.actions['trash-empty'] = function () {
    var n = state().trash.length;
    if (!n) return;
    UI.askDelete('清空回收站', '里面的 ' + n + ' 条记录会被彻底删除，不能恢复。', function () {
      state().trash = [];
      Store.save(); App.refresh();
      UI.toast('回收站已清空');
    });
  };

  Settings.actions['custom-create'] = function () {
    UI.modal({
      title: '新建模块',
      body: '<div class="field"><label>模块名称</label><input class="input" name="name" maxlength="20" placeholder="例如：读书、旅行、理财" required /></div>' +
        '<div class="field"><label>图标</label><select class="select" name="icon">' +
          UI.options(ICONS.map(function (i) { return { value: i.key, label: i.label }; }), 'file') +
        '</select></div>' +
        '<p class="modal-note">新模块会出现在左侧「自定义」分组里，用来记自己的条目。</p>',
      onSubmit: function (values) {
        var name = String(values.name || '').trim();
        if (!name) return false;
        state().custom.push({ id: U.uid(), name: name, icon: values.icon || 'file', entries: [] });
        Store.save(); App.refresh();
        UI.toast('模块已创建');
      }
    });
  };

  Settings.actions['custom-del'] = function (data) {
    var m = state().custom.filter(function (x) { return x.id === data.id; })[0];
    if (!m) return;
    UI.askDelete('删除模块', '「' + m.name + '」会连同 ' + m.entries.length + ' 条记录放进回收站，可以从那里恢复。', function () {
      Store.trash('customModule', m.name, m, '');
      state().custom = state().custom.filter(function (x) { return x.id !== data.id; });
      Store.save(); App.refresh();
      UI.toast('已放进回收站');
    });
  };

  Settings.forms['custom-entry-add'] = function (values, form) {
    var m = state().custom.filter(function (x) { return x.id === form.dataset.id; })[0];
    var title = String(values.title || '').trim();
    if (!m || !title) return false;
    m.entries.push({
      id: U.uid(),
      title: title,
      date: U.isValidISO(values.date) ? values.date : U.todayISO(),
      note: values.note || '',
      done: false,
      createdAt: Date.now()
    });
    Store.save(); App.refresh();
    return false;
  };

  Settings.actions['custom-entry-del'] = function (data) {
    var m = state().custom.filter(function (x) { return x.id === data.id; })[0];
    if (!m) return;
    var entry = m.entries.filter(function (e) { return e.id === data.entry; })[0];
    if (!entry) return;
    UI.askDelete('删除记录', '「' + entry.title + '」会放进回收站。', function () {
      Store.trash('customEntry', entry.title, entry, m.id);
      m.entries = m.entries.filter(function (e) { return e.id !== data.entry; });
      Store.save(); App.refresh();
      UI.toast('已放进回收站');
    });
  };

  Settings.actions['custom-entry-toggle'] = function (data) {
    var m = state().custom.filter(function (x) { return x.id === data.id; })[0];
    if (!m) return;
    var entry = m.entries.filter(function (e) { return e.id === data.entry; })[0];
    if (!entry) return;
    entry.done = !entry.done;
    Store.save(); App.refresh();
  };

  window.ViewsSettings = Settings;
})();
