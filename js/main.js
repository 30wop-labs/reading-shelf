'use strict';
document.documentElement.classList.add('js');

(function () {
  var STATUS_LABELS = { reading: 'Currently reading', read: 'Read', want: 'Want to read' };
  var STATUS_ORDER = { reading: 0, read: 1, want: 2 };

  function el(tag, text, className) {
    var node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function sortBooks(books) {
    return books.slice().sort(function (a, b) {
      var d = (STATUS_ORDER[a.status] === undefined ? 3 : STATUS_ORDER[a.status]) -
              (STATUS_ORDER[b.status] === undefined ? 3 : STATUS_ORDER[b.status]);
      return d !== 0 ? d : String(a.title).localeCompare(String(b.title), 'en', { sensitivity: 'base' });
    });
  }

  function detail(dl, label, value) {
    var wrap = el('div', undefined, 'detail');
    wrap.appendChild(el('dt', label));
    wrap.appendChild(el('dd', value));
    dl.appendChild(wrap);
  }

  function renderBook(book) {
    var li = el('li', undefined, 'book');
    li.appendChild(el('h3', String(book.title)));
    var dl = el('dl');
    detail(dl, 'Author', String(book.author));
    detail(dl, 'Year', String(book.year));
    detail(dl, 'Genres', (Array.isArray(book.genres) ? book.genres : []).join(', '));
    detail(dl, 'Status', STATUS_LABELS[book.status] || String(book.status));
    detail(dl, 'Note', String(book.note));
    li.appendChild(dl);
    return li;
  }

  function init() {
    var list = document.getElementById('shelf');
    var message = document.getElementById('shelf-message');
    if (!list || !message) return;
    fetch('data/books.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (books) {
        if (!Array.isArray(books)) throw new Error('Unexpected data');
        sortBooks(books).forEach(function (b) { list.appendChild(renderBook(b)); });
        message.textContent = '';
        message.hidden = true;
      })
      .catch(function () {
        message.textContent = 'Sorry, the books could not be loaded. Please try again later.';
      });
  }

  init();
})();
