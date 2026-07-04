import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1100, deviceScaleFactor: 1 });
const errors = [];
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', err => errors.push(err.message));
const html = await fs.readFile('/mnt/data/decision-dashboard/index.html', 'utf8');
await page.setContent(html, { waitUntil: 'load' });
await page.waitForSelector('.request-card');

const text = async sel => page.$eval(sel, el => el.textContent.trim());
const cardText = async id => page.$eval(`[data-request-id="${id}"]`, el => el.textContent);
const summary = async label => page.$$eval('.summary-card', (cards, label) => {
  const card = cards.find(c => c.querySelector('span')?.textContent.trim() === label);
  return card ? Number(card.querySelector('strong').textContent.trim()) : null;
}, label);
const setInput = async (selector, value) => {
  await page.$eval(selector, (el, v) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
  await new Promise(r => setTimeout(r, 80));
};
const click = async selector => {
  await page.$eval(selector, el => el.click());
  await new Promise(r => setTimeout(r, 140));
};
const reset = async () => { await click('#reset-demo'); };

// Initial state
assert.equal(await summary('Pending requests'), 5, 'Initial pending should be 5');
assert.equal(await summary('Available staff'), 2, 'Initial available staff should be 2');
assert.equal(await summary('Appointment slots'), 3, 'Initial slots should be 3');
assert.equal(await summary('Completed'), 0, 'Initial completed should be 0');
assert.equal(await summary('Escalated'), 0, 'Initial escalated should be 0');
assert.equal(await page.$$eval('.request-card', els => els.length), 5, 'Should render all five requests');

// Earliest appointment workflow
await click('#run-earliest-slot');
assert.match(await cardText('earliest-slot'), /Completed/);
assert.match(await cardText('earliest-slot'), /10:30 AM/);
assert.equal(await summary('Appointment slots'), 2);
assert.equal(await summary('Completed'), 1);
assert.equal(await summary('Pending requests'), 4);
assert.equal(await page.$eval('#run-earliest-slot', el => el.disabled), true, 'Booking action must disable after execution');
assert.match(await text('#activity-log'), /reserved the earliest appointment/i);

// Prevent duplicate action via disabled button (state remains unchanged)
assert.equal(await summary('Appointment slots'), 2);

// Pricing KB workflow
await click('#run-pricing-question');
assert.match(await cardText('pricing-question'), /BHD 25/);
assert.match(await cardText('pricing-question'), /Knowledge-base response sent/);
assert.equal(await summary('Completed'), 2);

// VIP human assignment consumes staff
await click('#run-vip-cancelled');
assert.match(await cardText('vip-cancelled'), /Assigned/);
assert.match(await cardText('vip-cancelled'), /Amina Hassan/);
assert.equal(await summary('Available staff'), 1);

// Urgent bad-review assignment consumes final staff
await click('#run-bad-review');
assert.match(await cardText('bad-review'), /Assigned/);
assert.match(await cardText('bad-review'), /Omar Khalid/);
assert.equal(await summary('Available staff'), 0);

// Under-limit refund automates
await click('#run-duplicate-charge');
assert.match(await cardText('duplicate-charge'), /Completed/);
assert.match(await cardText('duplicate-charge'), /Refunded BHD 85/);
assert.equal(await summary('Completed'), 3);
assert.equal(await summary('Pending requests'), 0);

// Reset restores everything
await reset();
assert.equal(await summary('Pending requests'), 5);
assert.equal(await summary('Available staff'), 2);
assert.equal(await summary('Appointment slots'), 3);
assert.equal(await summary('Completed'), 0);
assert.equal(await summary('Escalated'), 0);
assert.equal(await page.$eval('#run-earliest-slot', el => el.disabled), false);

// Above-limit refund stops and escalates
await setInput('#test-refund-amount', 180);
await setInput('#test-refund-limit', 100);
assert.match(await cardText('duplicate-charge'), /exceeds the BHD 100 automated approval limit/);
assert.match(await cardText('duplicate-charge'), /Escalation/);
await click('#run-duplicate-charge');
assert.match(await cardText('duplicate-charge'), /Escalated/);
assert.match(await cardText('duplicate-charge'), /Refund not issued/);
assert.equal(await summary('Escalated'), 1);
assert.equal(await summary('Completed'), 0);
assert.match(await text('#activity-log'), /Refund automation stopped/);

// Missing-payment edge case
await reset();
await page.$eval('#payment-verified', el => el.click());
await new Promise(r => setTimeout(r, 100));
assert.match(await cardText('duplicate-charge'), /verified payment information is required/);
await click('#run-duplicate-charge');
assert.match(await cardText('duplicate-charge'), /Escalated/);
assert.match(await cardText('duplicate-charge'), /payment data missing|payment information/i);

// Zero slots safely escalates booking
await reset();
await setInput('#test-slot-count', 0);
assert.equal(await summary('Appointment slots'), 0);
await click('#run-earliest-slot');
assert.match(await cardText('earliest-slot'), /Escalated/);
assert.match(await cardText('earliest-slot'), /no slots available/i);

// Zero staff safely escalates VIP
await reset();
await setInput('#test-staff-count', 0);
assert.equal(await summary('Available staff'), 0);
await click('#run-vip-cancelled');
assert.match(await cardText('vip-cancelled'), /Escalated/);
assert.match(await cardText('vip-cancelled'), /no staff capacity/i);

// Filters work
await reset();
const filterButtons = await page.$$('.filter-tabs button');
assert.equal(filterButtons.length, 4);
await page.$$eval('.filter-tabs button', buttons => buttons.find(b => b.textContent.trim() === 'Automated').click());
await new Promise(r => setTimeout(r, 80));
assert.equal(await page.$$eval('.request-card', els => els.length), 3, 'Automated filter should include booking, refund-under-limit, pricing');
await page.$$eval('.filter-tabs button', buttons => buttons.find(b => b.textContent.trim() === 'Assigned').click());
await new Promise(r => setTimeout(r, 80));
assert.equal(await page.$$eval('.request-card', els => els.length), 2, 'Assigned filter should show human-required requests before execution');

await page.screenshot({ path: 'prototype-preview.png', fullPage: true });
assert.deepEqual(errors, [], `Browser errors: ${errors.join(' | ')}`);
console.log('PASS: all interaction tests completed successfully');
await browser.close();
