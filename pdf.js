/* Dawn · offline PDF export (A4 image pages, no third-party library) */
(function (global) {
  'use strict';

  var PAGE_W = 1000;
  var PAGE_H = 1414;
  var MARGIN = 70;
  var FONT = '"Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", sans-serif';

  function fmt(iso) {
    if (!iso || !U.isValidISO(iso)) return '';
    return U.fmtDate(iso, true);
  }

  function sections(s) {
    var out = [];
    function add(title, items) { if (items.length) out.push({ title: title, items: items }); }

    add('今日计划', (s.plans || []).map(function (p) {
      return { main: (p.time ? p.time + '  ' : '') + p.title, meta: fmt(p.date) + (p.done ? ' · 已完成' : '') };
    }));

    add('日常待办', (s.todos || []).map(function (t) {
      return { main: t.title, meta: fmt(t.date) + (t.time ? ' ' + t.time : '') + (t.done ? ' · 已完成' : '') };
    }));

    add('学习计划', (s.study || []).map(function (g) {
      var done = g.weekly.filter(function (w) { return w.done; }).length;
      var minutes = g.logs.reduce(function (sum, l) { return sum + (Number(l.minutes) || 0); }, 0);
      return { main: g.title, meta: '每周固定 ' + g.plan.length + ' 项 · 本周任务 ' + done + '/' + g.weekly.length + ' · 累计 ' + U.fmtDuration(minutes) };
    }));

    var WORK_STATUS = { todo: '未开始', doing: '进行中', paused: '已搁置', done: '已完成' };
    add('工作事项', (s.work || []).map(function (w) {
      return {
        main: w.title,
        meta: (w.project ? w.project + ' · ' : '') + (WORK_STATUS[w.status] || w.status) + ' · ' + w.progress + '%' + (w.due ? ' · 截止 ' + fmt(w.due) : '')
      };
    }));

    add('工作成就', (s.achievements || []).map(function (a) {
      return { main: a.title, meta: [fmt(a.date), a.project, a.impact].filter(Boolean).join(' · ') };
    }));

    add('比赛', (s.comps || []).map(function (c) {
      var result = c.result && [c.result.award, c.result.rank].filter(Boolean).join(' ');
      return { main: c.name, meta: [c.level, fmt(c.date), result].filter(Boolean).join(' · ') };
    }));

    add('考试', (s.exams || []).map(function (e) {
      return { main: e.name, meta: [fmt(e.date), '复习 ' + e.progress + '%', e.score ? '成绩 ' + e.score : ''].filter(Boolean).join(' · ') };
    }));

    add('奖项', (s.awards || []).map(function (a) {
      return { main: a.name, meta: [a.level, a.issuer, fmt(a.date)].filter(Boolean).join(' · ') };
    }));

    add('娱乐', (s.ents || []).map(function (e) {
      return { main: e.title, meta: [e.category, e.status, e.rating ? '★ ' + e.rating : ''].filter(Boolean).join(' · ') };
    }));

    add('健身', (s.fitness || []).map(function (f) {
      return { main: f.type + ' ' + f.minutes + ' 分钟', meta: fmt(f.date) + ' · ' + f.intensity + '强度 · ' + f.kcal + ' kcal' };
    }));

    add('自定义模块', (s.custom || []).map(function (m) {
      return { main: m.name, meta: m.entries.length + ' 条记录' };
    }));

    return out;
  }

  function wrap(ctx, text, maxWidth) {
    var chars = String(text).split('');
    var lines = [];
    var line = '';
    for (var i = 0; i < chars.length; i++) {
      var test = line + chars[i];
      if (line && ctx.measureText(test).width > maxWidth) {
        lines.push(line);
        line = chars[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }

  function buildPages(state) {
    var pages = [];
    var canvas = null;
    var ctx = null;
    var y = 0;

    function newPage() {
      canvas = document.createElement('canvas');
      canvas.width = PAGE_W;
      canvas.height = PAGE_H;
      ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, PAGE_W, PAGE_H);
      pages.push(canvas);
      y = MARGIN;
    }

    function text(value, size, color, gap, bold) {
      var font = (bold ? 'bold ' : '') + size + 'px ' + FONT;
      var lh = size * 1.6;
      ctx.font = font;
      ctx.fillStyle = color;
      var lines = wrap(ctx, value, PAGE_W - MARGIN * 2);
      for (var i = 0; i < lines.length; i++) {
        if (y + lh > PAGE_H - MARGIN - 40) newPage();
        ctx.font = font;
        ctx.fillStyle = color;
        ctx.fillText(lines[i], MARGIN, y + size);
        y += lh;
      }
      y += gap || 0;
    }

    newPage();
    text('Dawn · 数据备份', 40, '#221d19', 4, true);
    text('导出时间：' + U.fmtDate(U.todayISO(), true) + ' ' + U.clock(), 20, '#8e8379', 24);

    sections(state).forEach(function (section) {
      if (y > PAGE_H - MARGIN - 180) newPage();
      text(section.title, 28, '#c2440f', 6, true);
      var items = section.items.slice(0, 60);
      items.forEach(function (item) {
        text(item.main, 21, '#221d19', 0);
        if (item.meta) text(item.meta, 17, '#8e8379', 12);
        else y += 8;
      });
      if (section.items.length > 60) {
        text('（仅列出前 60 条，共 ' + section.items.length + ' 条）', 16, '#8e8379', 6);
      }
      y += 22;
    });

    pages.forEach(function (page, index) {
      var c = page.getContext('2d');
      c.font = '16px ' + FONT;
      c.fillStyle = '#b0a69b';
      c.fillText('第 ' + (index + 1) + ' / ' + pages.length + ' 页', PAGE_W - MARGIN - 90, PAGE_H - 40);
    });

    return pages;
  }

  /* Assemble JPEG pages into a valid PDF (DCTDecode images). */
  function assemble(pages) {
    var chunks = [];
    var offsets = [];
    var pos = 0;

    function encode(str) { return new TextEncoder().encode(str); }
    function push(data) {
      var bytes = typeof data === 'string' ? encode(data) : data;
      chunks.push(bytes);
      pos += bytes.length;
    }
    function obj(number, body) {
      offsets[number] = pos;
      push(number + ' 0 obj\n' + body + '\nendobj\n');
    }

    push('%PDF-1.4\n');
    push(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

    var count = pages.length;
    var kids = [];
    for (var i = 0; i < count; i++) kids.push((3 + i * 3) + ' 0 R');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + count + ' >>');

    for (var j = 0; j < count; j++) {
      var page = pages[j];
      var pageObj = 3 + j * 3;
      var contentObj = 4 + j * 3;
      var imageObj = 5 + j * 3;
      var content = 'q 595 0 0 842 0 0 cm /Im0 Do Q';

      obj(pageObj, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ' + imageObj + ' 0 R >> >> /Contents ' + contentObj + ' 0 R >>');

      offsets[contentObj] = pos;
      push(contentObj + ' 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream\nendobj\n');

      offsets[imageObj] = pos;
      push(imageObj + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + page.width + ' /Height ' + page.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + page.jpeg.length + ' >>\nstream\n');
      push(page.jpeg);
      push('\nendstream\nendobj\n');
    }

    var maxObj = 2 + count * 3;
    var xref = 'xref\n0 ' + (maxObj + 1) + '\n0000000000 65535 f \n';
    for (var k = 1; k <= maxObj; k++) {
      xref += String(offsets[k] || 0).padStart(10, '0') + ' 00000 n \n';
    }
    var startxref = pos;
    push(xref);
    push('trailer\n<< /Size ' + (maxObj + 1) + ' /Root 1 0 R >>\nstartxref\n' + startxref + '\n%%EOF');

    var total = 0;
    chunks.forEach(function (c) { total += c.length; });
    var out = new Uint8Array(total);
    var offset = 0;
    chunks.forEach(function (c) { out.set(c, offset); offset += c.length; });
    return out;
  }

  function render(state) {
    var images = buildPages(state).map(function (canvas) {
      var base64 = canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
      var binary = global.atob(base64);
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return { width: canvas.width, height: canvas.height, jpeg: bytes };
    });
    var pdf = assemble(images);
    return {
      blob: new Blob([pdf], { type: 'application/pdf' }),
      filename: 'Dawn-备份-' + U.todayISO() + '.pdf',
      bytes: pdf
    };
  }

  global.DawnPDF = { assemble: assemble, render: render, sections: sections };
})(window);
