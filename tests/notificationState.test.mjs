import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notificationTime, notificationDestination } from '../src/lib/notificationState.js';
test('ISO and Firebase dates share newest-first ordering and invalid values are safe',()=>{
 assert.equal(notificationTime('2026-12-28T00:00:00Z'),Date.parse('2026-12-28T00:00:00Z'));
 assert.equal(notificationTime({seconds:123}),123000);
 assert.equal(notificationTime('invalid'),0);
 assert.ok(notificationTime('2026-12-28') > notificationTime('2026-01-01'));
});
test('notification destinations preserve existing local links and canonical Programme suffixes',()=>{
 for (const link of ['https://evil.invalid','//evil.invalid','/\\evil.invalid','/ bad','javascript:alert(1)',123]) assert.equal(notificationDestination({data:{link}},'aspirant'),'/house');
 assert.equal(notificationDestination({data:{link:'/department?message=12#post'}},'user'),'/programme?message=12#post');
 for(const link of ['/dashboard/groups/a','/study/ABC','/news/12']) assert.equal(notificationDestination({data:{link}},'user'),link);
});
