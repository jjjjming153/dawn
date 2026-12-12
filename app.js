/* Dawn · app shell: routing, navigation, storage UI, event delegation */
(function () {
  'use strict';

  var MODULES = [
    { key: 'home', label: '首页总览', icon: 'home', group: 'overview', view: ViewsHome },
    { key: 'today', label: '今日计划', icon: 'calendar', group: 'overview', view: ViewsPlan },
    { key: 'study', label: '学习计划', icon: 'book', group: 'study', view: ViewsStudy },
    { key: 'comps', label: '比赛事宜', icon: 'trophy', group: 'study', view: ViewsComps },
    { key: 'exams', label: '考试计划', icon: 'cap', group: 'study', view: ViewsExams },
    { key: 'awards', label: '奖项汇总', icon: 'medal', group: 'study', view: ViewsAwards },
    { key: 'work', label: '工作计划', icon: 'briefcase', group: 'work', view: ViewsWork },
    { key: 'achv', label: '工作成就', icon: 'star', group: 'work', view: ViewsAchieve },
    { key: 'todos', label: '日常待办', icon: 'todo', group: 'daily', view: ViewsTodos },
    { key: 'ents', label: '娱乐计划', icon: 'game', group: 'daily', view: ViewsEnts },
    { key: 'fit', label: '健身锻炼', icon: 'pulse', group: 'daily', view: ViewsFitness },
    { key: 'settings', label: '数据与设置', icon: 'settings', group: 'system', view: ViewsSettings }
  ];

  var GROUPS = [
    { key: 'overview', label: '总览' },
    { key: 'study', label: '学习' },
    { key: 'work', label: '工作' },
    { key: 'daily', label: '日常' },
    { key: 'custom', label: '自定义' },
    { key: 'system', label: '系统' }
  ];

  function customModules() {
    return (Store.state.custom || []).map(function (m) {
      return {
        key: 'custom:' + m.id,
        label: m.name,
        icon: m.icon || 'file',
        group: 'custom',
        view: {
          title: m.name,
          sub: '自定义记录',
          render: function () { return ViewsSettings.renderCustom(m.id); }
        }
      };
    });
  }

  function allModules() {
    return MODULES.concat(customModules());
  }

  var ACTIONS = {};
  var FORMS = {};
  var CHANGES = {};
  var bannerDismissed = (function () {
    try { return localStorage.getItem('dawn.bannerHidden') === '1'; } catch (e) { return false; }
  })();
  var installPrompt = null;

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }

  function installState() {
    if (isStandalone()) return 'installed';
    return installPrompt ? 'ready' : 'unavailable';
  }

  function runInstall() {
    if (!installPrompt) {
      UI.toast('用 Edge/Chrome 打开 http://127.0.0.1:8080，点地址栏的安装图标');
      return;
    }
    installPrompt.prompt();
    if (installPrompt.userChoice && installPrompt.userChoice.then) {
      installPrompt.userChoice.then(function () {
        installPrompt = null;
        render();
      }).catch(function () {});
    }
  }
  var booted = false;

  function todayLeft() {
    var today = U.todayISO();
    return Store.state.todos.filter(function (t) { return t.date === today && !t.done; }).length;
  }

  function routeKey() {
    var key = (location.hash || '#/home').replace(/^#\/?/, '');
    return allModules().some(function (m) { return m.key === key; }) ? key : 'home';
  }

  function renderNav() {
    var current = routeKey();
    var left = todayLeft();
    var nav = document.getElementById('nav');
    nav.innerHTML = GROUPS.map(function (group) {
      var items = group.key === 'custom' ? customModules() : MODULES.filter(function (m) { return m.group === group.key; });
      if (!items.length) return '';
      return '<div class="nav-group"><div class="nav-group-label">' + group.label + '</div>' +
        items.map(function (m) {
          var badge = m.key === 'todos' && left ? '<span class="nav-count">' + left + '</span>' : '';
          return '<button class="nav-item' + (m.key === current ? ' is-active' : '') + '" data-go="' + m.key + '">' +
            '<span class="nav-icon">' + UI.icon(m.icon) + '</span>' +
            '<span class="nav-label">' + m.label + '</span>' + badge +
          '</button>';
        }).join('') + '</div>';
    }).join('');
  }

  function render() {
    var key = routeKey();
    var mod = allModules().filter(function (m) { return m.key === key; })[0];
    if (!mod) { location.hash = '#/home'; return; }
    document.getElementById('pageTitle').textContent = mod.view.title;
    document.getElementById('pageSub').textContent = mod.view.sub || '';
    document.getElementById('view').innerHTML = mod.view.render();
    renderNav();
    renderStorage();
  }

  function renderStorage() {
    var today = U.todayISO();
    document.getElementById('datePill').textContent = U.fmtDate(today) + ' · ' + U.weekdayCN(today);

    var dot = document.getElementById('storeDot');
    var text = document.getElementById('storeText');
    dot.className = 'dot';
    if (Store.fileBroken) {
      dot.className = 'dot is-warn';
      text.textContent = '数据文件写入失败';
    } else if (Store.needsPermission) {
      dot.className = 'dot is-warn';
      text.textContent = '等待授权 data.json';
    } else if (Store.fileHandle) {
      dot.className = 'dot is-on';
      text.textContent = Store.fileHandle.name || 'data.json';
    } else if (!Store.canUseFile()) {
      dot.className = 'dot is-on';
      text.textContent = '浏览器本地存储';
    } else {
      text.textContent = '浏览器本地存储';
    }

    var wrap = document.getElementById('bannerWrap');

    var html = '';
    if (Store.fileBroken) {
      html = '<div class="banner"><b>data.json 写入失败。</b>可能是文件被移动、改名或权限失效，重新连接一下即可；数据仍在浏览器里，不会丢。' +
        '<span class="banner-actions"><button class="btn btn-sm btn-primary" data-action="reconnect">重新连接</button>' +
        '<button class="btn btn-sm" data-action="open-data">数据与备份</button></span></div>';
    } else if (Store.needsPermission) {
      html = '<div class="banner"><b>需要再次允许访问 data.json。</b>浏览器重启后要确认一次，点一下就好。' +
        '<span class="banner-actions"><button class="btn btn-sm btn-primary" data-action="reconnect">继续使用 data.json</button>' +
        '<button class="btn btn-sm" data-action="banner-dismiss">先不用</button></span></div>';
    } else if (!Store.canUseFile() && !bannerDismissed) {
      html = '<div class="banner"><b>数据保存在这个浏览器里。</b>刷新、关闭、重启电脑都不会丢；偶尔导出一次备份，换电脑或清理浏览器时还能找回来。' +
        '<span class="banner-actions"><button class="btn btn-sm" data-action="export-pdf">导出 PDF</button>' +
        '<button class="btn btn-sm btn-ghost" data-action="banner-dismiss">知道了</button></span></div>';
    } else if (!Store.fileHandle && !bannerDismissed) {
      html = '<div class="banner"><b>数据现在只存在浏览器里。</b>连接一个 data.json 后，清理浏览器也不会丢。' +
        '<span class="banner-actions"><button class="btn btn-sm btn-primary" data-action="new-file">新建 data.json</button>' +
        '<button class="btn btn-sm" data-action="connect-file">打开已有的</button>' +
        '<button class="btn btn-sm btn-ghost" data-action="banner-dismiss">先这样</button></span></div>';
    }
    wrap.innerHTML = html;
  }

  function lastBackupText() {
    var stamp = 0;
    try { stamp = Number(localStorage.getItem('dawn.lastExport')) || 0; } catch (e) { stamp = 0; }
    if (!stamp) return '还没有导出过备份';
    var iso = U.toISO(new Date(stamp));
    return '上次备份：' + U.fmtDate(iso) + '（' + U.fmtRelative(iso) + '）';
  }

  function setSaveState(kind, detail) {
    var el = document.getElementById('saveState');
    if (!el) return;
    el.className = 'save-state';
    if (kind === 'saving') { el.classList.add('is-saving'); el.textContent = '保存中…'; }
    else if (kind === 'error') { el.classList.add('is-error'); el.textContent = '保存失败'; }
    else if (kind === 'file') { el.textContent = '已保存到文件'; }
    else if (kind === 'local') { el.textContent = '已保存到本地'; }
    else { el.textContent = '已保存 ' + U.clock(); }
    renderStorage();
  }

  function showError(err) {
    var message = (err && err.message) || '操作没有成功';
    if (err && err.name === 'AbortError') return;
    UI.toast(message, 'error');
  }

  /* ---------- data file handlers ---------- */
  function hasAnyData() {
    var s = Store.state;
    return ['memos', 'todos', 'study', 'work', 'comps', 'exams', 'awards', 'ents'].some(function (key) {
      return s[key] && s[key].length > 0;
    });
  }

  function connectExisting() {
    var guard = hasAnyData()
      ? UI.confirm({
          title: '打开数据文件',
          text: '打开文件会替换当前看到的内容。如果当前数据更要紧，先用「导出备份」存一份。',
          confirmText: '继续打开',
          danger: false
        })
      : Promise.resolve(true);
    guard.then(function (ok) {
      if (!ok) return;
      UI.closeModal();
      return Store.connectExisting().then(function (source) {
        App.refresh();
        UI.toast(source === 'file' ? '已载入 data.json 中的数据' : '已连接 data.json，之后会自动保存');
      });
    }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      showError(err);
    });
  }

  function createFile() {
    UI.closeModal();
    Store.connectNew().then(function () {
      App.refresh();
      UI.toast('data.json 已创建，数据会写进这个文件');
    }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      showError(err);
    });
  }

  function reconnect() {
    Store.resumeFile().then(function (ok) {
      if (ok) {
        App.refresh();
        UI.toast('已重新连接 data.json');
      } else {
        UI.toast('没有拿到文件权限', 'error');
      }
    }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      showError(err);
    });
  }

  /* ---------- panels ---------- */
  function dataPanelHtml() {
    if (!Store.canUseFile()) {
      return '<div class="field"><label>当前存放</label><p class="modal-note data-status"><span class="dot is-on"></span><b>浏览器本地存储</b>，改动自动保存</p></div>' +
        '<p class="modal-note">刷新页面、关闭浏览器、重启电脑都不会丢。浏览器清理数据时会一起清掉，所以建议隔一段时间导出一次备份。</p>' +
        '<div class="data-actions"><div class="data-row">' +
          '<button class="btn btn-primary" type="button" data-action="export-pdf">' + UI.icon('download') + '导出 PDF</button>' +
          '<button class="btn" type="button" data-action="import-backup">' + UI.icon('upload') + '导入备份</button>' +
        '</div>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="export-backup" style="margin-top:8px">导出数据文件（JSON，用于恢复）</button>' +
        '</div>' +
        '<p class="modal-note" style="margin-top:12px" id="lastBackupText">' + U.esc(lastBackupText()) + '</p>' +
        '<p class="modal-note" style="margin-top:6px">换电脑时，在新电脑上打开 Dawn，点「导入备份」选这个文件就能接上。</p>';
    }

    var status = Store.fileHandle
      ? '<span class="dot is-on"></span> <b>' + U.esc(Store.fileHandle.name || 'data.json') + '</b> 已连接'
      : '<span class="dot is-warn"></span> 仅浏览器本地存储，还没有连接数据文件';

    return '<div class="field"><label>当前存放</label><p class="modal-note data-status">' + status + '</p></div>' +
      '<p class="modal-note" style="margin-bottom:14px">数据默认同步写进你选的 data.json 文件，同时浏览器里也留一份。' +
      '换电脑或误删时，用「导出备份」再「导入备份」就能回来。</p>' +
      '<div class="data-actions">' +
        '<button class="btn btn-primary" type="button" data-action="new-file">' + UI.icon('file') + '新建 data.json</button>' +
        '<button class="btn" type="button" data-action="connect-file">' + UI.icon('link') + '打开已有的 data.json</button>' +
        '<div class="data-row">' +
          '<button class="btn btn-primary" type="button" data-action="export-pdf">' + UI.icon('download') + '导出 PDF</button>' +
          '<button class="btn" type="button" data-action="import-backup">' + UI.icon('upload') + '导入备份</button>' +
        '</div>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="export-backup" style="margin-top:8px">导出数据文件（JSON，用于恢复）</button>' +
      '</div>' +
      (Store.fileHandle ? '<div class="sep"></div><button class="btn btn-ghost btn-sm" type="button" data-action="forget-file">断开文件，只用浏览器存储</button>' : '');
  }

  function openDataPanel() {
    UI.modal({ title: '数据与备份', body: dataPanelHtml(), hideSubmit: true });
  }

  function openWelcome() {
    var body;
    if (!Store.canUseFile()) {
      body = '<p class="modal-note">Dawn 的数据保存在这个浏览器里，刷新页面、关闭浏览器、重启电脑都不会丢。</p>' +
        '<p class="modal-note" style="margin-top:10px">浏览器出于安全不允许本地网页直接写文件，所以没有「选择 data.json」这一步，这是正常的。</p>' +
        '<p class="modal-note" style="margin-top:10px">备份入口在左下角「数据与备份」，隔一段时间导出一次就好。</p>' +
        '<div style="display:grid;gap:8px;margin-top:16px">' +
          '<button class="btn btn-primary" type="button" data-action="welcome-skip">开始使用</button>' +
        '</div>';
    } else {
      body = '<p class="modal-note">Dawn 的所有内容都存在这台电脑上。建议新建一个 <b>data.json</b>，放在 App 文件夹里即可。' +
        '之后每次改动都会自动写进这个文件，清理浏览器也不怕。</p>' +
        '<div style="display:grid;gap:8px;margin-top:16px">' +
          '<button class="btn btn-primary" type="button" data-action="new-file">新建 data.json</button>' +
          '<button class="btn" type="button" data-action="connect-file">打开已有的 data.json</button>' +
          '<button class="btn btn-ghost" type="button" data-action="welcome-skip">先不用，直接用</button>' +
        '</div>';
    }
    UI.modal({
      title: '欢迎使用 Dawn',
      body: body,
      hideSubmit: true,
      onClose: function () {
        try { localStorage.setItem('dawn.welcomed', '1'); } catch (e) { /* ignore */ }
      }
    });
  }

  /* ---------- global actions ---------- */
  var globalActions = {
    'go': function (data) {
      if (location.hash === '#/' + data.go) { render(); return; }
      location.hash = '#/' + data.go;
    },
    'open-data': openDataPanel,
    'install-pwa': runInstall,
    'manual-save': function () {
      Store.save();
      setSaveState('local');
      UI.toast('已保存 · ' + U.clock());
    },
    'connect-file': connectExisting,
    'new-file': createFile,
    'reconnect': reconnect,
    'export-backup': function () {
      var name = Store.exportBackup();
      try { localStorage.setItem('dawn.lastExport', String(Date.now())); } catch (e) { /* ignore */ }
      var hint = document.getElementById('lastBackupText');
      if (hint) hint.textContent = lastBackupText();
      UI.toast('已导出 ' + name);
    },
    'export-pdf': function () {
      if (!window.DawnPDF) { UI.toast('PDF 组件没有加载', 'error'); return; }
      var file = DawnPDF.render(Store.state);
      var url = URL.createObjectURL(file.blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = file.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      try { localStorage.setItem('dawn.lastExport', String(Date.now())); } catch (e) { /* ignore */ }
      var hint = document.getElementById('lastBackupText');
      if (hint) hint.textContent = lastBackupText();
      UI.toast('已导出 ' + file.filename);
    },
    'import-backup': function () {
      UI.closeModal();
      document.getElementById('importInput').click();
    },
    'forget-file': function () {
      Store.forgetFile().then(function () {
        UI.closeModal();
        App.refresh();
        UI.toast('已断开文件，之后只写浏览器存储');
      });
    },
    'banner-dismiss': function () {
      bannerDismissed = true;
      try { localStorage.setItem('dawn.bannerHidden', '1'); } catch (e) { /* ignore */ }
      renderStorage();
    },
    'welcome-skip': function () {
      UI.closeModal();
      try { localStorage.setItem('dawn.welcomed', '1'); } catch (e) { /* ignore */ }
      renderStorage();
    }
  };

  function collectHandlers() {
    MODULES.forEach(function (m) {
      Object.keys(m.view.actions || {}).forEach(function (k) { ACTIONS[k] = m.view.actions[k]; });
      Object.keys(m.view.forms || {}).forEach(function (k) { FORMS[k] = m.view.forms[k]; });
      Object.keys(m.view.changes || {}).forEach(function (k) { CHANGES[k] = m.view.changes[k]; });
    });
    Object.keys(globalActions).forEach(function (k) { ACTIONS[k] = globalActions[k]; });
  }

  function readForm(form) {
    var out = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.disabled) return;
      if (el.type === 'checkbox') out[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
      else if (el.type === 'number' || el.type === 'range') out[el.name] = el.value === '' ? '' : Number(el.value);
      else out[el.name] = el.value;
    });
    return out;
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var actionEl = ev.target.closest('[data-action]');
      if (actionEl) {
        var name = actionEl.dataset.action;
        if (ACTIONS[name]) {
          ev.preventDefault();
          try { ACTIONS[name](actionEl.dataset, actionEl, ev); } catch (err) { showError(err); }
          return;
        }
      }
      var goEl = ev.target.closest('[data-go]');
      if (goEl) {
        ev.preventDefault();
        globalActions['go']({ go: goEl.dataset.go });
      }
    });

    document.addEventListener('submit', function (ev) {
      var form = ev.target.closest('form[data-form]');
      if (!form) return;
      ev.preventDefault();
      var name = form.dataset.form;
      if (!FORMS[name]) return;
      try { FORMS[name](readForm(form), form); } catch (err) { showError(err); }
    });

    document.addEventListener('change', function (ev) {
      var el = ev.target.closest('[data-change]');
      if (!el) return;
      var name = el.dataset.change;
      if (!CHANGES[name]) return;
      try { CHANGES[name](el.dataset, el); } catch (err) { showError(err); }
    });

    document.getElementById('importInput').addEventListener('change', function (ev) {
      var file = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          Store.importBackup(String(reader.result));
          App.refresh();
          UI.toast('已导入备份');
        } catch (err) { showError(err); }
      };
      reader.readAsText(file);
    });

    window.addEventListener('hashchange', function () {
      render();
      window.scrollTo({ top: 0 });
    });

    document.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === 's') {
        ev.preventDefault();
        globalActions['manual-save']();
      }
    });
  }

  var App = {};
  App.refresh = function () { render(); };
  App.go = function (key) { globalActions['go']({ go: key }); };
  App.installState = installState;
  App.install = runInstall;

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    installPrompt = event;
    var btn = document.getElementById('installBtn');
    if (btn) btn.hidden = false;
    if (document.body.dataset.booted === '1' && routeKey() === 'settings') render();
  });

  window.addEventListener('appinstalled', function () {
    installPrompt = null;
    var btn = document.getElementById('installBtn');
    if (btn) btn.hidden = true;
    UI.toast('Dawn 已安装到这台设备');
  });

  Store.onStatus = function (kind, detail) { setSaveState(kind, detail); };

  function boot() {
    collectHandlers();
    bindEvents();
    Store.loadLocal();
    document.documentElement.dataset.theme = Store.state.settings.theme;
    render();
    document.body.dataset.booted = '1';
    setSaveState('local');

    Store.restoreFile().then(function () {
      booted = true;
      render();
      setSaveState(Store.fileHandle && !Store.needsPermission && !Store.fileBroken ? 'file' : 'local');
      if (!Store.fileHandle && !Store.needsPermission && !Store.fileBroken) {
        var welcomed = false;
        try { welcomed = localStorage.getItem('dawn.welcomed') === '1'; } catch (e) { welcomed = false; }
        if (!welcomed) openWelcome();
      }
    }).catch(function (err) {
      console.error(err);
    });
  }

  window.App = App;
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* file mode or blocked */ });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
