/* Dawn · shared UI bits: icons, modal, toast, empty states */
(function (global) {
  'use strict';

  var UI = {};

  var ICONS = {
    home: '<path d="M4 10.4 12 4l8 6.4V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z"/>',
    book: '<path d="M4 5.2A1.7 1.7 0 0 1 5.7 3.5H20v17H5.7A1.7 1.7 0 0 1 4 18.8Z"/><path d="M4 17h16"/>',
    todo: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.2"/><path d="m8 12.2 2.6 2.6L16.5 9"/>',
    briefcase: '<rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3 12.5h18"/>',
    trophy: '<path d="M8 3.5h8v6a4 4 0 0 1-8 0Z"/><path d="M8 4.5H4V6a3.5 3.5 0 0 0 3.5 3.5"/><path d="M16 4.5h4V6a3.5 3.5 0 0 1-3.5 3.5"/><path d="M12 13.5V18"/><path d="M8.5 20.5h7"/><path d="M9.5 18h5l.6 2.5H8.9Z"/>',
    cap: '<path d="m2.5 9 9.5-5 9.5 5-9.5 5Z"/><path d="M7 11.3V16c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4.7"/><path d="M21.5 9v5"/>',
    medal: '<circle cx="12" cy="9" r="5"/><path d="m8.6 13.4-2.4 7 5.8-3.1 5.8 3.1-2.4-7"/>',
    game: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="16.3" cy="11.6" r=".95" fill="currentColor" stroke="none"/><circle cx="18.3" cy="14" r=".95" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="m6.5 7 .8 12.2A1.8 1.8 0 0 0 9.1 21h5.8a1.8 1.8 0 0 0 1.8-1.8L17.5 7"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 11 4.5 4.5L16.5 11"/><path d="M4.5 20h15"/>',
    upload: '<path d="M12 20V9"/><path d="m7.5 13 4.5-4.5L16.5 13"/><path d="M4.5 4h15"/>',
    link: '<path d="M10 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.6 1.6"/><path d="M14 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.6-1.6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    edit: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 7.5 3 3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/>',
    file: '<path d="M6 3.5h7l5 5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z"/><path d="M13 3.5V9h5"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9L3.5 9.7l5.9-.8Z"/>',
    pulse: '<path d="M3 12h3.5l2-5.5 3.5 11 2.5-5.5H21"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'
  };

  UI.icon = function (name, cls) {
    var path = ICONS[name] || ICONS.sun;
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  };

  UI.options = function (list, current) {
    return list.map(function (opt) {
      var value = typeof opt === 'string' ? opt : opt.value;
      var label = typeof opt === 'string' ? opt : opt.label;
      return '<option value="' + U.esc(value) + '"' + (String(value) === String(current) ? ' selected' : '') + '>' + U.esc(label) + '</option>';
    }).join('');
  };

  UI.check = function (on, action, dataset, extraClass) {
    var attrs = '';
    Object.keys(dataset || {}).forEach(function (k) {
      attrs += ' data-' + k + '="' + U.esc(dataset[k]) + '"';
    });
    return '<button type="button" class="check' + (on ? ' is-on' : '') + (extraClass ? ' ' + extraClass : '') + '" data-action="' + action + '"' + attrs + ' aria-pressed="' + (on ? 'true' : 'false') + '">' +
      (on ? UI.icon('check') : '') + '</button>';
  };

  UI.empty = function (icon, title, text, actionHtml) {
    return '<div class="empty"><div class="empty-ico">' + UI.icon(icon) + '</div>' +
      '<p class="empty-title">' + U.esc(title) + '</p>' +
      (text ? '<p class="empty-text">' + U.esc(text) + '</p>' : '') +
      (actionHtml || '') + '</div>';
  };

  /* ---------- modal ---------- */
  var escHandler = null;

  UI.closeModal = function () {
    var root = document.getElementById('modalRoot');
    if (!root) return;
    root.innerHTML = '';
    if (escHandler) { document.removeEventListener('keydown', escHandler); escHandler = null; }
    document.body.style.overflow = '';
  };

  function collect(form) {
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

  UI.modal = function (opts) {
    UI.closeModal();
    var root = document.getElementById('modalRoot');
    var backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML =
      '<div class="modal' + (opts.wide ? ' is-wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + U.esc(opts.title || '') + '">' +
        '<form class="modal-form" novalidate>' +
          '<div class="modal-head"><h3>' + U.esc(opts.title || '') + '</h3>' +
            '<button type="button" class="modal-close" data-close aria-label="关闭">×</button></div>' +
          '<div class="modal-body">' + (opts.body || '') + '</div>' +
          (opts.hideSubmit ? '' :
            '<div class="modal-foot">' + (opts.footerExtra || '') +
              '<button type="button" class="btn" data-close>取消</button>' +
              '<button type="submit" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '">' + U.esc(opts.submitText || '保存') + '</button>' +
            '</div>') +
        '</form>' +
      '</div>';
    root.appendChild(backdrop);
    document.body.style.overflow = 'hidden';

    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      UI.closeModal();
      if (typeof opts.onClose === 'function') opts.onClose();
    }

    var form = backdrop.querySelector('form');

    backdrop.addEventListener('click', function (ev) {
      if (ev.target === backdrop) { close(); return; }
      if (ev.target.closest('[data-close]')) { close(); return; }
    });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var values = collect(form);
      var result = typeof opts.onSubmit === 'function' ? opts.onSubmit(values, form) : undefined;
      if (result === false) return;
      close();
    });

    escHandler = function (ev) { if (ev.key === 'Escape') close(); };
    document.addEventListener('keydown', escHandler);

    setTimeout(function () {
      var focusable = backdrop.querySelector('input:not([type="hidden"]), textarea, select');
      if (focusable) focusable.focus();
    }, 30);

    return backdrop;
  };

  UI.confirm = function (opts) {
    return new Promise(function (resolve) {
      var settled = false;
      UI.modal({
        title: opts.title || '确认一下',
        body: '<p class="modal-note">' + U.esc(opts.text || '') + '</p>',
        submitText: opts.confirmText || '确定',
        danger: opts.danger !== false,
        onSubmit: function () { settled = true; resolve(true); },
        onClose: function () { if (!settled) resolve(false); }
      });
    });
  };

  /* Record deletion always asks first; cancel can reopen the caller's modal. */
  UI.askDelete = function (title, text, onConfirm, onCancel) {
    return UI.confirm({ title: title, text: text, confirmText: '删除', danger: true }).then(function (ok) {
      if (ok) { if (onConfirm) onConfirm(); }
      else if (onCancel) onCancel();
    });
  };

  /* ---------- toast ---------- */
  UI.toast = function (message, kind) {
    var root = document.getElementById('toastRoot');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast' + (kind === 'error' ? ' is-error' : '');
    el.textContent = message;
    root.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .25s, transform .25s';
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
    }, 2300);
    setTimeout(function () { el.remove(); }, 2700);
  };

  global.UI = UI;
})(window);
