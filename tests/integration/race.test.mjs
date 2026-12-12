import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import pg from 'pg';
import { localDatabase } from '../../scripts/local-guards.mjs';

const connectionString = localDatabase();
const pool = new pg.Pool({ connectionString, max: 4 });

async function race(a, b) {
  const [first, second] = await Promise.all([pool.connect(), pool.connect()]);
  try {
    await Promise.all([first.query('set role service_role'), second.query('set role service_role')]);
    return await Promise.allSettled([first.query(...a), second.query(...b)]);
  } finally {
    for (const conn of [first, second]) {
      await conn.query('reset role');
      conn.release();
    }
  }
}

test('independent transactions maintain circulation invariants', async () => {
  const token = randomUUID().slice(0, 12);
  const bookIds = [];
  let borrower;
  try {
    const unique = await pool.query('insert into public.borrowers (member_code, full_name) values ($1, $2) returning id', [('RACE-' + token).toUpperCase(), 'Fictional Race Member']);
    borrower = unique.rows[0].id;
    for (const suffix of ['1', '2']) {
      const result = await pool.query('insert into public.books (accession_code, title, author, publication_year) values ($1, $2, $3, $4) returning id',
        ['RACE-' + token + '-' + suffix, 'Fictional Race Copy', 'Fictional Author', 2001].map((v, i) => i === 0 ? v.toUpperCase() : v));
      bookIds.push(result.rows[0].id);
    }
    const [copy, deletable] = bookIds;
    const borrow = id => ['select * from public.borrow_book($1,$2)', [id, borrower]];
    const active = async id => Number((await pool.query('select count(*) from public.loans where book_id=$1 and returned_at is null', [id])).rows[0].count);
    const results = await race(borrow(copy), borrow(copy));
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(results.find(result => result.status === 'rejected').reason.message, 'BOOK_ALREADY_BORROWED');
    assert.equal(await active(copy), 1);

    const issued = results.find(result => result.status === 'fulfilled').value.rows[0];
    const returnRace = await race(['select * from public.return_book($1)', [issued.id]], borrow(copy));
    assert.equal(returnRace[0].status, 'fulfilled');
    if (returnRace[1].status === 'rejected') assert.equal(returnRace[1].reason.message, 'BOOK_ALREADY_BORROWED');
    assert.equal(await active(copy), returnRace[1].status === 'fulfilled' ? 1 : 0);

    const deleteRace = await race(borrow(deletable), ['select * from public.delete_book($1)', [deletable]]);
    assert.equal(deleteRace.filter(result => result.status === 'fulfilled').length, 1);
    if (deleteRace[0].status === 'fulfilled') {
      assert.equal(deleteRace[1].reason.message, 'BOOK_HAS_ACTIVE_LOAN');
      assert.equal(await active(deletable), 1);
    } else {
      assert.equal(deleteRace[0].reason.message, 'BOOK_NOT_FOUND');
      assert.equal(deleteRace[1].value.rows[0].mode, 'deleted');
      assert.equal(await active(deletable), 0);
    }
  } finally {
    if (bookIds.length) {
      await pool.query('delete from public.loans where book_id = any($1::uuid[])', [bookIds]);
      await pool.query('delete from public.books where id = any($1::uuid[])', [bookIds]);
    }
    if (borrower) await pool.query('delete from public.borrowers where id=$1', [borrower]);
    await pool.end();
  }
});
