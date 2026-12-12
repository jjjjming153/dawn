/* Dawn · small utilities */
(function (global) {
  'use strict';

  var U = {};

  U.$ = function (sel, root) { return (root || document).querySelector(sel); };
  U.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  U.esc = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };

  U.uid = function () {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      try { return global.crypto.randomUUID(); } catch (e) { /* fall through */ }
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  };

  U.pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

  U.toISO = function (date) {
    return date.getFullYear() + '-' + U.pad2(date.getMonth() + 1) + '-' + U.pad2(date.getDate());
  };

  U.todayISO = function () { return U.toISO(new Date()); };

  U.parseISO = function (iso) {
    var parts = String(iso || '').split('-');
    if (parts.length !== 3) return new Date(NaN);
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  };

  U.isValidISO = function (iso) { return !isNaN(U.parseISO(iso).getTime()); };

  U.addDays = function (iso, days) {
    var d = U.parseISO(iso);
    d.setDate(d.getDate() + days);
    return U.toISO(d);
  };

  U.diffDays = function (a, b) {
    return Math.round((U.parseISO(a).getTime() - U.parseISO(b).getTime()) / 86400000);
  };

  U.daysUntil = function (iso) { return U.diffDays(iso, U.todayISO()); };

  U.WEEK_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  U.weekdayCN = function (iso) { return U.WEEK_CN[U.parseISO(iso).getDay()]; };

  U.fmtDate = function (iso, withYear) {
    if (!iso || !U.isValidISO(iso)) return '';
    var d = U.parseISO(iso);
    if (withYear) return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  };

  U.fmtShort = function (iso) {
    if (!iso || !U.isValidISO(iso)) return '';
    return iso.slice(5, 7).replace(/^0/, '') + '/' + iso.slice(8, 10).replace(/^0/, '');
  };

  U.fmtRelative = function (iso) {
    if (!iso || !U.isValidISO(iso)) return '';
    var n = U.daysUntil(iso);
    if (n === 0) return '今天';
    if (n === 1) return '明天';
    if (n === 2) return '后天';
    if (n === -1) return '昨天';
    if (n === -2) return '前天';
    return n > 0 ? n + ' 天后' : (-n) + ' 天前';
  };

  U.fmtDuration = function (minutes) {
    var m = Math.max(0, Math.round(Number(minutes) || 0));
    if (m < 60) return m + ' 分钟';
    var h = Math.floor(m / 60);
    var rest = m % 60;
    return rest ? h + ' 小时 ' + rest + ' 分' : h + ' 小时';
  };

  U.clock = function () {
    var d = new Date();
    return U.pad2(d.getHours()) + ':' + U.pad2(d.getMinutes());
  };

  U.startOfWeek = function (iso) {
    var d = U.parseISO(iso);
    var offset = (d.getDay() + 6) % 7; /* Monday = 0 */
    return U.addDays(iso, -offset);
  };

  U.endOfWeek = function (iso) {
    return U.addDays(U.startOfWeek(iso), 6);
  };

  U.debounce = function (fn, wait) {
    var timer = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(self, args); }, wait);
    };
  };

  U.clamp = function (n, min, max) { return Math.min(max, Math.max(min, n)); };

  U.sortBy = function (list, key, direction) {
    var dir = direction === 'desc' ? -1 : 1;
    return list.slice().sort(function (a, b) {
      var av = a[key], bv = b[key];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (av === bv) return 0;
      return av > bv ? dir : -dir;
    });
  };

  U.groupBy = function (list, fn) {
    var out = {};
    list.forEach(function (item) {
      var key = fn(item);
      (out[key] = out[key] || []).push(item);
    });
    return out;
  };

  U.stars = function (rating) {
    var r = U.clamp(Number(rating) || 0, 0, 5);
    var html = '';
    for (var i = 1; i <= 5; i++) html += '<span class="star' + (i <= r ? ' is-on' : '') + '">★</span>';
    return html;
  };

  global.U = U;
})(window);
