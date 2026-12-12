/* Dawn · views: exams / awards / entertainment */
(function () {
  'use strict';

  function state() { return Store.state; }

  /* =========================================================
     EXAMS
     ========================================================= */
  var Exams = { title: '考试计划', sub: '每场考试的日期、复习进度和成绩', actions: {}, forms: {}, changes: {} };

  Exams.render = function () {
    var s = state();
    if (!s.exams.length) {
      return '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="exam-add">新建考试</button></div>' +
        '<div class="card">' + UI.empty('cap', '还没有登记考试', '记下考试日期和科目，临近时首页会自动提醒。',
          '<button class="btn btn-primary btn-sm" type="button" data-action="exam-add">新建考试</button>') + '</div>';
    }

    var list = s.exams.slice().sort(function (a, b) {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date < b.date ? -1 : 1;
    });

    var rows = list.map(function (e) {
      var d = e.date ? U.daysUntil(e.date) : null;
      var chip = '<span class="chip">日期待定</span>';
      if (d !== null) {
        if (d > 0) chip = '<span class="chip ' + (d <= 7 ? 'is-urgent' : d <= 30 ? 'is-soon' : '') + '">还有 ' + d + ' 天</span>';
        else if (d === 0) chip = '<span class="chip is-urgent">今天考试</span>';
        else chip = '<span class="chip is-past">' + (-d) + ' 天前</span>';
      }
      var dateBlock = e.date
        ? '<span class="exam-day">' + U.esc(U.parseISO(e.date).getDate()) + '</span><span class="exam-month">' + U.esc((U.parseISO(e.date).getMonth() + 1)) + '月 · ' + U.esc(U.weekdayCN(e.date)) + '</span>'
        : '<span class="exam-day">–</span><span class="exam-month">待定</span>';

      return '<article class="exam-row">' +
        '<div class="exam-date">' + dateBlock + '</div>' +
        '<div class="exam-main">' +
          '<div class="exam-top"><h3>' + U.esc(e.name) + '</h3>' + chip + '</div>' +
          '<div class="exam-meta">' +
            (e.subject ? '<span>' + U.esc(e.subject) + '</span>' : '') +
            (e.time ? '<span>' + U.esc(e.time) + '</span>' : '') +
            (e.place ? '<span>' + U.esc(e.place) + '</span>' : '') +
            (e.note ? '<span>' + U.esc(e.note) + '</span>' : '') +
          '</div>' +
          '<div class="exam-body">' +
            '<div class="exam-prog"><span>复习进度 <b>' + e.progress + '%</b></span>' +
              '<input type="range" min="0" max="100" step="5" value="' + e.progress + '" data-change="exam-progress" data-id="' + e.id + '" aria-label="复习进度" ' +
                'style="background:linear-gradient(90deg,#d9a441 ' + e.progress + '%,#f1ebe3 ' + e.progress + '%)" />' +
            '</div>' +
            '<input class="input score-input" name="score" placeholder="成绩" value="' + U.esc(e.score) + '" data-change="exam-score" data-id="' + e.id + '" maxlength="20" aria-label="成绩" />' +
            '<button class="icon-btn" type="button" data-action="exam-edit" data-id="' + e.id + '" aria-label="编辑">' + UI.icon('edit') + '</button>' +
            '<button class="icon-btn" type="button" data-action="exam-del" data-id="' + e.id + '" aria-label="删除">' + UI.icon('trash') + '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');

    return '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="exam-add">新建考试</button>' +
      '<span class="hint">复习进度拖动滑块就能调，考完把成绩填上</span></div>' +
      '<div class="exam-list">' + rows + '</div>';
  };

  function examForm(e) {
    e = e || { name: '', subject: '', date: '', time: '', place: '', progress: 0, score: '', note: '' };
    return '<div class="field"><label>考试名称</label><input class="input" name="name" value="' + U.esc(e.name) + '" maxlength="80" required placeholder="例如：英语四级、教师资格证笔试" /></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>科目</label><input class="input" name="subject" value="' + U.esc(e.subject) + '" maxlength="40" /></div>' +
        '<div class="field"><label>考试日期</label><input class="input" type="date" name="date" value="' + U.esc(e.date) + '" /></div>' +
      '</div>' +
      '<div class="field-row">' +
        '<div class="field"><label>时间</label><input class="input" name="time" value="' + U.esc(e.time) + '" maxlength="20" placeholder="例如：9:00-11:30" /></div>' +
        '<div class="field"><label>地点</label><input class="input" name="place" value="' + U.esc(e.place) + '" maxlength="60" /></div>' +
      '</div>' +
      '<div class="field"><label>备注 <span class="hint-line">报名信息、要带的东西</span></label><textarea class="textarea" name="note" maxlength="500">' + U.esc(e.note) + '</textarea></div>';
  }

  Exams.actions['exam-add'] = function () {
    UI.modal({
      title: '新建考试', body: examForm(null),
      onSubmit: function (values) {
        var name = String(values.name || '').trim();
        if (!name) return false;
        state().exams.push({
          id: U.uid(), name: name, subject: values.subject || '',
          date: values.date || '', time: values.time || '', place: values.place || '',
          progress: 0, score: '', note: values.note || ''
        });
        Store.save(); App.refresh();
      }
    });
  };

  Exams.actions['exam-edit'] = function (data) {
    var e = state().exams.filter(function (x) { return x.id === data.id; })[0];
    if (!e) return;
    UI.modal({
      title: '编辑考试', body: examForm(e),
      footerExtra: '<button class="btn btn-danger" type="button" data-action="exam-del" data-id="' + e.id + '" style="margin-right:auto">删除</button>',
      onSubmit: function (values) {
        var name = String(values.name || '').trim();
        if (!name) return false;
        e.name = name; e.subject = values.subject || ''; e.date = values.date || '';
        e.time = values.time || ''; e.place = values.place || ''; e.note = values.note || '';
        Store.save(); App.refresh();
      }
    });
  };

  Exams.actions['exam-del'] = function (data) {
    var e = state().exams.filter(function (x) { return x.id === data.id; })[0];
    if (!e) return;
    UI.askDelete('删除考试', '「' + e.name + '」及其复习进度、成绩会放进回收站。', function () {
      Store.trash('exam', e.name, e);
      state().exams = state().exams.filter(function (x) { return x.id !== data.id; });
      UI.closeModal(); Store.save(); App.refresh();
      UI.toast('已删除');
    }, function () {
      Exams.actions['exam-edit']({ id: data.id });
    });
  };

  Exams.changes['exam-progress'] = function (data, el) {
    var e = state().exams.filter(function (x) { return x.id === data.id; })[0];
    if (!e) return;
    e.progress = U.clamp(Number(el.value) || 0, 0, 100);
    Store.save(); App.refresh();
  };

  Exams.changes['exam-score'] = function (data, el) {
    var e = state().exams.filter(function (x) { return x.id === data.id; })[0];
    if (!e) return;
    e.score = el.value.trim();
    Store.save(); App.refresh();
  };

  /* =========================================================
     AWARDS
     ========================================================= */
  var Awards = { title: '奖项汇总', sub: '拿过的奖，按年份和级别都翻得到', actions: {}, forms: {}, changes: {} };

  var awardYear = '';
  var awardLevel = '';

  Awards.render = function () {
    var s = state();
    var all = s.awards.slice().sort(function (a, b) {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date < b.date ? 1 : -1;
    });

    var years = {};
    all.forEach(function (a) { if (a.date) years[a.date.slice(0, 4)] = true; });
    var yearList = Object.keys(years).sort().reverse();

    var levels = {};
    all.forEach(function (a) { levels[a.level] = (levels[a.level] || 0) + 1; });
    var levelList = ['国家级', '省级', '市级', '校级', '国际级', '其他'].filter(function (l) { return levels[l]; });

    var filtered = all.filter(function (a) {
      if (awardYear && (!a.date || a.date.slice(0, 4) !== awardYear)) return false;
      if (awardLevel && a.level !== awardLevel) return false;
      return true;
    });

    var thisYear = String(new Date().getFullYear());
    var stats = '<div class="stats-row">' +
      '<div class="mini-stat"><b>' + all.length + '</b><span>共记录</span></div>' +
      '<div class="mini-stat"><b>' + all.filter(function (a) { return a.date && a.date.slice(0, 4) === thisYear; }).length + '</b><span>' + thisYear + ' 年</span></div>' +
      levelList.map(function (l) {
        return '<div class="mini-stat"><b>' + levels[l] + '</b><span>' + U.esc(l) + '</span></div>';
      }).join('') +
    '</div>';

    var rows = filtered.map(function (a) {
      return '<tr>' +
        '<td><div class="cell-title">' + U.esc(a.name) + '</div>' + (a.note ? '<div class="cell-sub">' + U.esc(a.note) + '</div>' : '') + '</td>' +
        '<td><span class="pill">' + U.esc(a.level) + '</span></td>' +
        '<td>' + U.esc(a.issuer || '—') + '</td>' +
        '<td>' + U.esc(a.date ? U.fmtDate(a.date, true) : '—') + '</td>' +
        '<td class="muted">' + U.esc(a.source || '—') + '</td>' +
        '<td>' + (a.photo
          ? '<button class="award-thumb-btn" type="button" data-action="award-photo-view" data-id="' + a.id + '" aria-label="查看奖项图片"><img class="award-thumb" src="' + a.photo + '" alt="奖项图片" /></button>'
          : '<span class="muted">—</span>') + '</td>' +
        '<td><div class="row-actions">' +
          '<button class="icon-btn" type="button" data-action="award-edit" data-id="' + a.id + '" aria-label="编辑">' + UI.icon('edit') + '</button>' +
          '<button class="icon-btn" type="button" data-action="award-del" data-id="' + a.id + '" aria-label="删除">' + UI.icon('trash') + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    var table = filtered.length
      ? '<div class="table-wrap"><table class="table"><thead><tr><th>奖项</th><th>级别</th><th>颁发单位</th><th>时间</th><th>来源</th><th>佐证</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
      : '<div class="card">' + UI.empty('medal', all.length ? '这个筛选下没有记录' : '还没有记录奖项', all.length ? '换个年份或级别看看。' : '比赛的结果可以一键记进来，也可以手动添加。',
          '<button class="btn btn-primary btn-sm" type="button" data-action="award-add">添加奖项</button>') + '</div>';

    return '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="award-add">添加奖项</button>' +
        '<span class="hint">级别和年份可以筛，统计会跟着变</span></div>' +
      stats +
      '<div class="filters">' +
        '<select class="select" data-change="award-year" aria-label="按年份筛选">' +
          '<option value="">全部年份</option>' +
          yearList.map(function (y) { return '<option value="' + y + '"' + (awardYear === y ? ' selected' : '') + '>' + y + ' 年</option>'; }).join('') +
        '</select>' +
        '<select class="select" data-change="award-level" aria-label="按级别筛选">' +
          '<option value="">全部级别</option>' +
          ['国家级', '省级', '市级', '校级', '国际级', '其他'].map(function (l) { return '<option value="' + l + '"' + (awardLevel === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') +
        '</select>' +
        '<span class="hint">共 ' + filtered.length + ' 条</span>' +
      '</div>' +
      table;
  };

  var AWARD_LEVELS = ['国家级', '省级', '市级', '校级', '国际级', '其他'];

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          function draw(maxEdge, quality) {
            var scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
            var w = Math.max(1, Math.round(img.width * scale));
            var h = Math.max(1, Math.round(img.height * scale));
            var canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            return canvas.toDataURL('image/jpeg', quality);
          }
          var data = draw(900, 0.72);
          if (data.length > 400000) data = draw(640, 0.6);
          if (data.length > 400000) { reject(new Error('图片太大，请换一张小一点的')); return; }
          resolve(data);
        };
        img.onerror = function () { reject(new Error('这个文件不是有效的图片')); };
        img.src = reader.result;
      };
      reader.onerror = function () { reject(new Error('图片读取失败')); };
      reader.readAsDataURL(file);
    });
  }

  function photoField(a) {
    var has = !!a.photo;
    return '<div class="field"><label>图片佐证 <span class="hint-line">证书照片或截图，可选</span></label>' +
      '<div class="photo-box">' +
        '<img id="awardPhotoPreview" class="award-photo-preview" alt="奖项图片预览" src="' + (has ? a.photo : '') + '" style="' + (has ? '' : 'display:none') + '" />' +
        '<div class="photo-actions">' +
          '<label class="btn btn-sm">选择图片<input id="awardPhotoInput" type="file" accept="image/*" hidden /></label>' +
          '<button class="btn btn-sm" type="button" data-action="award-photo-remove">移除</button>' +
        '</div>' +
        '<p id="awardPhotoEmpty" class="hint" style="margin:0">' + (has ? '' : '还没有图片') + '</p>' +
      '</div>' +
      '<input type="hidden" name="photo" id="awardPhotoValue" value="' + U.esc(a.photo || '') + '" />' +
      '<input type="hidden" name="photoName" id="awardPhotoName" value="' + U.esc(a.photoName || '') + '" />' +
    '</div>';
  }

  function wirePhoto(box) {
    var input = box.querySelector('#awardPhotoInput');
    if (!input) return;
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      compressImage(file).then(function (dataUrl) {
        var value = box.querySelector('#awardPhotoValue');
        var name = box.querySelector('#awardPhotoName');
        var img = box.querySelector('#awardPhotoPreview');
        var empty = box.querySelector('#awardPhotoEmpty');
        if (value) value.value = dataUrl;
        if (name) name.value = file.name;
        if (img) { img.src = dataUrl; img.style.display = 'block'; }
        if (empty) empty.textContent = '';
      }).catch(function (err) {
        UI.toast(err.message || '图片处理失败', 'error');
      });
    });
  }

  function awardForm(a) {
    a = a || { name: '', level: '校级', issuer: '', date: '', source: '', note: '', photo: '', photoName: '' };
    return '<div class="field"><label>奖项名称</label><input class="input" name="name" value="' + U.esc(a.name) + '" maxlength="80" required /></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>级别</label><select class="select" name="level">' + UI.options(AWARD_LEVELS, a.level) + '</select></div>' +
        '<div class="field"><label>获得日期</label><input class="input" type="date" name="date" value="' + U.esc(a.date) + '" /></div>' +
      '</div>' +
      '<div class="field"><label>颁发单位</label><input class="input" name="issuer" value="' + U.esc(a.issuer) + '" maxlength="60" /></div>' +
      '<div class="field"><label>来源 <span class="hint-line">哪个比赛、哪次考试</span></label><input class="input" name="source" value="' + U.esc(a.source) + '" maxlength="80" /></div>' +
      '<div class="field"><label>备注</label><textarea class="textarea" name="note" maxlength="500">' + U.esc(a.note) + '</textarea></div>' +
      photoField(a);
  }

  Awards.actions['award-add'] = function () {
    var box = UI.modal({
      title: '添加奖项', body: awardForm(null),
      onSubmit: function (values) {
        var name = String(values.name || '').trim();
        if (!name) return false;
        var award = {
          id: U.uid(), name: name, level: values.level || '其他',
          issuer: values.issuer || '', date: values.date || '',
          source: values.source || '', note: values.note || '',
          photo: values.photo || '', photoName: values.photoName || ''
        };
        state().awards.push(award);
        if (!Store.save()) {
          state().awards.pop();
          Store.setStatus('local');
          UI.toast('本地空间不足，图片没保存成功，换一张小一点的', 'error');
          return false;
        }
        App.refresh();
      }
    });
    wirePhoto(box);
  };

  Awards.actions['award-edit'] = function (data) {
    var a = state().awards.filter(function (x) { return x.id === data.id; })[0];
    if (!a) return;
    var box = UI.modal({
      title: '编辑奖项', body: awardForm(a),
      footerExtra: '<button class="btn btn-danger" type="button" data-action="award-del" data-id="' + a.id + '" style="margin-right:auto">删除</button>',
      onSubmit: function (values) {
        var name = String(values.name || '').trim();
        if (!name) return false;
        var prev = { name: a.name, level: a.level, issuer: a.issuer, date: a.date, source: a.source, note: a.note, photo: a.photo, photoName: a.photoName };
        a.name = name; a.level = values.level; a.issuer = values.issuer || '';
        a.date = values.date || ''; a.source = values.source || ''; a.note = values.note || '';
        a.photo = values.photo || ''; a.photoName = values.photoName || '';
        if (!Store.save()) {
          a.name = prev.name; a.level = prev.level; a.issuer = prev.issuer; a.date = prev.date;
          a.source = prev.source; a.note = prev.note; a.photo = prev.photo; a.photoName = prev.photoName;
          Store.setStatus('local');
          UI.toast('本地空间不足，图片没保存成功，换一张小一点的', 'error');
          return false;
        }
        App.refresh();
      }
    });
    wirePhoto(box);
  };

  Awards.actions['award-photo-remove'] = function () {
    var value = document.getElementById('awardPhotoValue');
    var name = document.getElementById('awardPhotoName');
    var img = document.getElementById('awardPhotoPreview');
    var empty = document.getElementById('awardPhotoEmpty');
    if (value) value.value = '';
    if (name) name.value = '';
    if (img) { img.removeAttribute('src'); img.style.display = 'none'; }
    if (empty) empty.textContent = '还没有图片';
  };

  Awards.actions['award-photo-view'] = function (data) {
    var a = state().awards.filter(function (x) { return x.id === data.id; })[0];
    if (!a || !a.photo) return;
    UI.modal({
      title: a.name + ' · 图片佐证',
      body: '<img class="award-photo-full" src="' + a.photo + '" alt="奖项图片" />',
      hideSubmit: true
    });
  };

  Awards.actions['award-del'] = function (data) {
    var a = state().awards.filter(function (x) { return x.id === data.id; })[0];
    if (!a) return;
    UI.askDelete('删除奖项', '「' + a.name + '」会放进回收站，可以恢复。', function () {
      Store.trash('award', a.name, a);
      state().awards = state().awards.filter(function (x) { return x.id !== data.id; });
      UI.closeModal(); Store.save(); App.refresh();
      UI.toast('已删除');
    }, function () {
      Awards.actions['award-edit']({ id: data.id });
    });
  };

  Awards.changes['award-year'] = function (data, el) { awardYear = el.value; App.refresh(); };
  Awards.changes['award-level'] = function (data, el) { awardLevel = el.value; App.refresh(); };

  /* =========================================================
     ENTERTAINMENT
     ========================================================= */
  var Ents = { title: '娱乐计划', sub: '想看的、想玩的、想去的，先攒着', actions: {}, forms: {}, changes: {} };

  var entCategory = '全部';
  var CATEGORIES = ['影视', '游戏', '书籍', '旅行', '其他'];

  Ents.render = function () {
    var s = state();
    var all = s.ents.slice().sort(function (a, b) {
      var rank = { '想看': 0, '进行中': 1, '已完成': 2 };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      if (!a.targetDate) return 1;
      if (!b.targetDate) return -1;
      return a.targetDate < b.targetDate ? -1 : 1;
    });
    var list = all.filter(function (e) { return entCategory === '全部' || e.category === entCategory; });

    var chips = ['全部'].concat(CATEGORIES).map(function (c) {
      return '<button class="chip' + (entCategory === c ? ' is-on' : '') + '" type="button" data-action="ent-filter" data-cat="' + c + '">' + c + '</button>';
    }).join('');

    var cards = list.map(function (e) {
      var stars = '';
      for (var i = 1; i <= 5; i++) {
        stars += '<button class="star' + (i <= e.rating ? ' is-on' : '') + '" type="button" data-action="ent-rate" data-id="' + e.id + '" data-value="' + i + '" aria-label="' + i + ' 星">★</button>';
      }
      return '<article class="ent-card">' +
        '<div class="ent-top"><span class="tag tag-ent">' + U.esc(e.category) + '</span>' +
          '<div class="ent-tools">' +
            '<button class="icon-btn" type="button" data-action="ent-edit" data-id="' + e.id + '" aria-label="编辑">' + UI.icon('edit') + '</button>' +
            '<button class="icon-btn" type="button" data-action="ent-del" data-id="' + e.id + '" aria-label="删除">' + UI.icon('trash') + '</button>' +
            '<select class="select ent-status" data-change="ent-status" data-id="' + e.id + '" aria-label="状态">' +
              UI.options(['想看', '进行中', '已完成'], e.status) +
            '</select>' +
          '</div>' +
        '</div>' +
        '<h3>' + U.esc(e.title) + '</h3>' +
        (e.note ? '<p class="ent-note">' + U.esc(e.note) + '</p>' : '') +
        '<div class="ent-foot">' +
          '<div class="stars">' + stars + '</div>' +
          '<span class="ent-date">' + (e.targetDate ? U.esc(U.fmtShort(e.targetDate) + ' · ' + U.fmtRelative(e.targetDate)) : '') + '</span>' +
        '</div>' +
      '</article>';
    }).join('');

    var open = all.filter(function (e) { return e.status !== '已完成'; }).length;

    return '<div class="page-actions"><button class="btn btn-primary" type="button" data-action="ent-add">新增娱乐计划</button>' +
        '<span class="hint">' + open + ' 项还没完成</span></div>' +
      '<div class="chips" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">' + chips + '</div>' +
      (list.length ? '<div class="ent-grid">' + cards + '</div>'
        : '<div class="card">' + UI.empty('game', '这里还空着', '想看哪部剧、想玩哪个游戏，先记下来。',
          '<button class="btn btn-primary btn-sm" type="button" data-action="ent-add">记一个</button>') + '</div>');
  };

  function entForm(e) {
    e = e || { title: '', category: '影视', status: '想看', targetDate: '', note: '' };
    return '<div class="field"><label>名称</label><input class="input" name="title" value="' + U.esc(e.title) + '" maxlength="80" required /></div>' +
      '<div class="field-row">' +
        '<div class="field"><label>分类</label><select class="select" name="category">' + UI.options(CATEGORIES, e.category) + '</select></div>' +
        '<div class="field"><label>状态</label><select class="select" name="status">' + UI.options(['想看', '进行中', '已完成'], e.status) + '</select></div>' +
      '</div>' +
      '<div class="field"><label>安排在 <span class="hint-line">比如这周末，可留空</span></label><input class="input" type="date" name="targetDate" value="' + U.esc(e.targetDate) + '" /></div>' +
      '<div class="field"><label>备注</label><textarea class="textarea" name="note" maxlength="300" placeholder="在哪看、和谁去、为什么想看">' + U.esc(e.note) + '</textarea></div>';
  }

  Ents.actions['ent-add'] = function () {
    UI.modal({
      title: '新增娱乐计划', body: entForm(null),
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) return false;
        state().ents.push({
          id: U.uid(), title: title, category: values.category || '其他',
          status: values.status || '想看', rating: 0,
          targetDate: values.targetDate || '', note: values.note || ''
        });
        Store.save(); App.refresh();
      }
    });
  };

  Ents.actions['ent-edit'] = function (data) {
    var e = state().ents.filter(function (x) { return x.id === data.id; })[0];
    if (!e) return;
    UI.modal({
      title: '编辑娱乐计划', body: entForm(e),
      footerExtra: '<button class="btn btn-danger" type="button" data-action="ent-del" data-id="' + e.id + '" style="margin-right:auto">删除</button>',
      onSubmit: function (values) {
        var title = String(values.title || '').trim();
        if (!title) return false;
        e.title = title; e.category = values.category; e.status = values.status;
        e.targetDate = values.targetDate || ''; e.note = values.note || '';
        Store.save(); App.refresh();
      }
    });
  };

  Ents.actions['ent-del'] = function (data) {
    var e = state().ents.filter(function (x) { return x.id === data.id; })[0];
    if (!e) return;
    UI.askDelete('删除娱乐计划', '「' + e.title + '」会放进回收站，可以恢复。', function () {
      Store.trash('ent', e.title, e);
      state().ents = state().ents.filter(function (x) { return x.id !== data.id; });
      UI.closeModal(); Store.save(); App.refresh();
      UI.toast('已删除');
    }, function () {
      Ents.actions['ent-edit']({ id: data.id });
    });
  };

  Ents.actions['ent-filter'] = function (data) {
    entCategory = data.cat;
    App.refresh();
  };

  Ents.actions['ent-rate'] = function (data) {
    var e = state().ents.filter(function (x) { return x.id === data.id; })[0];
    if (!e) return;
    var value = Number(data.value);
    e.rating = e.rating === value ? 0 : value;
    Store.save(); App.refresh();
  };

  Ents.changes['ent-status'] = function (data, el) {
    var e = state().ents.filter(function (x) { return x.id === data.id; })[0];
    if (!e) return;
    e.status = el.value;
    if (e.status === '已完成') e.rating = e.rating || 0;
    Store.save(); App.refresh();
  };

  window.ViewsExams = Exams;
  window.ViewsAwards = Awards;
  window.ViewsEnts = Ents;
})();
