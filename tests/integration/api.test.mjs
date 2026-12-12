import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';
import { localDatabase, localSupabase, localUrl } from '../../scripts/local-guards.mjs';

const app = localUrl(process.env.LIBRARYHUB_TEST_APP_URL, { label: 'LIBRARYHUB_TEST_APP_URL', ports: [3000, 3100] }).origin;
const supabase = localSupabase();
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const connection = new pg.Pool({ connectionString: localDatabase() });

function submitSignIn(email, password) {
  return fetch(app + '/api/v1/auth/sign-in', {
    method: 'POST', redirect: 'manual', headers: { Origin: app }, body: new URLSearchParams({ email, password }),
  });
}

async function signIn(role) {
  const email = process.env['LIBRARYHUB_' + role + '_EMAIL'];
  const password = process.env['LIBRARYHUB_' + role + '_PASSWORD'];
  assert.ok(email && password && publicKey, 'Local staff and nonstaff environment is required.');
  const response = await submitSignIn(email, password);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), role === 'DEMO' ? '/dashboard' : '/login?notice=denied');
  const cookie = response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  assert.ok(cookie, 'Sign-in must return a session cookie.');
  return { cookie, email, password };
}

function expireSessionFixture(cookie) {
  const jar = new Map(cookie.split('; ').map(entry => entry.split('=')));
  const key = 'lh-staff-session';
  const count = Number(jar.get(key));
  assert.ok(count > 0);
  const encoded = Array.from({ length: count }, (_, index) => jar.get(key + '.' + index)).join('');
  const session = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  session.expires_at = 1;
  const updated = Buffer.from(JSON.stringify(session)).toString('base64url').match(/.{1,3000}/g);
  const entries = updated.map((part, index) => key + '.' + index + '=' + part);
  return [key + '=' + entries.length, ...entries].join('; ');
}

