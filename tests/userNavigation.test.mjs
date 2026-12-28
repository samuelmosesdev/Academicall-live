import {test} from 'node:test';
import assert from 'node:assert/strict';
import {userNavigation,bottomNavigation,activeBottomDestination,navigationActive,destinationDescriptions} from '../src/lib/userNavigation.js';
test('student and aspirant shortcuts are actual role-available destinations',()=>{
 for(const role of ['user','courseRep','aspirant']){
  const p={role};const allowed=new Set(userNavigation(p).filter(n=>n.to).map(n=>n.to));
  for(const shortcut of bottomNavigation(p)){assert.ok(allowed.has(shortcut.to));assert.equal(typeof shortcut.icon,'object');}
 }
 assert.deepEqual(bottomNavigation({role:'user'}).map(n=>n.label),['Home','Programme','Library','Groups']);
 assert.deepEqual(bottomNavigation({role:'aspirant'}).map(n=>n.label),['Home','House','Choices','UTME']);
});
test('More list retains role/duty filtering and has descriptions for every sidebar destination',()=>{
 const ordinary=userNavigation({role:'user'});assert.ok(!ordinary.some(n=>n.to==='/course-rep'||n.to==='/secretariat'||n.to==='/news/desk'));
 assert.ok(userNavigation({role:'courseRep'}).some(n=>n.to==='/course-rep'));
 assert.ok(userNavigation({role:'user',staffTags:['secretary','news','houseLeader']}).some(n=>n.to==='/secretariat'));
 for(const role of ['user','courseRep','aspirant'])for(const n of userNavigation({role}))if(n.to)assert.ok(destinationDescriptions[n.to],n.to);
 const aspirant=userNavigation({role:'aspirant'});assert.ok(!aspirant.some(n=>n.to==='/programme'||n.to==='/materials'));assert.ok(aspirant.some(n=>n.to==='/house'));
});
test('active destinations handle nested routes, reader aliases and route boundaries',()=>{
 assert.equal(activeBottomDestination({role:'user'},'/groups/a'),'/groups');
 assert.equal(activeBottomDestination({role:'user'},'/groups-other'),'/more');
 assert.equal(activeBottomDestination({role:'user'},'/reading-hub/doc/a'),'/materials');
 assert.equal(activeBottomDestination({role:'aspirant'},'/house/a/t/b'),'/house');
 assert.equal(activeBottomDestination({role:'aspirant'},'/utme/exam'),'/utme');
 assert.equal(activeBottomDestination({role:'user'},'/profile'),'/more');
 assert.ok(!navigationActive('/notifications','/notifications/archived'));
});

test('Home is first for students/reps; Vault remains accessible only through More on mobile',()=>{
 for(const role of ['user','courseRep']){
  assert.deepEqual(bottomNavigation({role}).map(n=>n.to),['/home','/programme','/materials','/groups']);
  assert.ok(!bottomNavigation({role}).some(n=>n.to==='/vault'));
  assert.ok(userNavigation({role}).some(n=>n.to==='/vault'));
  assert.equal(activeBottomDestination({role},'/home'),'/home');
  assert.equal(activeBottomDestination({role},'/vault'),'/more');
 }
 assert.ok(userNavigation({role:'aspirant'}).some(n=>n.to==='/vault'));
});
