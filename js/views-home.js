/* Dawn · views: home / todos / study */
(function () {
  'use strict';

  function state() { return Store.state; }

  function tag(text, cls) { return '<span class="tag ' + cls + '">' + U.esc(text) + '</span>'; }

  function statCard(go, label, dotCls, valueHtml, foot, isText) {
    return '<button class="stat" data-go="' + go + '">' +
      '<span class="stat-k"><i class="' + (dotCls || '') + '"></i>' + U.esc(label) + '</span>' +
      '<span class="stat-v' + (isText ? ' is-text' : '') + '">' + valueHtml + '</span>' +
      '<span class="stat-f">' + U.esc(foot) + '</span>' +
    '</button>';
  }

  /* =========================================================
     HOME
     ========================================================= */
  var Home = { title: '首页总览', sub: '今天要做什么，有什么要紧事', actions: {}, forms: {} };

  var calYM = null;

  function shiftMonth(ym, delta) {
    var parts = ym.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1 + delta, 1);
    return d.getFullYear() + '-' + U.pad2(d.getMonth() + 1);
  }

  function calendarCard() {
    var s = state();
    var today = U.todayISO();
    if (!calYM) calYM = today.slice(0, 7);
    var parts = calYM.split('-').map(Number);
    var year = parts[0], month = parts[1];
    var daysInMonth = new Date(year, month, 0).getDate();
    var startDow = (new Date(year, month - 1, 1).getDay() + 6) % 7;

    var counts = {};
    function add(iso) { if (iso) counts[iso] = (counts[iso] || 0) + 1; }
    s.todos.forEach(function (t) { add(t.date); });
    s.plans.forEach(function (p) { add(p.date); });
    s.work.forEach(function (w) { add(w.due); });
    s.exams.forEach(function (e) { add(e.date); });
    s.comps.forEach(function (c) { add(c.date); add(c.signupDeadline); });
    s.ents.forEach(function (e) { add(e.targetDate); });

    var dows = ['一', '二', '三', '四', '五', '六', '日'];
    var head = dows.map(function (d) { return '<span class="cal-dow">' + d + '</span>'; }).join('');
    var cells = '';
    var day = 1;
    var rows = Math.ceil((startDow + daysInMonth) / 7);
    for (var i = 0; i < rows * 7; i++) {
      if (i < startDow || day > daysInMonth) {
        cells += '<span class="cal-cell is-empty"></span>';
        continue;
      }
      var iso = calYM + '-' + U.pad2(day);
      var count = counts[iso] || 0;
      var cls = 'cal-cell' + (iso === today ? ' is-today' : '') + (count ? ' has-items' : '');
      cells += '<span class="' + cls + '" data-date="' + iso + '" title="' + iso + (count ? ' · ' + count + ' 项' : '') + '">' +
        '<span class="cal-day">' + day + '</span>' + (count ? '<i class="cal-dot"></i>' : '') + '</span>';
      day++;
    }

    return '<section class="card cal-card">' +
      '<div class="cal-head">' +
        '<button class="cal-nav" type="button" data-action="cal-prev" aria-label="上个月">‹</button>' +
        '<span class="cal-title">' + year + ' 年 ' + month + ' 月</span>' +
        '<button class="cal-nav" type="button" data-action="cal-next" aria-label="下个月">›</button>' +
      '</div>' +
      '<div class="cal-grid">' + head + cells + '</div>' +
      '<div class="cal-legend"><i class="cal-dot"></i> 有安排的日子</div>' +
    '</section>';
  }

  Home.render = function () {
    var s = state();
    var today = U.todayISO();
    var todayWD = ((new Date().getDay() + 6) % 7) + 1;
    var overdue = [];
    var todayItems = [];
    var soon = [];

    s.todos.forEach(function (t) {
      if (t.done) return;
      var d = U.diffDays(t.date, today);
      if (d < 0) {
        overdue.push({ tag: '待办', cls: 'tag-todo', title: t.title, meta: [t.time, U.fmtRelative(t.date)].filter(Boolean).join(' · '), go: 'todos' });
      } else if (d === 0) {
        todayItems.push({ tag: '待办', cls: 'tag-todo', title: t.title, meta: [t.time, t.priority === 'high' ? '重要' : ''].filter(Boolean).join(' · '), go: 'todos' });
      } else if (d <= 7) {
        soon.push({ date: t.date, tag: '待办', cls: 'tag-todo', title: t.title, go: 'todos' });
      }
    });

    s.work.forEach(function (w) {
      if (w.status === 'done' || !w.due) return;
      var d = U.diffDays(w.due, today);
      if (d < 0) {
        overdue.push({ tag: '工作', cls: 'tag-work', title: w.title, meta: U.fmtRelative(w.due) + '截止', go: 'work' });
      } else if (d === 0) {
        todayItems.push({ tag: '工作', cls: 'tag-work', title: w.title, meta: '今天截止', go: 'work' });
      } else if (d <= 7) {
        soon.push({ date: w.due, tag: '工作', cls: 'tag-work', title: w.title, go: 'work' });
      }
    });

    s.exams.forEach(function (e) {
      if (!e.date) return;
      var d = U.diffDays(e.date, today);
      if (d === 0) todayItems.push({ tag: '考试', cls: 'tag-exam', title: e.name, meta: e.time || '今天', go: 'exams' });
      else if (d > 0 && d <= 14) soon.push({ date: e.date, tag: '考试', cls: 'tag-exam', title: e.name, go: 'exams' });
    });

    s.comps.forEach(function (c) {
      var seen = false;
      if (c.date) {
        var d = U.diffDays(c.date, today);
        if (d === 0) { todayItems.push({ tag: '比赛', cls: 'tag-comp', title: c.name, meta: '今天比赛', go: 'comps' }); seen = true; }
        else if (d > 0 && d <= 7) { soon.push({ date: c.date, tag: '比赛', cls: 'tag-comp', title: c.name, go: 'comps' }); seen = true; }
      }
      if (!seen && c.signupDeadline) {
        var sd = U.diffDays(c.signupDeadline, today);
        if (sd >= 0 && sd <= 7) soon.push({ date: c.signupDeadline, tag: '报名', cls: 'tag-comp', title: c.name + ' 报名截止', go: 'comps' });
        else if (sd < 0 && sd >= -7) overdue.push({ tag: '报名', cls: 'tag-comp', title: c.name + ' 报名已截止', meta: U.fmtRelative(c.signupDeadline), go: 'comps' });
      }
    });

    s.ents.forEach(function (e) {
      if (!e.targetDate || e.status === '已完成') return;
      var d = U.diffDays(e.targetDate, today);
      if (d === 0) todayItems.push({ tag: '娱乐', cls: 'tag-ent', title: e.title, meta: '今天安排', go: 'ents' });
      else if (d > 0 && d <= 7) soon.push({ date: e.targetDate, tag: '娱乐', cls: 'tag-ent', title: e.title, go: 'ents' });
    });

    s.study.forEach(function (g) {
      g.plan.forEach(function (p) {
        if (p.weekday !== todayWD || p.lastDone === today) return;
        todayItems.push({ tag: '学习', cls: 'tag-study', title: g.title + ' · ' + p.text, meta: p.minutes + ' 分钟', go: 'study' });
      });
    });

    s.plans.forEach(function (p) {
      if (p.date !== today || p.done) return;
      todayItems.push({ tag: '计划', cls: 'tag-plan', title: p.title, meta: p.time || '', go: 'today' });
    });

    var doneToday = [];
    s.todos.forEach(function (t) {
      if (t.date === today && t.done) doneToday.push({ tag: '待办', cls: 'tag-todo', title: t.title, meta: t.time || '', go: 'todos' });
    });
    s.plans.forEach(function (p) {
      if (p.date === today && p.done) doneToday.push({ tag: '计划', cls: 'tag-plan', title: p.title, meta: p.time || '', go: 'today' });
    });
    s.work.forEach(function (w) {
      if (w.due === today && w.status === 'done') doneToday.push({ tag: '工作', cls: 'tag-work', title: w.title, meta: '今天截止', go: 'work' });
    });

    soon = U.sortBy(soon, 'date').slice(0, 7);

    function row(item) {
      return '<button class="agenda-item" data-go="' + item.go + '">' +
        tag(item.tag, item.cls) +
        '<span class="agenda-title">' + U.esc(item.title) + '</span>' +
        '<span class="agenda-meta">' + U.esc(item.meta || '') + '</span>' +
      '</button>';
    }

    var agenda = '';
    if (overdue.length) {
      agenda += '<div class="agenda-group"><div class="agenda-group-h">已经过期</div>' + overdue.map(row).join('') + '</div>';
    }
    if (todayItems.length) {
      agenda += '<div class="agenda-group"><div class="agenda-group-h">今天</div>' + todayItems.map(row).join('') + '</div>';
    }
    if (doneToday.length) {
      agenda += '<div class="agenda-group"><div class="agenda-group-h">已完成 · ' + doneToday.length + '</div>' +
        doneToday.slice(0, 6).map(function (item) {
          return '<button class="agenda-item is-done" data-go="' + item.go + '">' +
            tag(item.tag, item.cls) +
            '<span class="agenda-title">' + U.esc(item.title) + '</span>' +
            '<span class="agenda-meta">' + U.esc(item.meta || '') + '</span>' +
          '</button>';
        }).join('') + '</div>';
    }
    if (soon.length) {
      agenda += '<div class="agenda-group"><div class="agenda-group-h">接下来几天</div>' +
        soon.map(function (item) {
          return '<button class="agenda-item" data-go="' + item.go + '">' +
            tag(item.tag, item.cls) +
            '<span class="agenda-title">' + U.esc(item.title) + '</span>' +
            '<span class="agenda-meta">' + U.esc(U.fmtShort(item.date) + ' · ' + U.fmtRelative(item.date)) + '</span>' +
          '</button>';
        }).join('') + '</div>';
    }
    if (!agenda) {
      agenda = UI.empty('sun', '今天没有安排', '去待办或工作计划里加点事，也可以先在下面记一条备忘。',
        '<button class="btn btn-sm" type="button" data-go="todos">去待办</button>');
    }

    var memos = U.sortBy(s.memos, 'createdAt', 'desc');
    var memoHtml = memos.length ? '<ul class="memo-list">' + memos.map(function (m) {
      return '<li class="memo-item' + (m.done ? ' is-done' : '') + '">' +
        UI.check(m.done, 'memo-toggle', { id: m.id }) +
        '<span class="memo-text">' + U.esc(m.text) + '</span>' +
        '<span class="memo-time">' + U.esc(U.fmtShort(U.toISO(new Date(m.createdAt)))) + '</span>' +
        '<button class="icon-btn" type="button" data-action="memo-del" data-id="' + m.id + '" aria-label="删除备忘">' + UI.icon('x') + '</button>' +
      '</li>';
    }).join('') + '</ul>' : '<p class="hint" style="margin-top:10px">还没有备忘。</p>';

    var todayTodos = s.todos.filter(function (t) { return t.date === U.todayISO(); });
    var todayLeft = todayTodos.filter(function (t) { return !t.done; }).length;
    var doing = s.work.filter(function (w) { return w.status === 'doing'; });
    var nextDue = U.sortBy(s.work.filter(function (w) { return w.status !== 'done' && w.due; }), 'due')[0];
    var nextComp = U.sortBy(s.comps.filter(function (c) { return c.date && U.daysUntil(c.date) >= 0; }), 'date')[0];
    var nextExam = U.sortBy(s.exams.filter(function (e) { return e.date && U.daysUntil(e.date) >= 0; }), 'date')[0];
    var studyDone = 0, studyTotal = 0;
    s.study.forEach(function (g) { studyTotal += g.weekly.length; studyDone += g.weekly.filter(function (w) { return w.done; }).length; });
    var studyMinTotal = 0, studyMinDone = 0;
    s.study.forEach(function (g) {
      g.plan.forEach(function (p) {
        if (p.weekday !== todayWD) return;
        studyMinTotal += p.minutes;
        if (p.lastDone === today) studyMinDone += p.minutes;
      });
    });
    var entOpen = s.ents.filter(function (e) { return e.status !== '已完成'; }).length;

    return '<div class="dash">' +
      '<div class="dash-main">' +
        '<section class="card"><div class="card-h"><h2>今日安排</h2><span class="hint">' +
          U.esc(U.fmtDate(U.todayISO()) + ' · ' + U.weekdayCN(U.todayISO())) +
        '</span></div><div class="agenda">' + agenda + '</div></section>' +

        '<section class="card"><div class="card-h"><h2>快速备忘</h2><span class="hint">想到什么先记一笔</span></div>' +
          '<form class="inline-form" data-form="memo-add">' +
            '<input name="text" placeholder="随手记一笔，回车保存" autocomplete="off" maxlength="300" />' +
            '<button class="btn btn-primary" type="submit">记下</button>' +
          '</form>' + memoHtml +
          (memos.some(function (m) { return m.done; }) ? '<button class="btn btn-ghost btn-sm memo-clear" type="button" data-action="memo-clear">清掉已划掉的</button>' : '') +
        '</section>' +
      '</div>' +

      '<aside class="dash-side">' + calendarCard() + '<div class="stat-grid">' +
        statCard('todos', '今日待办', '', todayTodos.length ? '<b>' + todayLeft + '</b><small> / ' + todayTodos.length + '</small>' : '0', todayTodos.length ? '还剩 ' + todayLeft + ' 项' : '今天还没安排') +
        statCard('work', '正在进行', 'k-teal', String(doing.length), nextDue ? '最近截止 ' + U.fmtShort(nextDue.due) : '暂无截止日期') +
        statCard('comps', '下一场比赛', 'k-crimson', nextComp ? U.esc(nextComp.name) : '暂无', nextComp ? '还有 ' + U.daysUntil(nextComp.date) + ' 天 · ' + U.fmtShort(nextComp.date) : '还没有登记比赛', true) +
        statCard('exams', '最近考试', 'k-amber', nextExam ? U.esc(nextExam.name) : '暂无', nextExam ? '还有 ' + U.daysUntil(nextExam.date) + ' 天 · ' + U.fmtShort(nextExam.date) : '还没有登记考试', true) +
        (studyMinTotal
          ? statCard('study', '今日学习', 'k-indigo', '<b>' + studyMinDone + '</b><small> / ' + studyMinTotal + ' 分钟</small>', studyMinDone ? '已打卡 ' + studyMinDone + ' 分钟' : '今天还没开始')
          : statCard('study', '学习打卡', 'k-indigo', studyTotal ? '<b>' + studyDone + '</b><small> / ' + studyTotal + '</small>' : '0', studyTotal ? '本周任务完成' : '还没有学习目标')) +
        statCard('ents', '娱乐清单', 'k-rose', String(entOpen), entOpen ? '项待看 / 待玩' : '暂时空着') +
      '</div></aside>' +
    '</div>';
  };

  Home.forms['memo-add'] = function (values) {
    var text = String(values.text || '').trim();
    if (!text) return;
    state().memos.push({ id: U.uid(), text: text, done: false, createdAt: Date.now() });
    Store.save();
    App.refresh();
    setTimeout(function () {
      var input = document.querySelector('#view input[name="text"]');
      if (input) input.focus();
    }, 0);
  };

  Home.actions['memo-toggle'] = function (data) {
    var m = state().memos.filter(function (x) { return x.id === data.id; })[0];
    if (!m) return;
    m.done = !m.done;
    Store.save(); App.refresh();
  };

  Home.actions['memo-del'] = function (data) {
    var m = state().memos.filter(function (x) { return x.id === data.id; })[0];
    if (!m) return;
    UI.askDelete('删除备忘', '「' + m.text + '」会放进回收站，可以恢复。', function () {
      Store.trash('memo', m.text, m);
      state().memos = state().memos.filter(function (x) { return x.id !== data.id; });
      Store.save(); App.refresh();
    });
  };

  Home.actions['memo-clear'] = function () {
    state().memos = state().memos.filter(function (m) { return !m.done; });
    Store.save(); App.refresh();
  };

  Home.actions['cal-prev'] = function () {
    calYM = shiftMonth(calYM || U.todayISO().slice(0, 7), -1);
    App.refresh();
  };

  Home.actions['cal-next'] = function () {
    calYM = shiftMonth(calYM || U.todayISO().slice(0, 7), 1);
    App.refresh();
  };

  /* =========================================================
     TODOS
     ========================================================= */
  var Todos = { title: '日常待办', sub: '今天、这周要做的零碎事', actions: {}, forms: {} };

  var PRIORITY = { high: '重要', normal: '', low: '不急' };

  function priorityPill(p) {
    if (p === 'normal') return '';
    return '<span class="pri pri-' + p + '">' + PRIORITY[p] + '</span>';
  }

  Todos.render = function () {
    var s = state();
    var today = U.todayISO();
    var buckets = { overdue: [], today: [], tomorrow: [], week: [], later: [], done: [] };

    if (!s.todos.length) {
      return '<div class="page-actions"><form class="quick-add" data-form="todo-add">' +
          '<input type="text" name="title" placeholder="加一条待办，回车保存" autocomplete="off" maxlength="120" />' +
          '<select class="select" name="priority" aria-label="优先级">' +
            '<option value="normal">普通</option><option value="high">重要</option><option value="low">不急</option>' +
          '</select>' +
          '<input class="input" type="time" name="time" aria-label="时间" />' +
          '<input class="input" type="date" name="date" value="' + today + '" aria-label="日期" />' +
          '<button class="btn btn-primary" type="submit">添加</button>' +
        '</form></div>' +
        '<div class="card">' + UI.empty('todo', '还没有待办', '在上面输入一条，回车就记下了。') + '</div>';
    }

    s.todos.forEach(function (t) {
      if (t.done) { buckets.done.push(t); return; }
      var d = U.diffDays(t.date, today);
      if (d < 0) buckets.overdue.push(t);
      else if (d === 0) buckets.today.push(t);
      else if (d === 1) buckets.tomorrow.push(t);
      else if (t.date <= U.endOfWeek(today)) buckets.week.push(t);
      else buckets.later.push(t);
    });
    function todoOrder(a, b) {
      if (a.time && b.time && a.time !== b.time) return a.time < b.time ? -1 : 1;
      if (a.time && !b.time) return -1;
      if (!a.time && b.time) return 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    }
    ['overdue', 'today', 'tomorrow', 'week', 'later'].forEach(function (k) { buckets[k].sort(todoOrder); });
    buckets.done = U.sortBy(buckets.done, 'date', 'desc').slice(0, 20);

    var groups = [
      ['overdue', '已经过期', true],
      ['today', '今天', false],
      ['tomorrow', '明天', false],
      ['week', '这周', false],
      ['later', '以后', false],
      ['done', '已完成', false]
    ];

    var list = groups.map(function (g) {
      var key = g[0], label = g[1], isOver = g[2];
      var items = buckets[key];
      if (!items.length) return '';
      var rows = items.length ? items.map(function (t) {
        var meta = [];
        if (key !== 'today' && key !== 'done' && key !== 'overdue') meta.push(U.fmtRelative(t.date));
        if (key === 'overdue') meta.push('原定 ' + U.fmtShort(t.date));
        if (t.note) meta.push(t.note);
        return '<div class="todo-row' + (t.done ? ' is-done' : '') + '">' +
          UI.check(t.done, 'todo-toggle', { id: t.id }) +
          (t.time ? '<span class="todo-time">' + U.esc(t.time) + '</span>' : '') +
          '<div class="todo-main" data-action="todo-edit" data-id="' + t.id + '" title="点击编辑">' +
            '<span class="todo-title">' + U.esc(t.title) + '</span>' +
            (meta.length ? '<span class="todo-meta">' + U.esc(meta.join(' · ')) + '</span>' : '') +
          '</div>' +
          priorityPill(t.priority) +
          '<button class="icon-btn" type="button" data-action="todo-del" data-id="' + t.id + '" aria-label="删除">' + UI.icon('x') + '</button>' +
        '</div>';
      }).join('') : '<p class="hint" style="padding:8px 4px">今天还没有待办。</p>';

      return '<section class="todo-group"><div class="todo-group-h' + (isOver ? ' is-overdue' : '') + '">' + label +
        '<em>' + items.length + '</em></div>' + rows + '</section>';
    }).join('');

    return '<div class="page-actions"><form class="quick-add" data-form="todo-add">' +
        '<input type="text" name="title" placeholder="加一条待办，回车保存" autocomplete="off" maxlength="120" />' +
        '<select class="select" name="priority" aria-label="优先级">' +
          '<option value="normal">普通</option><option value="high">重要</option><option value="low">不急</option>' +
        '</select>' +
        '<input class="input" type="time" name="time" aria-label="时间" />' +
        '<input class="input" type="date" name="date" value="' + today + '" aria-label="日期" />' +
        '<button class="btn btn-primary" type="submit">添加</button>' +
      '</form></div>' +
      '<div class="todo-groups">' + (list || UI.empty('todo', '还没有待办', '在上面输入一条，回车就记下了。')) + '</div>';
  };

  Todos.forms['todo-add'] = function (values, form) {
    var title = String(values.title || '').trim();
    if (!title) return false;
    state().todos.push({
      id: U.uid(), title: title,
      date: U.isValidISO(values.date) ? values.date : U.todayISO(),
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(values.time) ? values.time : '',
      priority: ['high', 'normal', 'low'].indexOf(values.priority) >= 0 ? values.priority : 'normal',
      done: false, note: '', createdAt: Date.now()
    });
    Store.save();
    App.refresh();
    setTimeout(function () {
      var input = document.querySelector('#view input[name="title"]');
      if (input) input.focus();
    }, 0);
    return false;
  };

  Todos.actions['todo-toggle'] = function (data) {
    var t = state().todos.filter(function (x) { return x.id === data.id; })[0];
    if (!t) return;
    t.done = !t.done;
    Store.save(); App.refresh();
  };

  Todos.actions['todo-del'] = function (data) {
    var t = state().todos.filter(function (x) { return x.id === data.id; })[0];
    if (!t) return;
    UI.askDelete('删除待办', '「' + t.title + '」会放进回收站，可以恢复。', function () {
      Store.trash('todo', t.title, t);
      state().todos = state().todos.filter(function (x) { return x.id !== data.id; });
      Store.save(); App.refresh();
    });
  };

  Todos.actions['todo-edit'] = function (data) {
    var t = state().todos.filter(function (x) { return x.id === data.id; })[0];
    if (!t) return;
    UI.modal({
      title: '编辑待办',
      body: '<div class="field"><label>内容</label><input class="input" name="title" value="' + U.esc(t.title) + '" maxlength="120" required /></div>' +
        '<div class="field-row">' +
          '<div class="field"><label>日期</label><input class="input" type="date" name="date" value="' + U.esc(t.date) + '" /></div>' +
          '<div class="field"><label>时间</label><input class="input" type="time" name="time" value="' + U.esc(t.time || '') + '" /></div>' +
        '</div>' +
        '<div class="field"><label>优先级</label><select class="select" name="priority">' +
          UI.options([{ value: 'high', label: '重要' }, { value: 'normal', label: '普通' }, { value: 'low', label: '不急' }], t.priority) +
        '</select></div>' +
        '<div class="field"><label>备注</label><textarea class="textarea" name="note" maxlength="500">' + U.esc(t.note) + '</textarea></div>' +
        '<div class="field"><label>操作</label><button class="btn btn-danger btn-sm" type="button" data-action="todo-del-modal" data-id="' + t.id + '" style="align-self:flex-start">删除这条待办</button></div>',
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) { UI.toast('内容不能为空', 'error'); return false; }
        t.title = title;
        t.date = U.isValidISO(values.date) ? values.date : t.date;
        t.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(values.time) ? values.time : '';
        t.priority = values.priority;
        t.note = values.note || '';
        Store.save(); App.refresh();
      }
    });
  };

  Todos.actions['todo-del-modal'] = function (data) {
    var t = state().todos.filter(function (x) { return x.id === data.id; })[0];
    if (!t) return;
    UI.askDelete('删除待办', '「' + t.title + '」会放进回收站，可以恢复。', function () {
      Store.trash('todo', t.title, t);
      state().todos = state().todos.filter(function (x) { return x.id !== data.id; });
      UI.closeModal();
      Store.save(); App.refresh();
      UI.toast('已删除');
    }, function () {
      Todos.actions['todo-edit']({ id: data.id });
    });
  };

  /* =========================================================
     STUDY
     ========================================================= */
  var Study = { title: '学习计划', sub: '长期在学什么，这周推进到哪', actions: {}, forms: {} };

  var QUOTES = [
    '每天进步 1%，一年后就是 37 倍。',
    '不是因为看到希望才坚持，而是坚持了才看到希望。',
    '把大目标拆成今天的一小步。',
    '学习是唯一不会贬值的投资。',
    '与其焦虑，不如开始。',
    '慢慢来，比较快。',
    '今天多学一点，明天少求一次人。',
    '坚持不是长跑，是一次次把脚放回地面。',
    '你不必很厉害才开始，但要开始才会很厉害。',
    '把“想学”变成“今天学了 20 分钟”。'
  ];
  var quoteIdx = -1;

  function quoteCard() {
    if (quoteIdx < 0) quoteIdx = U.parseISO(U.todayISO()).getDate() % QUOTES.length;
    return '<div class="quote-card">' +
      '<span class="quote-mark">“</span>' +
      '<p class="quote-text">' + U.esc(QUOTES[quoteIdx]) + '</p>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="quote-next">换一句</button>' +
    '</div>';
  }

  function goalStats(g) {
    var total = g.weekly.length;
    var done = g.weekly.filter(function (w) { return w.done; }).length;
    var minutes = g.logs.reduce(function (sum, l) { return sum + (Number(l.minutes) || 0); }, 0);
    var days = {};
    g.logs.forEach(function (l) { days[l.date] = true; });
    return {
      total: total, done: done,
      pct: total ? Math.round(done / total * 100) : 0,
      minutes: minutes,
      days: Object.keys(days).length
    };
  }

  Study.render = function () {
    var s = state();
    if (!s.study.length) {
      return quoteCard() + '<div class="card">' + UI.empty('book', '还没有学习目标', '比如「英语口语」「读完 12 本书」，建一个再排本周任务。',
        '<button class="btn btn-primary btn-sm" type="button" data-action="study-add">新建学习目标</button>') + '</div>';
    }

    var cards = s.study.map(function (g) {
      var st = goalStats(g);
      var last = U.sortBy(g.logs, 'date', 'desc')[0];
      var deadline = g.deadline ? '<span>目标日 ' + U.esc(U.fmtDate(g.deadline)) + ' · ' + U.esc(U.fmtRelative(g.deadline)) + '</span>' : '';
      var todayWD = ((new Date().getDay() + 6) % 7) + 1;
      var todaySlots = g.plan.filter(function (p) { return p.weekday === todayWD; });
      var todayMin = todaySlots.reduce(function (sum, p) { return sum + p.minutes; }, 0);

      var todayBlock = todaySlots.length
        ? '<div class="goal-today"><div class="sub-h">今天要学 <span>' + todayMin + ' 分钟</span></div><ul class="checklist">' +
            todaySlots.map(function (p) {
              var done = p.lastDone === U.todayISO();
              return '<li class="' + (done ? 'is-done' : '') + '">' +
                UI.check(done, 'study-plan-check', { gid: g.id, pid: p.id }) +
                '<span class="task-text">' + U.esc(p.text) + '</span>' +
                '<span class="hint">' + p.minutes + ' 分钟</span>' +
              '</li>';
            }).join('') +
          '</ul></div>'
        : '';

      var planRows = g.plan.map(function (p) {
        return '<li><span class="plan-wd">' + U.WEEK_CN[p.weekday === 7 ? 0 : p.weekday] + '</span>' +
          '<span class="task-text">' + U.esc(p.text) + '</span>' +
          '<span class="hint">' + p.minutes + ' 分钟</span>' +
          '<button class="icon-btn" type="button" data-action="study-plan-del" data-gid="' + g.id + '" data-pid="' + p.id + '" aria-label="删除">' + UI.icon('x') + '</button>' +
        '</li>';
      }).join('');

      var planBlock = '<div class="goal-plan"><div class="sub-h">每周固定 <span>' + g.plan.length + ' 项</span></div>' +
        (g.plan.length ? '<ul class="plan-list">' + planRows + '</ul>'
          : '<p class="hint" style="margin:0 0 6px">定好周几学什么，首页就会提醒你。</p>') +
        '<form class="task-add plan-add" data-form="study-plan-add" data-id="' + g.id + '">' +
          '<select class="mini-select" name="weekday" aria-label="周几">' +
            UI.options([{ value: 1, label: '周一' }, { value: 2, label: '周二' }, { value: 3, label: '周三' },
              { value: 4, label: '周四' }, { value: 5, label: '周五' }, { value: 6, label: '周六' }, { value: 7, label: '周日' }], todayWD) +
          '</select>' +
          '<input name="text" placeholder="学什么" maxlength="40" autocomplete="off" />' +
          '<input class="mini-num" name="minutes" type="number" min="5" max="600" step="5" value="30" aria-label="分钟" />' +
          '<span class="mini-unit">分钟</span>' +
          '<button class="btn btn-sm" type="submit">加</button>' +
        '</form></div>';

      var tasks = g.weekly.length ? g.weekly.map(function (w) {
        return '<li class="' + (w.done ? 'is-done' : '') + '">' +
          UI.check(w.done, 'study-task-toggle', { gid: g.id, tid: w.id }) +
          '<span class="task-text">' + U.esc(w.text) + '</span>' +
          '<button class="icon-btn" type="button" data-action="study-task-del" data-gid="' + g.id + '" data-tid="' + w.id + '" aria-label="删除">' + UI.icon('x') + '</button>' +
        '</li>';
      }).join('') : '<li><span class="hint">本周还没排任务，在下面加一条。</span></li>';

      return '<article class="goal-card">' +
        '<div class="goal-head"><h3>' + U.esc(g.title) + '</h3>' +
          '<button class="icon-btn" type="button" data-action="study-edit" data-id="' + g.id + '" aria-label="编辑">' + UI.icon('edit') + '</button>' +
          '<button class="icon-btn" type="button" data-action="study-del" data-id="' + g.id + '" aria-label="删除">' + UI.icon('trash') + '</button>' +
        '</div>' +
        (g.desc ? '<p class="goal-desc">' + U.esc(g.desc) + '</p>' : '') +
        '<div class="goal-meta">' + deadline +
          '<span>累计 <b>' + U.esc(U.fmtDuration(st.minutes)) + '</b></span>' +
          '<span>打卡 <b>' + st.days + '</b> 天</span>' +
        '</div>' +
        todayBlock + planBlock +
        '<div class="goal-week"><div class="sub-h">本周任务 <span>' + st.done + ' / ' + st.total + '</span></div>' +
          '<div class="progress is-indigo" style="margin-bottom:8px"><i style="width:' + st.pct + '%"></i></div>' +
          '<ul class="checklist">' + tasks + '</ul>' +
          '<form class="task-add" data-form="study-task-add" data-id="' + g.id + '">' +
            '<input name="text" placeholder="加一条本周任务" maxlength="80" autocomplete="off" />' +
            '<button class="btn btn-sm" type="submit">加</button>' +
          '</form>' +
        '</div>' +
        '<div class="goal-foot">' +
          '<button class="btn btn-ghost btn-sm" type="button" data-action="study-log" data-id="' + g.id + '">记录一次学习</button>' +
          '<span class="goal-log">' + (last ? '最近 ' + U.esc(U.fmtShort(last.date)) + ' · ' + U.esc(U.fmtDuration(last.minutes)) : '还没有记录') + '</span>' +
        '</div>' +
      '</article>';
    }).join('');

    return quoteCard() + '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="study-add">新建学习目标</button>' +
      '<span class="hint">目标是方向，每周固定是节奏，本周任务是临时加的</span></div>' +
      '<div class="goal-grid">' + cards + '</div>';
  };

  Study.actions['quote-next'] = function () {
    quoteIdx = (quoteIdx + 1 + QUOTES.length) % QUOTES.length;
    App.refresh();
  };

  Study.actions['study-add'] = function () {
    UI.modal({
      title: '新建学习目标',
      body: '<div class="field"><label>目标名称</label><input class="input" name="title" placeholder="例如：英语口语、读完 12 本书" maxlength="60" required /></div>' +
        '<div class="field"><label>想学成什么样 <span class="hint-line">可以留空</span></label><textarea class="textarea" name="desc" maxlength="300" placeholder="为什么学、学到什么程度"></textarea></div>' +
        '<div class="field"><label>目标日期 <span class="hint-line">可以留空</span></label><input class="input" type="date" name="deadline" /></div>',
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) return false;
        state().study.push({
          id: U.uid(), title: title, desc: values.desc || '',
          deadline: values.deadline || '', weekly: [], plan: [], logs: []
        });
        Store.save(); App.refresh();
      }
    });
  };

  Study.actions['study-edit'] = function (data) {
    var g = state().study.filter(function (x) { return x.id === data.id; })[0];
    if (!g) return;
    UI.modal({
      title: '编辑学习目标',
      body: '<div class="field"><label>目标名称</label><input class="input" name="title" value="' + U.esc(g.title) + '" maxlength="60" required /></div>' +
        '<div class="field"><label>想学成什么样</label><textarea class="textarea" name="desc" maxlength="300">' + U.esc(g.desc) + '</textarea></div>' +
        '<div class="field"><label>目标日期</label><input class="input" type="date" name="deadline" value="' + U.esc(g.deadline) + '" /></div>',
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) return false;
        g.title = title; g.desc = values.desc || ''; g.deadline = values.deadline || '';
        Store.save(); App.refresh();
      }
    });
  };

  Study.actions['study-del'] = function (data) {
    var g = state().study.filter(function (x) { return x.id === data.id; })[0];
    if (!g) return;
    UI.confirm({ title: '删除学习目标', text: '「' + g.title + '」会连同每周固定、本周任务和打卡记录一起放进回收站。' }).then(function (ok) {
      if (!ok) return;
      Store.trash('study', g.title, g);
      state().study = state().study.filter(function (x) { return x.id !== data.id; });
      Store.save(); App.refresh();
    });
  };

  Study.forms['study-task-add'] = function (values, form) {
    var g = state().study.filter(function (x) { return x.id === form.dataset.id; })[0];
    var text = String(values.text || '').trim();
    if (!g || !text) return false;
    g.weekly.push({ id: U.uid(), text: text, done: false });
    Store.save(); App.refresh();
    return false;
  };

  Study.actions['study-task-toggle'] = function (data) {
    var g = state().study.filter(function (x) { return x.id === data.gid; })[0];
    if (!g) return;
    var w = g.weekly.filter(function (x) { return x.id === data.tid; })[0];
    if (!w) return;
    w.done = !w.done;
    Store.save(); App.refresh();
  };

  Study.actions['study-task-del'] = function (data) {
    var g = state().study.filter(function (x) { return x.id === data.gid; })[0];
    if (!g) return;
    g.weekly = g.weekly.filter(function (x) { return x.id !== data.tid; });
    Store.save(); App.refresh();
  };

  Study.forms['study-plan-add'] = function (values, form) {
    var g = state().study.filter(function (x) { return x.id === form.dataset.id; })[0];
    var text = String(values.text || '').trim();
    if (!g || !text) return false;
    var wd = U.clamp(Number(values.weekday) || 1, 1, 7);
    g.plan.push({
      id: U.uid(), weekday: wd, text: text,
      minutes: U.clamp(Number(values.minutes) || 30, 5, 600),
      lastDone: '', lastLogId: ''
    });
    Store.save(); App.refresh();
    return false;
  };

  Study.actions['study-plan-del'] = function (data) {
    var g = state().study.filter(function (x) { return x.id === data.gid; })[0];
    if (!g) return;
    var p = g.plan.filter(function (x) { return x.id === data.pid; })[0];
    if (p && p.lastLogId) g.logs = g.logs.filter(function (l) { return l.id !== p.lastLogId; });
    g.plan = g.plan.filter(function (x) { return x.id !== data.pid; });
    Store.save(); App.refresh();
  };

  Study.actions['study-plan-check'] = function (data) {
    var g = state().study.filter(function (x) { return x.id === data.gid; })[0];
    if (!g) return;
    var p = g.plan.filter(function (x) { return x.id === data.pid; })[0];
    if (!p) return;
    var today = U.todayISO();
    if (p.lastDone === today) {
      p.lastDone = '';
      if (p.lastLogId) {
        g.logs = g.logs.filter(function (l) { return l.id !== p.lastLogId; });
        p.lastLogId = '';
      }
    } else {
      var log = { id: U.uid(), date: today, minutes: p.minutes, note: p.text + '（每周固定）' };
      g.logs.push(log);
      p.lastDone = today;
      p.lastLogId = log.id;
    }
    Store.save(); App.refresh();
  };

  Study.actions['study-log'] = function (data) {
    var g = state().study.filter(function (x) { return x.id === data.id; })[0];
    if (!g) return;
    UI.modal({
      title: '记录一次学习 · ' + g.title,
      body: '<div class="field-row">' +
          '<div class="field"><label>日期</label><input class="input" type="date" name="date" value="' + U.todayISO() + '" /></div>' +
          '<div class="field"><label>时长（分钟）</label><input class="input" type="number" name="minutes" min="0" max="1440" value="30" /></div>' +
        '</div>' +
        '<div class="field"><label>学了什么 <span class="hint-line">可以留空</span></label><input class="input" name="note" maxlength="120" placeholder="例如：第 3 课听力" /></div>',
      onSubmit: function (values) {
        g.logs.push({
          id: U.uid(),
          date: U.isValidISO(values.date) ? values.date : U.todayISO(),
          minutes: U.clamp(Number(values.minutes) || 0, 0, 1440),
          note: values.note || ''
        });
        Store.save(); App.refresh();
        UI.toast('记下了');
      }
    });
  };

  window.ViewsHome = Home;
  window.ViewsTodos = Todos;
  window.ViewsStudy = Study;
})();
