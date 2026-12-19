'use strict';
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const STATUSES = ['read', 'reading', 'want'];
const isText = (v) => typeof v === 'string' && v.trim().length > 0 && v === v.trim();

// Returns a list of problems, each prefixed with the book's id.
function validateBooks(books) {
  const problems = [];
  if (!Array.isArray(books)) return ['books.json must be an array'];
  if (books.length !== 12) problems.push(`expected exactly 12 books, found ${books.length}`);
  const seen = new Set();
  books.forEach((b, i) => {
    const id = b && isText(b.id) ? b.id : `(entry ${i} has no valid id)`;
    const bad = (msg) => problems.push(`${id}: ${msg}`);
    if (!b || typeof b !== 'object') return bad('not an object');
    if (isText(b.id)) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(b.id)) bad('id must be lowercase letters, digits and hyphens');
      if (seen.has(b.id)) bad('duplicate id');
      seen.add(b.id);
    } else bad('id must be non-empty text without surrounding spaces');
    if (!isText(b.title)) bad('title must be non-empty text without surrounding spaces');
    if (!isText(b.author)) bad('author must be non-empty text without surrounding spaces');
    if (!Number.isInteger(b.year) || b.year < 1 || b.year > new Date().getFullYear()) bad('year must be an integer, not in the future');
    if (!Array.isArray(b.genres) || b.genres.length < 1 || b.genres.length > 3) bad('genres must have 1 to 3 entries');
    else {
      if (!b.genres.every(isText)) bad('each genre must be non-empty text without surrounding spaces');
      if (new Set(b.genres).size !== b.genres.length) bad('genres must not repeat');
    }
    if (!STATUSES.includes(b.status)) bad('status must be read, reading or want');
    if (!isText(b.note)) bad('note must be non-empty text without surrounding spaces');
    else if (b.note.length > 200) bad(`note is ${b.note.length} characters; max 200`);
    const extra = Object.keys(b).filter((k) => !['id', 'title', 'author', 'year', 'genres', 'status', 'note'].includes(k));
    if (extra.length) bad(`unexpected fields: ${extra.join(', ')}`);
  });
  const count = (s) => books.filter((b) => b && b.status === s).length;
  if (count('reading') < 2) problems.push('need at least 2 books with status reading');
  if (count('want') < 3) problems.push('need at least 3 books with status want');
  const genres = new Set(books.flatMap((b) => (b && Array.isArray(b.genres) ? b.genres : [])));
  if (genres.size < 4) problems.push('need at least 4 different genres');
  return problems;
}

const file = path.join(__dirname, '..', 'data', 'books.json');

test('data/books.json follows the book rules', () => {
  const books = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(validateBooks(books), 'problems are prefixed with the book id').toEqual([]);
});

test('validator reports the failing book id', () => {
  const books = JSON.parse(fs.readFileSync(file, 'utf8'));
  const broken = books.map((b, i) => (i === 3 ? { ...b, note: 'x'.repeat(201), status: 'done' } : b));
  const problems = validateBooks(broken);
  expect(problems.some((p) => p.startsWith(`${books[3].id}: note`))).toBe(true);
  expect(problems.some((p) => p.startsWith(`${books[3].id}: status`))).toBe(true);
});

test('validator rejects blank or padded text', () => {
  const books = JSON.parse(fs.readFileSync(file, 'utf8'));
  const broken = books.map((b, i) => (i === 0 ? { ...b, title: '   ', author: ' A ' } : b));
  const problems = validateBooks(broken);
  expect(problems.filter((p) => p.startsWith(`${books[0].id}:`)).length).toBe(2);
});