async function request(path, { cookie, method = 'GET', body, origin = app, content } = {}) {
  const response = await fetch(app + '/api/v1' + path, {
    method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(origin ? { Origin: origin } : {}),
      ...(body === undefined ? {} : { 'Content-Type': content ?? 'application/json' }) },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { response, payload: await response.json() };
}

async function expectStatus(status, promise, code) {
  const result = await promise;
  assert.equal(result.response.status, status, 'Unexpected HTTP response (' + result.payload.error?.code + ')');
  if (code) assert.equal(result.payload.error?.code, code);
  if (result.payload.error) assert.ok(result.payload.error.requestId);
  return result;
}

test('real Supabase session, access control, API, and circulation', async () => {
  const marker = 'IT-' + randomUUID().slice(0, 12).toUpperCase();
  try {
    const { payload } = await expectStatus(200, request('/health'));
    assert.deepEqual(payload, { status: 'ok' });
    await expectStatus(401, request('/books'), 'AUTH_REQUIRED');
    const invalid = await submitSignIn(process.env.LIBRARYHUB_DEMO_EMAIL, randomUUID());
    assert.equal(invalid.status, 303);
    assert.equal(invalid.headers.get('location'), '/login?notice=credentials');
    assert.equal(invalid.headers.getSetCookie().length, 0);
    const nonstaff = await signIn('NONSTAFF');
    await expectStatus(403, request('/loans', { cookie: nonstaff.cookie }), 'STAFF_REQUIRED');
    const { cookie } = await signIn('DEMO');
    const privateHeaders = { cookie };
    const list = await expectStatus(200, request('/dashboard', privateHeaders));
    assert.equal(list.response.headers.get('cache-control'), 'private, no-store');

    const book = { accessionCode: marker, title: 'Fictional ' + marker + ' %_', author: 'Fictional Writer', publicationYear: 2020, category: 'QA' };
    const create = { ...privateHeaders, method: 'POST', body: book };
    await expectStatus(403, request('/books', { ...create, origin: null }), 'ORIGIN_FORBIDDEN');
    await expectStatus(403, request('/books', { ...create, origin: 'https://invalid.example' }), 'ORIGIN_FORBIDDEN');
    await expectStatus(415, request('/books', { ...create, content: 'text/plain' }), 'JSON_REQUIRED');
    await expectStatus(400, request('/books', { ...create, body: '{' }), 'INVALID_JSON');
    await expectStatus(422, request('/books', { ...create, body: { ...book, availability: 'borrowed' } }), 'VALIDATION_ERROR');
    await expectStatus(400, request('/books/malformed', privateHeaders), 'INVALID_PARAMETERS');
    await expectStatus(400, request('/books?pageSize=101', privateHeaders), 'INVALID_PARAMETERS');
    await expectStatus(400, request('/books?page=1&page=2', privateHeaders), 'INVALID_PARAMETERS');

    const created = await expectStatus(201, request('/books', create));
    const id = created.payload.data.id;
    assert.equal(created.response.headers.get('location'), '/api/v1/books/' + id);
    await expectStatus(409, request('/books', create), 'ACCESSION_DUPLICATE');
    const temporary = await expectStatus(201, request('/books', { ...create, body: { ...book, accessionCode: marker + '-UNUSED' } }));
    const temporaryId = temporary.payload.data.id;
    const search = new URLSearchParams({ q: '%_', year: '2020', category: 'qa', availability: 'available', pageSize: '1' });
    const found = await expectStatus(200, request('/books?' + search, privateHeaders));
    assert.ok(found.payload.meta.total >= 2);
    assert.equal(found.payload.data.length, 1);
    assert.deepEqual(Object.keys(found.payload.meta).sort(), ['page', 'pageSize', 'total', 'totalPages'].sort());
    const second = await expectStatus(200, request('/books?' + search + '&page=2', privateHeaders));
    assert.notEqual(second.payload.data[0].id, found.payload.data[0].id);
    const deleted = await expectStatus(200, request('/books/' + temporaryId, { ...privateHeaders, method: 'DELETE' }));
    assert.equal(deleted.payload.data.mode, 'deleted');
    const changed = await expectStatus(200, request('/books/' + id, { ...privateHeaders, method: 'PATCH', body: { description: 'Edited' } }));
    assert.equal(changed.payload.data.category, 'QA');

    const member = await expectStatus(201, request('/borrowers', { ...create, body: { memberCode: marker, fullName: 'Fictional Member' } }));
    const borrowerId = member.payload.data.id;
    await expectStatus(200, request('/borrowers/' + borrowerId, { ...privateHeaders, method: 'PATCH', body: { phone: '+994 50 000 00 00' } }));
    await expectStatus(404, request('/loans', { ...create, body: { bookId: randomUUID(), borrowerId } }), 'BOOK_NOT_FOUND');
    await expectStatus(404, request('/loans', { ...create, body: { bookId: id, borrowerId: randomUUID() } }), 'BORROWER_NOT_FOUND');

    const loan = await expectStatus(201, request('/loans', { ...create, body: { bookId: id, borrowerId } }));
    const loanId = loan.payload.data.id;
    const conflict = await expectStatus(409, request('/loans', { ...create, body: { bookId: id, borrowerId } }), 'BOOK_ALREADY_BORROWED');
    assert.equal(conflict.payload.error.message, 'This copy already has an active loan.');
    await expectStatus(409, request('/books/' + id, { ...privateHeaders, method: 'DELETE' }), 'BOOK_HAS_ACTIVE_LOAN');
    const active = await expectStatus(200, request('/loans?status=active&q=' + marker, privateHeaders));
    assert.ok(active.payload.data.some(row => row.id === loanId && row.fullName === 'Fictional Member'));
    await expectStatus(200, request('/loans/' + loanId + '/return', { ...privateHeaders, method: 'POST' }));
    await expectStatus(409, request('/loans/' + loanId + '/return', { ...privateHeaders, method: 'POST' }), 'LOAN_ALREADY_RETURNED');
    const archived = await expectStatus(200, request('/books/' + id, { ...privateHeaders, method: 'DELETE' }));
    assert.equal(archived.payload.data.mode, 'archived');
    await expectStatus(404, request('/books/' + id, privateHeaders), 'BOOK_NOT_FOUND');
    const history = await expectStatus(200, request('/books/' + id + '/loans', privateHeaders));
    assert.equal(history.payload.data[0].status, 'returned');
    const borrowerHistory = await expectStatus(200, request('/borrowers/' + borrowerId + '/loans', privateHeaders));
    assert.equal(borrowerHistory.payload.data[0].id, loanId);
    const dashboard = (await expectStatus(200, request('/dashboard', privateHeaders))).payload.data;
    assert.equal(dashboard.totalCopies, dashboard.availableCopies + dashboard.activeLoans);
    assert.ok(dashboard.overdueLoans <= dashboard.activeLoans);

    const client = createClient(supabase, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const signup = await client.auth.signUp({ email: marker.toLowerCase() + '@libraryhub.example', password: randomUUID() });
    assert.equal(signup.error?.code, 'signup_disabled');
    assert.ok((await client.from('books').select('id')).error, 'Anonymous Data API must reject direct reads.');
    assert.ok((await client.rpc('dashboard_counts')).error, 'Anonymous Data API must reject direct RPC use.');
    const direct = await client.auth.signInWithPassword({ email: nonstaff.email, password: nonstaff.password });
    assert.ok(direct.data.user);
    assert.ok((await client.from('loan_details').select('id')).error, 'Authenticated Data API must reject direct reads.');
    assert.ok((await client.rpc('dashboard_counts')).error, 'Authenticated Data API must reject direct RPC use.');

    const refresh = await fetch(app + '/dashboard', { headers: { Cookie: expireSessionFixture(cookie) }, redirect: 'manual' });
    assert.equal(refresh.status, 200);
    const refreshedCookie = refresh.headers.getSetCookie().filter(value => !value.includes('Max-Age=0'))
      .map(value => value.split(';')[0]).join('; ');
    assert.ok(refreshedCookie && refreshedCookie !== cookie, 'Page proxy must persist refreshed session cookies.');
    await expectStatus(200, request('/dashboard', { cookie: refreshedCookie }));

    const signedOut = await fetch(app + '/api/v1/auth/sign-out', { method: 'POST', headers: { Cookie: refreshedCookie, Origin: app }, redirect: 'manual' });
    assert.equal(signedOut.status, 303);
    assert.equal(signedOut.headers.get('location'), '/login');
    assert.ok(signedOut.headers.getSetCookie().some(value => value.includes('Max-Age=0')));
  } finally {
    await connection.query('delete from public.loans where book_id in (select id from public.books where accession_code like $1)', [marker + '%']);
    await connection.query('delete from public.books where accession_code like $1', [marker + '%']);
    await connection.query('delete from public.borrowers where member_code = $1', [marker]);
    await connection.end();
  }
});
