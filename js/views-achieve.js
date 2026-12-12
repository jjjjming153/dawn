/* Dawn · views: work achievements (工作成就) */
(function () {
  'use strict';

  var A = { title: '工作成就', sub: '把做成的事记下来，复盘和述职都用得上', actions: {}, forms: {}, changes: {} };

  var CATS = ['效率', '质量', '协作', '创新', '其他'];
  var yearFilter = '';
  var catFilter = '全部';

  function state() { return Store.state; }

  A.render = function () {
    var s = state();
    var all = s.achievements.slice().sort(function (a, b) {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date < b.date ? 1 : -1;
    });
    var thisYear = String(new Date().getFullYear());
    var projects = {};
    all.forEach(function (a) { if (a.project) projects[a.project] = true; });

    var years = {};
    all.forEach(function (a) { if (a.date) years[a.date.slice(0, 4)] = true; });
    var yearList = Object.keys(years).sort().reverse();

    var filtered = all.filter(function (a) {
      if (yearFilter && a.date.slice(0, 4) !== yearFilter) return false;
      if (catFilter !== '全部' && a.category !== catFilter) return false;
      return true;
    });

    var stats = '<div class="stats-row">' +
      '<div class="mini-stat"><b>' + all.length + '</b><span>共记录</span></div>' +
      '<div class="mini-stat"><b>' + all.filter(function (a) { return a.date.slice(0, 4) === thisYear; }).length + '</b><span>' + thisYear + ' 年</span></div>' +
      '<div class="mini-stat"><b>' + Object.keys(projects).length + '</b><span>覆盖项目</span></div>' +
    '</div>';

    var filters = '<div class="filters">' +
      '<select class="select" data-change="achv-year" aria-label="按年份筛选"><option value="">全部年份</option>' +
        yearList.map(function (y) { return '<option value="' + y + '"' + (yearFilter === y ? ' selected' : '') + '>' + y + ' 年</option>'; }).join('') +
      '</select>' +
    '</div>';

    var chips = '<div class="chips" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
      ['全部'].concat(CATS).map(function (c) {
        return '<button class="chip' + (catFilter === c ? ' is-on' : '') + '" type="button" data-action="achv-cat" data-cat="' + c + '">' + c + '</button>';
      }).join('') + '</div>';

    var cards = filtered.map(function (a) {
      return '<article class="achv-card">' +
        '<div class="achv-head"><span class="tag tag-award">' + U.esc(a.category) + '</span>' +
          '<h3>' + U.esc(a.title) + '</h3>' +
        '</div>' +
        '<div class="achv-meta">' + U.esc(a.date ? U.fmtDate(a.date, true) : '日期待补') + (a.project ? ' · 项目：' + U.esc(a.project) : '') + '</div>' +
        (a.impact ? '<p class="achv-impact">' + U.esc(a.impact) + '</p>' : '') +
        (a.note ? '<p class="achv-note">' + U.esc(a.note) + '</p>' : '') +
        '<div class="achv-actions">' +
          '<button class="icon-btn" type="button" data-action="achv-edit" data-id="' + a.id + '" aria-label="编辑">' + UI.icon('edit') + '</button>' +
          '<button class="icon-btn" type="button" data-action="achv-del" data-id="' + a.id + '" aria-label="删除">' + UI.icon('trash') + '</button>' +
        '</div>' +
      '</article>';
    }).join('');

    return '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="achv-add">记录一条成就</button>' +
        '<span class="hint">写清楚"做成了什么、带来什么变化"，比罗列任务有用</span></div>' +
      stats + filters + chips +
      (filtered.length ? '<div class="achv-grid">' + cards + '</div>'
        : '<div class="card">' + UI.empty('star', all.length ? '这个筛选下没有记录' : '还没有工作成就', all.length ? '换个年份或分类看看。' : '比如：把发布周期从两周缩短到一周。',
          '<button class="btn btn-primary btn-sm" type="button" data-action="achv-add">记录一条</button>') + '</div>');
  };

  A.changes['achv-year'] = function (data, el) { yearFilter = el.value; App.refresh(); };
  A.actions['achv-cat'] = function (data) { catFilter = data.cat; App.refresh(); };

  function form(a) {
    a = a || { title: '', date: U.todayISO(), project: '', category: '效率', impact: '', note: '' };
    return '<div class="field"><label>做成了什么</label><input class="input" name="title" value="' + U.esc(a.title) + '" maxlength="80" required /></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>日期</label><input class="input" type="date" name="date" value="' + U.esc(a.date) + '" /></div>' +
        '<div class="field"><label>分类</label><select class="select" name="category">' + UI.options(CATS, a.category) + '</select></div>' +
      '</div>' +
      '<div class="field"><label>关联项目 <span class="hint-line">可留空</span></label><input class="input" name="project" value="' + U.esc(a.project) + '" maxlength="40" /></div>' +
      '<div class="field"><label>带来什么变化 <span class="hint-line">尽量写量化结果</span></label><input class="input" name="impact" value="' + U.esc(a.impact) + '" maxlength="120" placeholder="例如：发布时间从 14 天缩到 7 天" /></div>' +
      '<div class="field"><label>备注</label><textarea class="textarea" name="note" maxlength="500">' + U.esc(a.note) + '</textarea></div>';
  }

  A.actions['achv-add'] = function () {
    UI.modal({
      title: '记录工作成就', body: form(null),
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) return false;
        state().achievements.push({
          id: U.uid(), title: title,
          date: U.isValidISO(values.date) ? values.date : U.todayISO(),
          project: values.project || '',
          category: values.category || '其他',
          impact: values.impact || '',
          note: values.note || ''
        });
        Store.save(); App.refresh();
      }
    });
  };

  A.actions['achv-edit'] = function (data) {
    var a = state().achievements.filter(function (x) { return x.id === data.id; })[0];
    if (!a) return;
    UI.modal({
      title: '编辑工作成就', body: form(a),
      footerExtra: '<button class="btn btn-danger" type="button" data-action="achv-del" data-id="' + a.id + '" style="margin-right:auto">删除</button>',
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) return false;
        a.title = title;
        a.date = U.isValidISO(values.date) ? values.date : a.date;
        a.project = values.project || '';
        a.category = values.category || '其他';
        a.impact = values.impact || '';
        a.note = values.note || '';
        Store.save(); App.refresh();
      }
    });
  };

  A.actions['achv-del'] = function (data) {
    var a = state().achievements.filter(function (x) { return x.id === data.id; })[0];
    if (!a) return;
    UI.askDelete('删除工作成就', '「' + a.title + '」删除后不能恢复。', function () {
      state().achievements = state().achievements.filter(function (x) { return x.id !== data.id; });
      UI.closeModal();
      Store.save(); App.refresh();
      UI.toast('已删除');
    }, function () {
      A.actions['achv-edit']({ id: data.id });
    });
  };

  window.ViewsAchieve = A;
})();
