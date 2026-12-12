/* Dawn · data store: localStorage mirror + data.json file */
(function (global) {
  'use strict';

  var KEY = 'dawn.data.v1';
  var DB_NAME = 'dawnapp';
  var DB_STORE = 'kv';

  var Store = {};
  Store.state = null;
  Store.fileHandle = null;
  Store.fileBroken = false;
  Store.needsPermission = false;
  Store.onStatus = null;
  Store.storageError = false;
  Store.fileBlocked = (typeof location !== 'undefined' && location.protocol === 'file:');

  /* file:// pages are sandboxed: browsers refuse to show a file picker there. */
  Store.canUseFile = function () {
    return !Store.fileBlocked && typeof window.showSaveFilePicker === 'function';
  };

  /* ---------- shape helpers ---------- */
  function blank() {
    return {
      app: 'dawn',
      version: 1,
      updatedAt: 0,
      memos: [],
      todos: [],
      plans: [],
      study: [],
      work: [],
      achievements: [],
      comps: [],
      exams: [],
      awards: [],
      ents: [],
      fitness: [],
      custom: [],
      trash: [],
      settings: { weight: 65, theme: 'warm' }
    };
  }

  function asArray(v) { return Array.isArray(v) ? v : []; }
  function str(v) { return typeof v === 'string' ? v : (v == null ? '' : String(v)); }
  function num(v, def) { var n = Number(v); return isFinite(n) ? n : def; }
  function bool(v) { return !!v; }
  function isoOr(v, def) { return U.isValidISO(v) ? v : def; }

  function normalize(raw) {
    var data = Object.assign(blank(), raw && typeof raw === 'object' ? raw : {});
    var today = U.todayISO();
    data.app = 'dawn';
    data.version = 1;
    data.updatedAt = num(data.updatedAt, 0);

    data.memos = asArray(data.memos).filter(Boolean).map(function (m) {
      return {
        id: str(m.id) || U.uid(),
        text: str(m.text),
        done: bool(m.done),
        createdAt: num(m.createdAt, Date.now())
      };
    }).filter(function (m) { return m.text.trim() !== ''; });

    data.todos = asArray(data.todos).filter(Boolean).map(function (t) {
      var time = str(t.time);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) time = '';
      return {
        id: str(t.id) || U.uid(),
        title: str(t.title),
        date: isoOr(t.date, today),
        time: time,
        priority: ['high', 'normal', 'low'].indexOf(t.priority) >= 0 ? t.priority : 'normal',
        done: bool(t.done),
        note: str(t.note),
        createdAt: num(t.createdAt, Date.now())
      };
    }).filter(function (t) { return t.title.trim() !== ''; });

    data.plans = asArray(data.plans).filter(Boolean).map(function (p) {
      var time = str(p.time);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) time = '';
      return {
        id: str(p.id) || U.uid(),
        title: str(p.title),
        date: isoOr(p.date, today),
        time: time,
        done: bool(p.done),
        note: str(p.note)
      };
    }).filter(function (p) { return p.title.trim() !== ''; });

    data.study = asArray(data.study).filter(Boolean).map(function (g) {
      return {
        id: str(g.id) || U.uid(),
        title: str(g.title),
        desc: str(g.desc),
        deadline: isoOr(g.deadline, ''),
        weekly: asArray(g.weekly).filter(Boolean).map(function (w) {
          return { id: str(w.id) || U.uid(), text: str(w.text), done: bool(w.done) };
        }).filter(function (w) { return w.text.trim() !== ''; }),
        plan: asArray(g.plan).filter(Boolean).map(function (p) {
          var wd = Number(p.weekday);
          return {
            id: str(p.id) || U.uid(),
            weekday: (wd >= 1 && wd <= 7) ? wd : 1,
            text: str(p.text),
            minutes: U.clamp(num(p.minutes, 30), 0, 600),
            lastDone: isoOr(p.lastDone, ''),
            lastLogId: str(p.lastLogId)
          };
        }).filter(function (p) { return p.text.trim() !== ''; }),
        logs: asArray(g.logs).filter(Boolean).map(function (l) {
          return {
            id: str(l.id) || U.uid(),
            date: isoOr(l.date, today),
            minutes: Math.max(0, num(l.minutes, 0)),
            note: str(l.note)
          };
        })
      };
    }).filter(function (g) { return g.title.trim() !== ''; });

    var workStatus = ['todo', 'doing', 'paused', 'done'];
    data.work = asArray(data.work).filter(Boolean).map(function (w) {
      return {
        id: str(w.id) || U.uid(),
        title: str(w.title),
        project: str(w.project),
        priority: ['high', 'normal', 'low'].indexOf(w.priority) >= 0 ? w.priority : 'normal',
        due: isoOr(w.due, ''),
        status: workStatus.indexOf(w.status) >= 0 ? w.status : 'todo',
        progress: U.clamp(num(w.progress, 0), 0, 100),
        prevStatus: workStatus.indexOf(w.prevStatus) >= 0 ? w.prevStatus : '',
        prevProgress: U.clamp(num(w.prevProgress, 0), 0, 100),
        nextStep: str(w.nextStep),
        note: str(w.note)
      };
    }).filter(function (w) { return w.title.trim() !== ''; });

    var achvCats = ['效率', '质量', '协作', '创新', '其他'];
    data.achievements = asArray(data.achievements).filter(Boolean).map(function (a) {
      return {
        id: str(a.id) || U.uid(),
        title: str(a.title),
        date: isoOr(a.date, today),
        project: str(a.project),
        category: achvCats.indexOf(a.category) >= 0 ? a.category : '其他',
        impact: str(a.impact),
        note: str(a.note)
      };
    }).filter(function (a) { return a.title.trim() !== ''; });

    data.comps = asArray(data.comps).filter(Boolean).map(function (c) {
      return {
        id: str(c.id) || U.uid(),
        name: str(c.name),
        level: str(c.level) || '其他',
        signupDeadline: isoOr(c.signupDeadline, ''),
        date: isoOr(c.date, ''),
        place: str(c.place),
        note: str(c.note),
        materials: asArray(c.materials).filter(Boolean).map(function (m) {
          return { id: str(m.id) || U.uid(), text: str(m.text), done: bool(m.done) };
        }).filter(function (m) { return m.text.trim() !== ''; }),
        prep: asArray(c.prep).filter(Boolean).map(function (m) {
          return { id: str(m.id) || U.uid(), text: str(m.text), done: bool(m.done) };
        }).filter(function (m) { return m.text.trim() !== ''; }),
        result: {
          rank: str(c.result && c.result.rank),
          award: str(c.result && c.result.award)
        },
        review: str(c.review),
        transferred: bool(c.transferred)
      };
    }).filter(function (c) { return c.name.trim() !== ''; });

    data.exams = asArray(data.exams).filter(Boolean).map(function (e) {
      return {
        id: str(e.id) || U.uid(),
        name: str(e.name),
        subject: str(e.subject),
        date: isoOr(e.date, ''),
        time: str(e.time),
        place: str(e.place),
        progress: U.clamp(num(e.progress, 0), 0, 100),
        score: str(e.score),
        note: str(e.note)
      };
    }).filter(function (e) { return e.name.trim() !== ''; });

    data.awards = asArray(data.awards).filter(Boolean).map(function (a) {
      var photo = str(a.photo);
      if (photo.indexOf('data:image/') !== 0) photo = '';
      return {
        id: str(a.id) || U.uid(),
        name: str(a.name),
        level: str(a.level) || '其他',
        issuer: str(a.issuer),
        date: isoOr(a.date, ''),
        source: str(a.source),
        note: str(a.note),
        photo: photo,
        photoName: str(a.photoName)
      };
    }).filter(function (a) { return a.name.trim() !== ''; });

    var entCategories = ['影视', '游戏', '书籍', '旅行', '其他'];
    var entStatus = ['想看', '进行中', '已完成'];
    data.ents = asArray(data.ents).filter(Boolean).map(function (e) {
      return {
        id: str(e.id) || U.uid(),
        title: str(e.title),
        category: entCategories.indexOf(e.category) >= 0 ? e.category : '其他',
        status: entStatus.indexOf(e.status) >= 0 ? e.status : '想看',
        rating: U.clamp(num(e.rating, 0), 0, 5),
        targetDate: isoOr(e.targetDate, ''),
        note: str(e.note)
      };
    }).filter(function (e) { return e.title.trim() !== ''; });

    var fitTypes = ['跑步', '快走', '骑行', '游泳', '力量训练', '瑜伽', '跳绳', '其他'];
    var fitLevels = ['低', '中', '高'];
    data.fitness = asArray(data.fitness).filter(Boolean).map(function (f) {
      return {
        id: str(f.id) || U.uid(),
        date: isoOr(f.date, today),
        type: fitTypes.indexOf(f.type) >= 0 ? f.type : '其他',
        minutes: U.clamp(num(f.minutes, 30), 1, 600),
        intensity: fitLevels.indexOf(f.intensity) >= 0 ? f.intensity : '中',
        kcal: Math.max(0, Math.round(num(f.kcal, 0))),
        note: str(f.note)
      };
    }).filter(function (f) { return f.minutes > 0; });

    data.settings = {
      weight: U.clamp(num(data.settings && data.settings.weight, 65), 30, 200),
      theme: ['warm', 'sky', 'mint', 'rose'].indexOf(data.settings && data.settings.theme) >= 0
        ? data.settings.theme : 'warm'
    };

    var customIcons = ['book', 'star', 'pulse', 'calendar', 'briefcase', 'game', 'file'];
    data.custom = asArray(data.custom).filter(Boolean).map(function (m) {
      return {
        id: str(m.id) || U.uid(),
        name: str(m.name),
        icon: customIcons.indexOf(m.icon) >= 0 ? m.icon : 'file',
        entries: asArray(m.entries).filter(Boolean).map(function (e) {
          return {
            id: str(e.id) || U.uid(),
            title: str(e.title),
            date: isoOr(e.date, today),
            note: str(e.note),
            done: bool(e.done),
            createdAt: num(e.createdAt, Date.now())
          };
        }).filter(function (e) { return e.title.trim() !== ''; })
      };
    }).filter(function (m) { return m.name.trim() !== ''; });

    data.trash = asArray(data.trash).filter(Boolean).map(function (t) {
      return {
        id: str(t.id) || U.uid(),
        kind: str(t.kind),
        label: str(t.label),
        moduleId: str(t.moduleId),
        data: t.data,
        deletedAt: num(t.deletedAt, Date.now())
      };
    }).filter(function (t) { return t.kind && t.data; }).slice(0, 100);

    return data;
  }

  /* ---------- IndexedDB (remembers the data.json handle) ---------- */
  function idbOpen() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) { reject(new Error('no indexedDB')); return; }
      var req = global.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('idb error')); };
    });
  }

  function idbGet(key) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, 'readonly');
        var req = tx.objectStore(DB_STORE).get(key);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function idbSet(key, value) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put(value, key);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function idbDel(key) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).delete(key);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { resolve(false); };
      });
    });
  }

  function withTimeout(promise, ms, fallback) {
    return new Promise(function (resolve) {
      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        resolve(fallback);
      }, ms);
      promise.then(function (value) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      }, function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(fallback);
      });
    });
  }

  /* ---------- status ---------- */
  Store.setStatus = function (kind, detail) {
    if (typeof Store.onStatus === 'function') Store.onStatus(kind, detail || '');
  };

  /* ---------- persistence ---------- */
  function persistLocal() {
    try {
      localStorage.setItem(KEY, JSON.stringify(Store.state));
      Store.storageError = false;
      return true;
    } catch (e) {
      Store.storageError = true;
      return false;
    }
  }

  Store.save = function () {
    if (!Store.state) return false;
    Store.state.updatedAt = Date.now();
    var ok = persistLocal();
    if (!ok) Store.setStatus('error', 'storage full');
    if (Store.fileHandle) Store.scheduleFileWrite();
    return ok;
  };

  var writeTimer = null;
  var writing = false;
  var writeAgain = false;

  Store.scheduleFileWrite = function () {
    if (!Store.fileHandle) return;
    Store.setStatus('saving');
    clearTimeout(writeTimer);
    writeTimer = setTimeout(function () { Store.writeFile(); }, 450);
  };

  Store.writeFile = function () {
    if (!Store.fileHandle) return Promise.resolve(false);
    if (writing) { writeAgain = true; return Promise.resolve(false); }
    writing = true;
    return Store.fileHandle.createWritable().then(function (writable) {
      return writable.write(JSON.stringify(Store.state, null, 2)).then(function () {
        return writable.close();
      });
    }).then(function () {
      Store.fileBroken = false;
      Store.needsPermission = false;
      Store.setStatus('file');
      return true;
    }).catch(function (err) {
      Store.fileBroken = true;
      Store.setStatus('error', (err && err.name) || 'write failed');
      return false;
    }).then(function (result) {
      writing = false;
      if (writeAgain) { writeAgain = false; Store.scheduleFileWrite(); }
      return result;
    });
  };

  /* ---------- startup ---------- */
  Store.loadLocal = function () {
    var state = null;
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (raw) {
      try { state = normalize(JSON.parse(raw)); } catch (e) { state = null; }
    }
    Store.state = state || blank();
    return Store.state;
  };

  function hasContent(state) {
    return ['memos', 'todos', 'study', 'work', 'comps', 'exams', 'awards', 'ents'].some(function (key) {
      return state[key] && state[key].length > 0;
    });
  }

  /* Tries to reconnect the remembered data.json. Never blocks the first paint. */
  Store.restoreFile = function () {
    return withTimeout(idbGet('fileHandle'), 1200, null).then(function (handle) {
      if (!handle || typeof handle.queryPermission !== 'function') return null;
      Store.fileHandle = handle;
      return handle.queryPermission({ mode: 'readwrite' }).then(function (permission) {
        if (permission === 'granted') {
          return Store.syncWithFile(true).catch(function () {
            Store.fileHandle = null;
            return idbDel('fileHandle');
          });
        }
        Store.needsPermission = true;
        return null;
      });
    }).catch(function () {
      /* IndexedDB not available: browser-only mode */
      return null;
    });
  };

  Store.init = function () {
    Store.loadLocal();
    return Store.restoreFile();
  };

  /* Reads data.json and decides who wins: the file, or the browser copy. */
  Store.syncWithFile = function (preferLocalIfNewer) {
    if (!Store.fileHandle) return Promise.reject(new Error('没有连接数据文件'));
    return Store.fileHandle.getFile().then(function (file) {
      return file.text();
    }).then(function (text) {
      var fileData = null;
      var parsed = null;
      if (text && text.trim()) {
        try { parsed = JSON.parse(text); } catch (e) {
          if (preferLocalIfNewer === false) throw new Error('这个文件不是有效的 JSON');
          parsed = null;
        }
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.todos)) {
          fileData = normalize(parsed);
        } else if (parsed && preferLocalIfNewer === false) {
          throw new Error('这个文件不像是 Dawn 的数据');
        }
      }
      var local = Store.state;
      if (!fileData) {
        if (hasContent(local)) Store.scheduleFileWrite();
        return 'local';
      }
      if (!preferLocalIfNewer) {
        Store.state = fileData;
        persistLocal();
        return 'file';
      }
      var fileIsNewer = (fileData.updatedAt || 0) > (local.updatedAt || 0);
      if (!hasContent(local) || fileIsNewer) {
        Store.state = fileData;
        persistLocal();
        return 'file';
      }
      Store.scheduleFileWrite();
      return 'local';
    });
  };

  Store.connectExisting = function () {
    if (!Store.canUseFile()) {
      return Promise.reject(new Error('浏览器不允许本地网页直接打开文件，请用「导入备份」代替'));
    }
    return window.showOpenFilePicker({
      multiple: false,
      types: [{ description: 'Dawn 数据文件', accept: { 'application/json': ['.json'] } }]
    }).then(function (handles) {
      var handle = handles[0];
      Store.fileHandle = handle;
      Store.fileBroken = false;
      Store.needsPermission = false;
      return Store.syncWithFile(false).then(function (source) {
        idbSet('fileHandle', handle).catch(function () {});
        Store.setStatus('file');
        return source;
      }).catch(function (err) {
        Store.fileHandle = null;
        throw err;
      });
    });
  };

  Store.connectNew = function () {
    if (!Store.canUseFile()) {
      return Promise.reject(new Error('浏览器不允许本地网页直接写文件，请用「导出备份」保存数据'));
    }
    return window.showSaveFilePicker({
      suggestedName: 'data.json',
      types: [{ description: 'Dawn 数据文件', accept: { 'application/json': ['.json'] } }]
    }).then(function (handle) {
      Store.fileHandle = handle;
      Store.fileBroken = false;
      Store.needsPermission = false;
      idbSet('fileHandle', handle).catch(function () {});
      return Store.writeFile().then(function (ok) {
        if (!ok) throw new Error('写入数据文件失败');
        persistLocal();
        return true;
      });
    });
  };

  Store.resumeFile = function () {
    if (!Store.fileHandle) return Promise.resolve(false);
    return Store.fileHandle.requestPermission({ mode: 'readwrite' }).then(function (permission) {
      if (permission !== 'granted') return false;
      return Store.syncWithFile(true).then(function () {
        Store.needsPermission = false;
        Store.fileBroken = false;
        Store.setStatus('file');
        return true;
      });
    });
  };

  Store.forgetFile = function () {
    Store.fileHandle = null;
    Store.fileBroken = false;
    Store.needsPermission = false;
    Store.setStatus('local');
    return idbDel('fileHandle').catch(function () {});
  };

  Store.exportBackup = function () {
    var name = 'dawn-backup-' + U.todayISO() + '.json';
    var blob = new Blob([JSON.stringify(Store.state, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    return name;
  };

  Store.importBackup = function (text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { throw new Error('文件内容不是有效的 JSON'); }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.todos)) {
      throw new Error('这不像是 Dawn 的备份文件');
    }
    Store.state = normalize(parsed);
    Store.save();
    return true;
  };

  Store.resetAll = function () {
    Store.state = blank();
    Store.save();
  };

  /* Record-level deletions go to the recycle bin instead of vanishing. */
  Store.trash = function (kind, label, data, moduleId) {
    if (!Store.state || !data) return;
    Store.state.trash.unshift({
      id: U.uid(),
      kind: kind,
      label: String(label || ''),
      moduleId: moduleId || '',
      data: data,
      deletedAt: Date.now()
    });
    if (Store.state.trash.length > 100) Store.state.trash.length = 100;
  };

  global.Store = Store;
})(window);
