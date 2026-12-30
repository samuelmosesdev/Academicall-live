import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adminControlIsActive,featureForUserPath} from '../src/lib/featureAvailability.js';
import {featureRequestError} from '../src/lib/featureRequestError.js';
test('only a genuine premium response offers a payment action',()=>{
 for(const e of [{status:404,message:'Not found'},{status:403,data:{code:'feature_off'}},{status:500},{message:'Network error'}])assert.equal(featureRequestError(e).requiresPlan,false);
 assert.equal(featureRequestError({status:402}).requiresPlan,true);
 assert.equal(featureRequestError({status:403,data:{code:'premium_required'}}).requiresPlan,true);
 assert.match(featureRequestError({status:404}).message,/being updated/);
});
test('inactive user features hide related admin content tools without hiding staff operations',()=>{
 const enabled=key=>!['practice','readingHub','upgrade'].includes(key);
 assert.equal(adminControlIsActive('/admin/cbt-builder',enabled),false);
 assert.equal(adminControlIsActive('/admin/access-cards',enabled),false);
 assert.equal(adminControlIsActive('/admin/files',enabled),true);
 assert.equal(adminControlIsActive('/admin/staff',enabled),true);
 assert.equal(adminControlIsActive('/admin/feature-access',enabled),true);
 assert.equal(featureForUserPath('/reading-hub/doc/one'),'readingHub');
 assert.equal(featureForUserPath('/materials-other'),null);
});
test('student navigation omits disabled features in desktop and mobile destinations',async()=>{
 const {userNavigation,bottomNavigation}=await import('../src/lib/userNavigation.js');
 const enabled=key=>!['practice','groups','utme'].includes(key);
 assert.ok(!userNavigation({role:'courseRep'},enabled).some(i=>i.to==='/practice'));
 assert.ok(!bottomNavigation({role:'user'},enabled).some(i=>i.to==='/groups'));
 assert.ok(!bottomNavigation({role:'aspirant'},enabled).some(i=>i.to==='/utme'));
});
