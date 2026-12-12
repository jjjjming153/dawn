/* Dawn · views: today plan (今日计划) */
(function () {
  'use strict';

  var Plan = { title: '今日计划', sub: '今天几点做什么，完成到哪一步', actions: {}, forms: {}, changes: {} };

  var tab = 'today';

  function state() { return Store.state; }

  function sorted(list) {
    return list.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (!a.time && !b.time) return 0;
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time < b.time ? -1 : (a.time > b.time ? 1 : 0);
    });
  }

  function summary(done, total, label) {
    var pct = total ? Math.round(done / total * 100) : 0;
    return '<div class="card plan-summary"><div class="sub-h">' + label + ' <span>' + done + ' / ' + total + ' · ' + pct + '%</span></div>' +
      '<div class="progress is-indigo"><i style="width:' + pct + '%"></i></div></div>';
  }

  function row(p) {
    return '<div class="plan-row' + (p.done ? ' is-done' : '') + '">' +
      '<span class="plan-time">' + U.esc(p.time || '--:--') + '</span>' +
      UI.check(p.done, 'plan-toggle', { id: p.id }) +
      '<div class="plan-main" data-action="plan-edit" data-id="' + p.id + '" title="点击编辑">' +
        '<span class="plan-title">' + U.esc(p.title) + '</span>' +
        (p.note ? '<span class="plan-note">' + U.esc(p.note) + '</span>' : '') +
      '</div>' +
      '<button class="icon-btn" type="button" data-action="plan-del" data-id="' + p.id + '" aria-label="删除">' + UI.icon('x') + '</button>' +
    '</div>';
  }

  function groupByDate(list) {
    var map = {};
    list.forEach(function (p) { (map[p.date] = map[p.date] || []).push(p); });
    return Object.keys(map).sort().map(function (date) {
      return { date: date, items: sorted(map[date]) };
    });
  }

  Plan.render = function () {
    var s = state();
    var today = U.todayISO();
    var tabs = [['today', '今日'], ['week', '本周'], ['history', '历史']];

    var tabBar = '<div class="plan-tabs">' + tabs.map(function (t) {
      return '<button class="chip' + (tab === t[0] ? ' is-on' : '') + '" type="button" data-action="plan-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>';

    var form = '<form class="quick-add" data-form="plan-add">' +
      '<input class="input" type="date" name="date" value="' + today + '" aria-label="日期" />' +
      '<input class="input" type="time" name="time" value="' + U.clock() + '" aria-label="时间" />' +
      '<input type="text" name="title" placeholder="几点做什么，例如：10:00 写周报" autocomplete="off" maxlength="80" />' +
      '<button class="btn btn-primary" type="submit">加</button>' +
    '</form>';

    var body = '';

    if (tab === 'today') {
      var todayItems = sorted(s.plans.filter(function (p) { return p.date === today; }));
      var undone = todayItems.filter(function (p) { return !p.done; });
      var completed = todayItems.filter(function (p) { return p.done; });
      var done = completed.length;
      var sections = '';
      if (undone.length) {
        sections += '<div class="plan-section"><div class="plan-section-h">未完成<em>' + undone.length + '</em></div>' + undone.map(row).join('') + '</div>';
      }
      if (completed.length) {
        sections += '<div class="plan-section is-done"><div class="plan-section-h">已完成<em>' + completed.length + '</em></div>' + completed.map(row).join('') + '</div>';
      }
      body = summary(done, todayItems.length, '今日完成') +
        '<div class="card plan-card">' +
        (todayItems.length ? sections
          : UI.empty('calendar', '今天还没有计划', '加一条带时间的安排，首页也会显示它。')) +
        '</div>';
    } else if (tab === 'week') {
      var start = U.startOfWeek(today);
      var end = U.endOfWeek(today);
      var weekItems = sorted(s.plans.filter(function (p) { return p.date >= start && p.date <= end; }));
      var wDone = weekItems.filter(function (p) { return p.done; }).length;
      var groups = groupByDate(weekItems);
      var laterItems = sorted(s.plans.filter(function (p) { return p.date > end; }));
      var laterGroups = groupByDate(laterItems);
      function dayBlock(g) {
        var gDone = g.items.filter(function (p) { return p.done; }).length;
        return '<div class="plan-day"><div class="plan-day-h">' + U.esc(U.fmtDate(g.date)) + ' · ' + U.esc(U.weekdayCN(g.date)) +
          '<em>' + gDone + '/' + g.items.length + '</em></div>' + g.items.map(row).join('') + '</div>';
      }
      var weekHtml = groups.map(dayBlock).join('');
      var laterHtml = laterGroups.length
        ? '<div class="plan-section is-later"><div class="plan-section-h">之后<em>' + laterItems.length + '</em></div>' +
          laterGroups.map(dayBlock).join('') + '</div>'
        : '';
      body = summary(wDone, weekItems.length, '本周完成') +
        '<div class="card plan-card">' +
        (groups.length || laterGroups.length ? weekHtml + laterHtml
          : UI.empty('calendar', '这周还没有计划', '在上面的表单里选个日期加一条。')) +
        '</div>';
    } else {
      var past = sorted(s.plans.filter(function (p) { return p.date < today; })).reverse();
      var groups2 = groupByDate(past);
      body = '<div class="card plan-card">' +
        (groups2.length ? groups2.map(function (g) {
          return '<div class="plan-day"><div class="plan-day-h">' + U.esc(U.fmtDate(g.date)) + ' · ' + U.esc(U.weekdayCN(g.date)) +
            '<em>' + g.items.filter(function (p) { return p.done; }).length + '/' + g.items.length + '</em></div>' + g.items.map(row).join('') + '</div>';
        }).join('') : UI.empty('calendar', '还没有历史计划', '过去日期的计划会出现在这里。')) +
        '</div>';
    }

    return '<div class="page-actions">' + form + '</div>' + tabBar + body;
  };

  Plan.actions['plan-tab'] = function (data) {
    tab = data.tab;
    App.refresh();
  };

  Plan.forms['plan-add'] = function (values, form) {
    var title = String(values.title || '').trim();
    if (!title) return false;
    var date = U.isValidISO(values.date) ? values.date : U.todayISO();
    var time = /^([01]\d|2[0-3]):[0-5]\d$/.test(values.time) ? values.time : '';
    state().plans.push({ id: U.uid(), title: title, date: date, time: time, done: false, note: '' });
    Store.save();
    tab = date === U.todayISO() ? 'today' : (date < U.todayISO() ? 'history' : 'week');
    App.refresh();
    setTimeout(function () {
      var input = document.querySelector('#view input[name="title"]');
      if (input) input.focus();
    }, 0);
    return false;
  };

  Plan.actions['plan-toggle'] = function (data) {
    var p = state().plans.filter(function (x) { return x.id === data.id; })[0];
    if (!p) return;
    p.done = !p.done;
    Store.save(); App.refresh();
  };

  Plan.actions['plan-del'] = function (data) {
    var p = state().plans.filter(function (x) { return x.id === data.id; })[0];
    if (!p) return;
    UI.askDelete('删除计划', '「' + p.title + '」会放进回收站，可以恢复。', function () {
      Store.trash('plan', p.title, p);
      state().plans = state().plans.filter(function (x) { return x.id !== data.id; });
      Store.save(); App.refresh();
    });
  };

  Plan.actions['plan-edit'] = function (data) {
    var p = state().plans.filter(function (x) { return x.id === data.id; })[0];
    if (!p) return;
    UI.modal({
      title: '编辑计划',
      body: '<div class="field"><label>内容</label><input class="input" name="title" value="' + U.esc(p.title) + '" maxlength="80" required /></div>' +
        '<div class="field-row">' +
          '<div class="field"><label>日期</label><input class="input" type="date" name="date" value="' + U.esc(p.date) + '" /></div>' +
          '<div class="field"><label>时间</label><input class="input" type="time" name="time" value="' + U.esc(p.time) + '" /></div>' +
        '</div>' +
        '<div class="field"><label>备注</label><textarea class="textarea" name="note" maxlength="300">' + U.esc(p.note) + '</textarea></div>' +
        '<div class="field"><label>操作</label><button class="btn btn-danger btn-sm" type="button" data-action="plan-del-modal" data-id="' + p.id + '" style="align-self:flex-start">删除这条计划</button></div>',
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) return false;
        p.title = title;
        p.date = U.isValidISO(values.date) ? values.date : p.date;
        p.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(values.time) ? values.time : '';
        p.note = values.note || '';
        Store.save(); App.refresh();
      }
    });
  };

  Plan.actions['plan-del-modal'] = function (data) {
    var p = state().plans.filter(function (x) { return x.id === data.id; })[0];
    if (!p) return;
    UI.askDelete('删除计划', '「' + p.title + '」会放进回收站，可以恢复。', function () {
      Store.trash('plan', p.title, p);
      state().plans = state().plans.filter(function (x) { return x.id !== data.id; });
      UI.closeModal();
      Store.save(); App.refresh();
      UI.toast('已删除');
    }, function () {
      Plan.actions['plan-edit']({ id: data.id });
    });
  };

  window.ViewsPlan = Plan;
})();
