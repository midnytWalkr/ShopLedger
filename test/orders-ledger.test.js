const test = require('node:test');
const assert = require('node:assert/strict');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');
const orders = require('../lib/orders');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function meeraDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    nextSettlementId: 501,
    settlements: []
  };
}

test('CURRENT BEHAVIOUR: order history returns IDs in chronological descending order', () => {
  assert.deepEqual(orders.list(orderDb()).map(order => order.id), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: an ISO from filter excludes earlier months and years', () => {
  const result = orders.list(orderDb(), { from: '2022-02-01' });
  assert.deepEqual(result.map(order => order.id), [1]);
});

test('CURRENT BEHAVIOUR: an ISO to filter excludes later months', () => {
  const result = orders.list(orderDb(), { to: '2022-01-30' });
  assert.deepEqual(result.map(order => order.id), [2, 3]);
});

test('CURRENT BEHAVIOUR: an inclusive ISO range includes both endpoints', () => {
  const result = orders.list(orderDb(), { from: '2022-01-30', to: '2022-03-15' });
  assert.deepEqual(result.map(order => order.id), [1, 2]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns day-first strings', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 30/01/2022 '), '30/01/2022');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces Meera’s balance to 732.01', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 1, 500, 'upi', 'Payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(db.settlements[0], result.settlement);
  assert.equal(db.nextSettlementId, 502);
});

test('CURRENT BEHAVIOUR: string settlement updates Meera’s balance with a numeric amount', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'Payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

for (const [label, amount] of [['zero', 0], ['negative amount', -500]]) {
  test('CURRENT BEHAVIOUR: ' + label + ' is rejected without changing the ledger', () => {
    const db = meeraDb();
    const result = ledger.recordSettlement(db, 1, amount);
    assert.deepEqual(result, {
      ok: false,
      error: 'Settlement amount must be greater than zero'
    });
    assert.deepEqual(db, meeraDb());
  });
}

test('CURRENT BEHAVIOUR: non-numeric text is rejected with an amount error', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 1, 'invalid');
  assert.deepEqual(result, {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.deepEqual(db, meeraDb());
});

test('order history sorts newest first across months and years', () => {
  assert.deepEqual(orders.list(orderDb()).map(order => order.date), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('an ISO from filter excludes dates before the lower bound', () => {
  const result = orders.list(orderDb(), { from: '2022-02-01' });
  assert.deepEqual(result.map(order => order.date), ['15/03/2022']);
});

test('an ISO to filter includes the upper bound and excludes later dates', () => {
  const result = orders.list(orderDb(), { to: '2022-01-30' });
  assert.deepEqual(result.map(order => order.date), ['30/01/2022', '28/12/2021']);
});

test('an inclusive range works with ISO and DD/MM/YYYY bounds', () => {
  const expected = ['15/03/2022', '30/01/2022'];
  for (const filters of [
    { from: '2022-01-30', to: '2022-03-15' },
    { from: '30/01/2022', to: '15/03/2022' }
  ]) {
    assert.deepEqual(orders.list(orderDb(), filters).map(order => order.date), expected);
  }
});

test('a string settlement of 500 reduces Meera’s balance to 732.01', () => {
  const db = meeraDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'Payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.settlement.amount, 500);
  assert.equal(db.settlements[0], result.settlement);
});

for (const [label, amount] of [
  ['non-numeric text', 'invalid'],
  ['an infinite amount', Infinity],
  ['a boolean amount', true]
]) {
  test('settlement rejects ' + label + ' without changing the ledger', () => {
    const db = meeraDb();
    const result = ledger.recordSettlement(db, 1, amount);
    assert.equal(result.ok, false);
    assert.deepEqual(db, meeraDb());
  });
}
