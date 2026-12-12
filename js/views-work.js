/* Dawn · views: work board / competitions */
(function () {
  'use strict';

  function state() { return Store.state; }

  function priorityPill(p) {
    if (!p || p === 'normal') return '<span class="pill">普通</span>';
    if (p === 'high') return '<span class="pill is-high">重要</span>';
    return '<span class="pill is-low">不急</span>';
  }

  function dueHtml(iso, isDone) {
    if (!iso) return '<span class="due">无截止</span>';
    var d = U.daysUntil(iso);
    var cls = isDone ? '' : (d < 0 ? ' is-over' : (d <= 2 ? ' is-soon' : ''));
    return '<span class="due' + cls + '">' + U.esc(U.fmtShort(iso)) + ' 截止</span>';
  }

  /* =========================================================
     WORK
     ========================================================= */
  var Work = { title: '工作计划', sub: '有周期的事，按状态排开看', actions: {}, forms: {}, changes: {} };

  var COLUMNS = [
    { key: 'todo', label: '未开始', dot: '' },
    { key: 'doing', label: '进行中', dot: 'is-active' },
    { key: 'paused', label: '已搁置', dot: 'is-paused' },
    { key: 'done', label: '已完成', dot: 'is-done' }
  ];

  function statusLabel(key) {
    var col = COLUMNS.filter(function (c) { return c.key === key; })[0];
    return col ? col.label : key;
  }

  Work.render = function () {
    var s = state();
    var cols = COLUMNS.map(function (col) {
      var items = U.sortBy(s.work.filter(function (w) { return w.status === col.key; }), 'due');
      var cards = items.map(function (w) {
        return '<article class="work-card' + (w.status === 'done' ? ' is-done' : '') + '">' +
          '<div class="work-top">' + UI.check(w.status === 'done', 'work-toggle', { id: w.id }) +
            priorityPill(w.priority) + dueHtml(w.due, w.status === 'done') + '</div>' +
          '<h4>' + U.esc(w.title) + '</h4>' +
          (w.project ? '<div class="work-project">' + U.esc(w.project) + '</div>' : '') +
          '<div class="progress is-teal"><i style="width:' + w.progress + '%"></i></div>' +
          '<div class="work-foot">' +
            '<span class="work-pct">' + w.progress + '%</span>' +
            '<select class="select" data-change="work-status" data-id="' + w.id + '" aria-label="状态">' +
              UI.options(COLUMNS.map(function (c) { return { value: c.key, label: c.label }; }), w.status) +
            '</select>' +
            '<button class="icon-btn" type="button" data-action="work-edit" data-id="' + w.id + '" aria-label="编辑">' + UI.icon('edit') + '</button>' +
          '</div>' +
          (w.nextStep ? '<div class="next-step">下一步：' + U.esc(w.nextStep) + '</div>' : '') +
        '</article>';
      }).join('');

      return '<section class="board-col"><div class="col-h"><span class="col-dot ' + col.dot + '"></span>' + col.label +
        '<em>' + items.length + '</em>' +
        '<button class="col-add" type="button" data-action="work-add" data-status="' + col.key + '" aria-label="新建">+</button>' +
        '</div>' + (cards || '<p class="hint" style="padding:4px 6px 8px">空着</p>') + '</section>';
    }).join('');

    return '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="work-add">新建工作事项</button>' +
      '<span class="hint">进度在编辑里调，状态用卡片下方的下拉换</span></div>' +
      '<div class="board">' + cols + '</div>';
  };

  function workForm(record, presetStatus) {
    record = record || { title: '', project: '', priority: 'normal', due: '', status: presetStatus || 'todo', progress: 0, nextStep: '', note: '' };
    return '<div class="field"><label>事项名称</label><input class="input" name="title" value="' + U.esc(record.title) + '" maxlength="80" required /></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>所属项目 <span class="hint-line">可留空</span></label><input class="input" name="project" value="' + U.esc(record.project) + '" maxlength="40" /></div>' +
        '<div class="field"><label>优先级</label><select class="select" name="priority">' +
          UI.options([{ value: 'high', label: '重要' }, { value: 'normal', label: '普通' }, { value: 'low', label: '不急' }], record.priority) +
        '</select></div>' +
      '</div>' +
      '<div class="field-row">' +
        '<div class="field"><label>截止日期</label><input class="input" type="date" name="due" value="' + U.esc(record.due) + '" /></div>' +
        '<div class="field"><label>状态</label><select class="select" name="status">' +
          UI.options(COLUMNS.map(function (c) { return { value: c.key, label: c.label }; }), record.status) +
        '</select></div>' +
      '</div>' +
      '<div class="field"><label>进度 <span class="hint-line">' + record.progress + '%</span></label>' +
        '<input type="range" name="progress" min="0" max="100" step="5" value="' + record.progress + '" ' +
          'style="--thumb:#2f6f6a;background:linear-gradient(90deg,#59a49e ' + record.progress + '%,#f1ebe3 ' + record.progress + '%)" /></div>' +
      '<div class="field"><label>下一步做什么 <span class="hint-line">写一句话提醒自己</span></label><input class="input" name="nextStep" value="' + U.esc(record.nextStep) + '" maxlength="80" /></div>' +
      '<div class="field"><label>备注</label><textarea class="textarea" name="note" maxlength="500">' + U.esc(record.note) + '</textarea></div>';
  }

  Work.actions['work-add'] = function (data) {
    UI.modal({
      title: '新建工作事项',
      body: workForm(null, data.status),
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) return false;
        state().work.push({
          id: U.uid(), title: title,
          project: values.project || '',
          priority: values.priority,
          due: values.due || '',
          status: values.status || 'todo',
          progress: U.clamp(Number(values.progress) || 0, 0, 100),
          nextStep: values.nextStep || '',
          note: values.note || ''
        });
        Store.save(); App.refresh();
      }
    });
  };

  Work.actions['work-edit'] = function (data) {
    var w = state().work.filter(function (x) { return x.id === data.id; })[0];
    if (!w) return;
    UI.modal({
      title: '编辑工作事项',
      body: workForm(w),
      footerExtra: '<button class="btn btn-danger" type="button" data-action="work-del" data-id="' + w.id + '" style="margin-right:auto">删除</button>',
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) return false;
        w.title = title;
        w.project = values.project || '';
        w.priority = values.priority;
        w.due = values.due || '';
        w.status = values.status;
        w.progress = U.clamp(Number(values.progress) || 0, 0, 100);
        w.nextStep = values.nextStep || '';
        w.note = values.note || '';
        Store.save(); App.refresh();
      }
    });
  };

  Work.actions['work-del'] = function (data) {
    var w = state().work.filter(function (x) { return x.id === data.id; })[0];
    if (!w) return;
    UI.askDelete('删除工作事项', '「' + w.title + '」会从看板移除，放进回收站。', function () {
      Store.trash('work', w.title, w);
      state().work = state().work.filter(function (x) { return x.id !== data.id; });
      UI.closeModal();
      Store.save(); App.refresh();
      UI.toast('已删除');
    }, function () {
      Work.actions['work-edit']({ id: data.id });
    });
  };

  Work.changes['work-status'] = function (data, el) {
    var w = state().work.filter(function (x) { return x.id === data.id; })[0];
    if (!w) return;
    var prevStatus = w.status;
    var prevProgress = w.progress;
    w.status = el.value;
    if (w.status === 'done') {
      if (prevStatus !== 'done') {
        w.prevStatus = prevStatus;
        w.prevProgress = prevProgress;
      }
      w.progress = 100;
    }
    Store.save(); App.refresh();
  };

  Work.actions['work-toggle'] = function (data) {
    var w = state().work.filter(function (x) { return x.id === data.id; })[0];
    if (!w) return;
    if (w.status === 'done') {
      w.status = (w.prevStatus && w.prevStatus !== 'done') ? w.prevStatus : 'doing';
      w.progress = w.prevProgress;
    } else {
      w.prevStatus = w.status;
      w.prevProgress = w.progress;
      w.status = 'done';
      w.progress = 100;
    }
    Store.save(); App.refresh();
  };

  /* =========================================================
     COMPETITIONS
     ========================================================= */
  var Comps = { title: '比赛事宜', sub: '从报名、备赛到结果，一条线管下来', actions: {}, forms: {} };

  function checklist(items, gid, prefix, label, placeholder) {
    var done = items.filter(function (i) { return i.done; }).length;
    var list = items.length ? items.map(function (item) {
      return '<li class="' + (item.done ? 'is-done' : '') + '">' +
        UI.check(item.done, prefix + '-toggle', { id: gid, item: item.id }) +
        '<span class="task-text">' + U.esc(item.text) + '</span>' +
        '<button class="icon-btn" type="button" data-action="' + prefix + '-del" data-id="' + gid + '" data-item="' + item.id + '" aria-label="删除">' + UI.icon('x') + '</button>' +
      '</li>';
    }).join('') : '<li><span class="hint">还没有项目</span></li>';

    return '<div><div class="sub-h">' + label + ' <span>' + done + ' / ' + items.length + '</span></div>' +
      '<ul class="checklist">' + list + '</ul>' +
      '<form class="task-add" data-form="' + prefix + '-add" data-id="' + gid + '">' +
        '<input name="text" placeholder="' + placeholder + '" maxlength="80" autocomplete="off" />' +
        '<button class="btn btn-sm" type="submit">加</button>' +
      '</form></div>';
  }

  Comps.render = function () {
    var s = state();
    if (!s.comps.length) {
      return '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="comp-add">新建比赛</button></div>' +
        '<div class="card">' + UI.empty('trophy', '还没有登记比赛', '把要参加的比赛记下来，报名截止和材料就不会漏。',
          '<button class="btn btn-primary btn-sm" type="button" data-action="comp-add">新建比赛</button>') + '</div>';
    }

    var cards = s.comps.map(function (c) {
      var countdown = '';
      var dDate = c.date ? U.daysUntil(c.date) : null;
      var dSign = c.signupDeadline ? U.daysUntil(c.signupDeadline) : null;
      if (dDate !== null && dDate >= 0) {
        countdown = '<div class="countdown">距比赛<b>' + (dDate === 0 ? '今天' : dDate + ' 天') + '</b></div>';
      } else if (dDate !== null) {
        countdown = '<div class="countdown">比赛<b>已结束</b></div>';
      } else if (dSign !== null && dSign >= 0) {
        countdown = '<div class="countdown">报名截止<b>' + (dSign === 0 ? '今天' : dSign + ' 天') + '</b></div>';
      }

      var resultText = '';
      if (c.result.rank || c.result.award) {
        resultText = '<span class="result-badge">' + U.esc([c.result.award, c.result.rank].filter(Boolean).join(' · ')) + '</span>';
      }
      if (c.review) resultText += '<span class="result-text">' + U.esc(c.review) + '</span>';

      return '<article class="comp-card">' +
        '<div class="comp-head">' +
          '<div style="flex:1;min-width:0">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<span class="tag tag-comp">' + U.esc(c.level) + '</span>' +
              '<h3>' + U.esc(c.name) + '</h3>' +
            '</div>' +
            '<div class="comp-meta">' +
              (c.date ? '<span>比赛 ' + U.esc(U.fmtDate(c.date)) + ' · ' + U.esc(U.weekdayCN(c.date)) + '</span>' : '<span>比赛日期未定</span>') +
              (c.signupDeadline ? '<span>报名截止 ' + U.esc(U.fmtShort(c.signupDeadline)) + '</span>' : '') +
              (c.place ? '<span>' + U.esc(c.place) + '</span>' : '') +
            '</div>' +
          '</div>' +
          countdown +
          '<button class="icon-btn" type="button" data-action="comp-edit" data-id="' + c.id + '" aria-label="编辑">' + UI.icon('edit') + '</button>' +
        '</div>' +
        '<div class="comp-cols">' +
          checklist(c.materials, c.id, 'comp-mat', '材料清单', '加一条要交的材料') +
          checklist(c.prep, c.id, 'comp-prep', '备赛准备', '加一条备赛任务') +
        '</div>' +
        '<div class="result-box">' +
          (resultText || '<span class="hint">还没记结果</span>') +
          '<span class="spacer"></span>' +
          '<button class="btn btn-sm" type="button" data-action="comp-result" data-id="' + c.id + '">' + (resultText ? '改结果' : '记录结果') + '</button>' +
          (c.result.rank || c.result.award
            ? '<button class="btn btn-sm ' + (c.transferred ? '' : 'btn-primary') + '" type="button" data-action="comp-to-award" data-id="' + c.id + '"' + (c.transferred ? ' disabled' : '') + '>' + (c.transferred ? '已记入奖项' : '记入奖项汇总') + '</button>'
            : '') +
        '</div>' +
      '</article>';
    }).join('');

    return '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="comp-add">新建比赛</button>' +
      '<span class="hint">记下报名截止和材料，备赛清单一项项勾掉</span></div>' +
      '<div class="comp-list">' + cards + '</div>';
  };

  var LEVELS = ['校级', '市级', '省级', '国家级', '国际级', '其他'];

  function compForm(c) {
    c = c || { name: '', level: '校级', signupDeadline: '', date: '', place: '', note: '' };
    return '<div class="field"><label>比赛名称</label><input class="input" name="name" value="' + U.esc(c.name) + '" maxlength="80" required /></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>级别</label><select class="select" name="level">' + UI.options(LEVELS, c.level) + '</select></div>' +
        '<div class="field"><label>比赛日期</label><input class="input" type="date" name="date" value="' + U.esc(c.date) + '" /></div>' +
      '</div>' +
      '<div class="field-row">' +
        '<div class="field"><label>报名截止</label><input class="input" type="date" name="signupDeadline" value="' + U.esc(c.signupDeadline) + '" /></div>' +
        '<div class="field"><label>地点</label><input class="input" name="place" value="' + U.esc(c.place) + '" maxlength="60" /></div>' +
      '</div>' +
      '<div class="field"><label>备注 <span class="hint-line">组队、要求、注意事项</span></label><textarea class="textarea" name="note" maxlength="500">' + U.esc(c.note) + '</textarea></div>';
  }

  Comps.actions['comp-add'] = function () {
    UI.modal({
      title: '新建比赛', body: compForm(null),
      onSubmit: function (values) {
        var name = String(values.name || '').trim();
        if (!name) return false;
        state().comps.push({
          id: U.uid(), name: name, level: values.level || '其他',
          signupDeadline: values.signupDeadline || '', date: values.date || '',
          place: values.place || '', note: values.note || '',
          materials: [], prep: [], result: { rank: '', award: '' }, review: '', transferred: false
        });
        Store.save(); App.refresh();
      }
    });
  };

  Comps.actions['comp-edit'] = function (data) {
    var c = state().comps.filter(function (x) { return x.id === data.id; })[0];
    if (!c) return;
    UI.modal({
      title: '编辑比赛', body: compForm(c),
      footerExtra: '<button class="btn btn-danger" type="button" data-action="comp-del" data-id="' + c.id + '" style="margin-right:auto">删除</button>',
      onSubmit: function (values) {
        var name = String(values.name || '').trim();
        if (!name) return false;
        c.name = name; c.level = values.level; c.date = values.date || '';
        c.signupDeadline = values.signupDeadline || ''; c.place = values.place || ''; c.note = values.note || '';
        Store.save(); App.refresh();
      }
    });
  };

  Comps.actions['comp-del'] = function (data) {
    var c = state().comps.filter(function (x) { return x.id === data.id; })[0];
    if (!c) return;
    UI.askDelete('删除比赛', '「' + c.name + '」连同材料、备赛和结果一起放进回收站。', function () {
      Store.trash('comp', c.name, c);
      state().comps = state().comps.filter(function (x) { return x.id !== data.id; });
      UI.closeModal(); Store.save(); App.refresh();
      UI.toast('已删除');
    }, function () {
      Comps.actions['comp-edit']({ id: data.id });
    });
  };

  function addChecklistItem(values, id, key) {
    var c = state().comps.filter(function (x) { return x.id === id; })[0];
    var text = String(values.text || '').trim();
    if (!c || !text) return;
    c[key].push({ id: U.uid(), text: text, done: false });
    Store.save(); App.refresh();
  }

  Comps.forms['comp-mat-add'] = function (values, form) { addChecklistItem(values, form.dataset.id, 'materials'); return false; };
  Comps.forms['comp-prep-add'] = function (values, form) { addChecklistItem(values, form.dataset.id, 'prep'); return false; };

  function toggleChecklistItem(id, itemId, key) {
    var c = state().comps.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    var item = c[key].filter(function (x) { return x.id === itemId; })[0];
    if (!item) return;
    item.done = !item.done;
    Store.save(); App.refresh();
  }

  Comps.actions['comp-mat-toggle'] = function (d) { toggleChecklistItem(d.id, d.item, 'materials'); };
  Comps.actions['comp-prep-toggle'] = function (d) { toggleChecklistItem(d.id, d.item, 'prep'); };
  Comps.actions['comp-mat-del'] = function (d) {
    var c = state().comps.filter(function (x) { return x.id === d.id; })[0];
    if (c) c.materials = c.materials.filter(function (x) { return x.id !== d.item; });
    Store.save(); App.refresh();
  };
  Comps.actions['comp-prep-del'] = function (d) {
    var c = state().comps.filter(function (x) { return x.id === d.id; })[0];
    if (c) c.prep = c.prep.filter(function (x) { return x.id !== d.item; });
    Store.save(); App.refresh();
  };

  Comps.actions['comp-result'] = function (data) {
    var c = state().comps.filter(function (x) { return x.id === data.id; })[0];
    if (!c) return;
    UI.modal({
      title: '记录比赛结果 · ' + c.name,
      body: '<div class="field-row">' +
          '<div class="field"><label>奖项</label><input class="input" name="award" value="' + U.esc(c.result.award) + '" maxlength="30" placeholder="例如：一等奖" /></div>' +
          '<div class="field"><label>名次</label><input class="input" name="rank" value="' + U.esc(c.result.rank) + '" maxlength="20" placeholder="例如：第 3 名" /></div>' +
        '</div>' +
        '<div class="field"><label>复盘 <span class="hint-line">哪里做得好、下次改什么</span></label><textarea class="textarea" name="review" maxlength="800">' + U.esc(c.review) + '</textarea></div>',
      onSubmit: function (values) {
        c.result = { award: values.award || '', rank: values.rank || '' };
        c.review = values.review || '';
        Store.save(); App.refresh();
      }
    });
  };

  Comps.actions['comp-to-award'] = function (data) {
    var c = state().comps.filter(function (x) { return x.id === data.id; })[0];
    if (!c) return;
    if (c.transferred) { UI.toast('已经记过了'); return; }
    state().awards.push({
      id: U.uid(),
      name: c.name + (c.result.award ? ' · ' + c.result.award : ''),
      level: c.level,
      issuer: '',
      date: c.date || U.todayISO(),
      source: '比赛：' + c.name,
      note: c.review || ''
    });
    c.transferred = true;
    Store.save(); App.refresh();
    UI.toast('已记入奖项汇总');
  };

  window.ViewsWork = Work;
  window.ViewsComps = Comps;
})();
