import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canonicalStudentPath} from '../src/lib/programmeRoute.js';
test('legacy Department and dashboard deep links preserve suffix, search and hash',()=>{
 for(const p of ['/department','/dashboard/department']) assert.equal(canonicalStudentPath(p+'/thread?m=42#msg'),'/programme/thread?m=42#msg');
 assert.equal(canonicalStudentPath('/department?m=1#item'),'/programme?m=1#item');
 assert.equal(canonicalStudentPath('/programme'),'/programme');
 assert.equal(canonicalStudentPath('/departments'),'/departments');
});
test('Department renders only a replace redirect, Programme owns the page',()=>{
 const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');
 assert.match(app,/<Route path="\/department\/\*" element={<LegacyDepartmentRedirect \/>} \/>/);
 assert.match(app,/<Route path="\/programme\/\*" element={<StudentOnly><StudentDepartment/);
 assert.match(app,/to={canonicalStudentPath\(pathname \+ search \+ hash\)} replace/);
});
test('student navigation and notification defaults generate Programme destinations',()=>{
 for(const f of ['components/UserSidebar.jsx','components/DashboardHero.jsx','pages/UserDashboard.jsx','pages/StudentNotifications.jsx','pages/StudentMaterials.jsx']) {
  const s=readFileSync(new URL('../src/'+f,import.meta.url),'utf8');assert.ok(!s.includes('"/department"'),f);assert.ok(s.includes('"/programme"'),f);
 }
});
