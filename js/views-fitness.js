/* Dawn · views: fitness (健身锻炼) with calorie estimate and 14-day chart */
(function () {
  'use strict';

  var F = { title: '健身锻炼', sub: '今天练了什么，大概消耗多少', actions: {}, forms: {}, changes: {} };

  var TYPES = ['跑步', '快走', '骑行', '游泳', '力量训练', '瑜伽', '跳绳', '其他'];
  var LEVELS = ['低', '中', '高'];
  var MET = { '跑步': 8.3, '快走': 3.8, '骑行': 6.8, '游泳': 6.0, '力量训练': 5.0, '瑜伽': 2.5, '跳绳': 10.0, '其他': 4.0 };
  var LEVEL_FACTOR = { '低': 0.8, '中': 1, '高': 1.25 };

  function state() { return Store.state; }

  function estimate(type, minutes, intensity, weight) {
    var met = MET[type] || MET['其他'];
    var factor = LEVEL_FACTOR[intensity] || 1;
    return Math.round(met * factor * (Number(weight) || 65) * (Number(minutes) / 60));
  }

  function totals(list, start, end) {
    return list.filter(function (f) { return f.date >= start && f.date <= end; })
      .reduce(function (sum, f) { return sum + f.kcal; }, 0);
  }

  function chartSvg(list) {
    var days = [];
    for (var i = 13; i >= 0; i--) {
      var d = U.addDays(U.todayISO(), -i);
      var total = list.filter(function (f) { return f.date === d; }).reduce(function (sum, f) { return sum + f.kcal; }, 0);
      days.push({ date: d, total: total });
    }
    var values = days.map(function (d) { return d.total; });
    var max = Math.max.apply(null, values.concat([1]));
    var W = 680, H = 150, L = 36, R = 12, T = 16, B = 26;
    var innerW = W - L - R, innerH = H - T - B;
    var x = function (i) { return L + i * innerW / (days.length - 1); };
    var y = function (v) { return T + innerH - (v / max) * innerH; };
    var pts = days.map(function (d, i) { return x(i).toFixed(1) + ',' + y(d.total).toFixed(1); }).join(' ');
    var dots = days.map(function (d, i) {
      return '<circle class="fit-dot" cx="' + x(i).toFixed(1) + '" cy="' + y(d.total).toFixed(1) + '" r="2.6" />';
    }).join('');
    return '<svg class="fit-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="近 14 天卡路里">' +
      '<line class="fit-axis" x1="' + L + '" y1="' + (T + innerH) + '" x2="' + (W - R) + '" y2="' + (T + innerH) + '"/>' +
      '<line class="fit-axis" x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (T + innerH) + '"/>' +
      '<text class="fit-label" x="' + (L - 6) + '" y="' + (T + 4) + '" text-anchor="end">' + max + '</text>' +
      '<text class="fit-label" x="' + (L - 6) + '" y="' + (T + innerH + 3) + '" text-anchor="end">0</text>' +
      '<text class="fit-label" x="' + L + '" y="' + (H - 6) + '">' + U.fmtShort(days[0].date) + '</text>' +
      '<text class="fit-label" x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">' + U.fmtShort(days[days.length - 1].date) + '</text>' +
      '<polyline class="fit-line" points="' + pts + '" fill="none" />' + dots +
    '</svg>';
  }

  F.render = function () {
    var s = state();
    var today = U.todayISO();
    var weekStart = U.startOfWeek(today);
    var weekEnd = U.endOfWeek(today);
    var list = s.fitness.slice().sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
    var todayKcal = totals(list, today, today);
    var weekKcal = totals(list, weekStart, weekEnd);
    var weekCount = list.filter(function (f) { return f.date >= weekStart && f.date <= weekEnd; }).length;

    var stats = '<div class="stats-row">' +
      '<div class="mini-stat"><b>' + todayKcal + '</b><span>今日消耗 kcal</span></div>' +
      '<div class="mini-stat"><b>' + weekKcal + '</b><span>本周消耗 kcal</span></div>' +
      '<div class="mini-stat"><b>' + weekCount + '</b><span>本周训练次数</span></div>' +
    '</div>';

    var form = '<form class="quick-add" data-form="fit-add">' +
      '<input class="input" type="date" name="date" value="' + today + '" aria-label="日期" />' +
      '<select class="select" name="type">' + UI.options(TYPES, '跑步') + '</select>' +
      '<input class="input fit-min" type="number" name="minutes" min="1" max="600" step="5" value="30" aria-label="分钟" />' +
      '<span class="mini-unit">分钟</span>' +
      '<select class="select" name="intensity">' + UI.options(LEVELS, '中') + '</select>' +
      '<button class="btn btn-primary" type="submit">记录</button>' +
    '</form>';

    var chartCard = '<div class="card"><div class="card-h"><h2>近 14 天消耗</h2>' +
      '<span class="fit-weight">体重 <input type="number" data-change="fit-weight" value="' + s.settings.weight + '" min="30" max="200" step="1" aria-label="体重公斤" /> kg</span></div>' +
      (list.length ? chartSvg(list) : UI.empty('pulse', '还没有训练记录', '记一条，折线图就会开始画。')) +
      '<p class="hint" style="margin-top:6px">卡路里按「运动类型 × 强度 × 体重 × 时长」估算，仅供参考。</p></div>';

    var rows = list.slice(0, 14).map(function (f) {
      return '<div class="fit-row">' +
        '<span class="fit-date">' + U.esc(U.fmtShort(f.date)) + '</span>' +
        '<div class="fit-main"><b>' + U.esc(f.type) + '</b><span>' + f.minutes + ' 分钟 · ' + U.esc(f.intensity) + '强度</span></div>' +
        '<span class="fit-kcal">' + f.kcal + ' kcal</span>' +
        '<button class="icon-btn" type="button" data-action="fit-del" data-id="' + f.id + '" aria-label="删除">' + UI.icon('x') + '</button>' +
      '</div>';
    }).join('');

    var listCard = '<div class="card"><div class="card-h"><h2>训练记录</h2><span class="hint">最近 ' + Math.min(list.length, 14) + ' 条</span></div>' +
      (list.length ? rows : '<p class="hint">还没有记录。</p>') + '</div>';

    return '<div class="page-actions">' + form + '</div>' + stats + chartCard + listCard;
  };

  F.forms['fit-add'] = function (values) {
    var s = state();
    var type = TYPES.indexOf(values.type) >= 0 ? values.type : '其他';
    var intensity = LEVELS.indexOf(values.intensity) >= 0 ? values.intensity : '中';
    var minutes = U.clamp(Number(values.minutes) || 0, 1, 600);
    if (!minutes) return false;
    s.fitness.push({
      id: U.uid(),
      date: U.isValidISO(values.date) ? values.date : U.todayISO(),
      type: type,
      minutes: minutes,
      intensity: intensity,
      kcal: estimate(type, minutes, intensity, s.settings.weight),
      note: ''
    });
    Store.save(); App.refresh();
    return false;
  };

  F.changes['fit-weight'] = function (data, el) {
    var weight = U.clamp(Number(el.value) || 65, 30, 200);
    state().settings.weight = weight;
    Store.save(); App.refresh();
  };

  F.actions['fit-del'] = function (data) {
    var f = state().fitness.filter(function (x) { return x.id === data.id; })[0];
    if (!f) return;
    UI.askDelete('删除训练记录', '「' + f.type + ' ' + f.minutes + ' 分钟」会放进回收站。', function () {
      Store.trash('fit', f.type + ' ' + f.minutes + ' 分钟', f);
      state().fitness = state().fitness.filter(function (x) { return x.id !== data.id; });
      Store.save(); App.refresh();
    });
  };

  window.ViewsFitness = F;
})();
