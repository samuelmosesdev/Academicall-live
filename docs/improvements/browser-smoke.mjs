/** Local browser checks of the real UI with intercepted API fixtures. No production calls. */
export default async function smoke(page, outputDir = 'docs/improvements/evidence') {
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const base = 'http://localhost:5173';
  let role = 'user', documentsFail = false;
  const writes = [], unknown = [], errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const inst = { id: 'fixture-university', name: 'Fixture University', displayName: 'Fixture University', state: 'Abuja', active: true };
  const profile = () => ({ id: 'fixture-user', name: 'Local smoke tester', email: 'fixture@example.invalid', role, status: 'active', emailVerified: true, profileComplete: true, institutionId: inst.id, faculty: 'Science', department: 'Computer Science', program: 'Computer Science', level: '100 Level', plan: 'free', capabilities: [], aspirations: [] });
  const doc = { id: 'fixture-pdf', title: 'CSC 101 • Local fixture notes', fileName: 'lecture.pdf', fileUrl: 'https://fixtures.academicall.invalid/lecture.pdf', status: 'pending', source: 'courseRep', department: 'Computer Science', level: '100 Level', createdAt: '2026-12-01T10:00:00Z', course: { code: 'CSC 101', title: 'Computer Science' }, uploadedBy: { name: 'Fixture course rep' } };
  const badDoc = { ...doc, id: 'unsupported', title: 'Unsupported fixture', fileName: 'archive.zip', fileUrl: 'https://fixtures.academicall.invalid/archive.zip' };
  const missingDoc = { ...doc, id: 'missing-file', title: 'Missing file fixture', fileUrl: null };
  let docs = [doc, badDoc, missingDoc];
  // A valid, one-page PDF. Its visible text makes actual reader rendering testable.
  const text = 'BT /F1 20 Tf 60 740 Td (Academicall local fixture - CSC 101) Tj 0 -35 Td (The in-app PDF reader is working.) Tj ET';
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${text.length} >>\nstream\n${text}\nendstream`];
  objects.forEach((o,i) => { offsets.push(pdf.length); pdf += `${i+1} 0 obj\n${o}\nendobj\n`; });
  const start = pdf.length; pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(n => String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  await page.context().addInitScript(() => {
    localStorage.setItem('academicall_token', 'LOCAL-FIXTURE-ONLY');
    localStorage.setItem('uofa-theme', 'dark'); localStorage.setItem('uofa-font-scale', 'md');
    document.addEventListener('DOMContentLoaded', () => {
      const tag = document.createElement('div'); tag.textContent = 'LOCAL FIXTURE SMOKE TEST • API responses intercepted • no production data';
      tag.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:99999;background:#f8f32b;color:#0f0326;text-align:center;font:12px system-ui;padding:5px;pointer-events:none'; document.body.appendChild(tag);
    });
  });
  await page.route('**/*', async route => {
    const u = new URL(route.request().url()), method = route.request().method();
    if (u.hostname === 'fixtures.academicall.invalid') return route.fulfill({ status: 200, contentType: 'application/pdf', headers: { 'Access-Control-Allow-Origin': '*' }, body: pdf });
    if (!u.pathname.startsWith('/api/v1/')) return u.hostname === 'localhost' || u.hostname === '127.0.0.1' ? route.continue() : route.abort();
    const path = u.pathname.replace('/api/v1','');
    const send = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
    if (method === 'OPTIONS') return send({});
    if (method !== 'GET') {
      const body = route.request().postDataJSON(); writes.push({ path, method, body });
      if (path.endsWith('/approve')) { const row = docs.find(d => path.includes(d.id)); row.status = body.status; return send({ document: row }); }
      return send({ ok: true, user: profile() });
    }
    if (path === '/auth/me' || path === '/users/me') return send({ user: profile() });
    if (path === '/features') return send({ off: [] });
    if (path === '/my-materials') return send({ folders: [{ id: 'notes', name: 'Lecture notes', color: 'violet', parentId: null }], uploads: [{ ...doc, fileSize: 2048 }], saves: [{ id: 'save1', title: 'Saved programme notes', url: doc.fileUrl, meta: { courseCode: 'CSC 101', fileName: 'lecture.pdf' } }], upload: { allowed: true, used: 1, usedBytes: 2048, maxFiles: 20, maxFileMb: 25 } });
    if (path === '/material-shares') return send({ incoming: [], outgoing: [] });
    if (path === '/documents') return documentsFail ? send({ error: 'Fixture API temporarily unavailable' }, 503) : send({ documents: docs });
    if (path.startsWith('/documents/')) { const d = docs.find(d => d.id === path.split('/')[2]); return d ? send({ document: d }) : send({ error: 'Not found' },404); }
    if (path === '/institutions') return send({ institutions: [inst] });
    if (path.endsWith('/tree')) return send({ institution: inst, faculties: [{ id: 'science', name: 'Science', departments: [{ id: 'cs', name: 'Computing', programs: [{ id: 'cs-program', name: 'Computer Science' }, { id: 'math-program', name: 'Mathematics' }] }] }] });
    if (path === '/department/me') return send({ membership: { status: 'approved' } });
    if (path === '/users/course-rep-status') return send({ hasCourseRep: true });
    if (path === '/class-events') return send({ events: [] });
    if (path.startsWith('/feed/')) return send({ posts: [] });
    if (path === '/material-saves') return send({ saves: [] });
    if (path === '/courses') return send({ courses: [] });
    if (path === '/notifications') return send({ notifications: [] });
    if (path.startsWith('/settings/')) return send({ value: null });
    if (path.startsWith('/realtime')) return send({});
    unknown.push(path); return send({});
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  const shot = async name => { await page.screenshot({ path: `${outputDir}/${name}.png`, fullPage: true }); };
  await page.goto(base+'/materials');
  await page.getByText('Lecture notes', { exact: true }).first().waitFor();
  await page.getByText('CSC 101 • Local fixture notes', { exact: true }).first().waitFor();
  const contrast = await page.locator('.mm-file__meta').first().evaluate(el => ({ foreground: getComputedStyle(el).color, background: getComputedStyle(el.closest('.mm-file')).backgroundColor }));
  check(contrast.foreground === 'rgb(188, 180, 210)', 'Dark library metadata must use readable secondary text');
  await shot('01-library-dark-grid');
  await page.getByRole('button', { name: 'List view', exact: true }).click();
  await shot('02-library-dark-list');
  await page.getByRole('button', { name: /New folder/i }).first().click();
  await page.getByPlaceholder('e.g. CSC 201 · Data Structures').waitFor();
  await shot('03-library-dark-dialog');
  await page.getByRole('button', { name: 'Close', exact: true }).last().click();

  role = 'aspirant'; await page.goto(base+'/choices');
  await page.getByRole('button', { name: /Search universities/ }).click();
  await page.getByPlaceholder('Type a name, abbreviation or state').fill('Fixture');
  await page.getByRole('option', { name: /Fixture University/ }).click();
  const course = page.getByRole('combobox', { name: 'First choice course' });
  await course.fill('Medicine that is not supplied');
  await page.getByText('No supplied courses match.', { exact: false }).waitFor();
  await page.getByRole('button', { name: 'Save my choices' }).click();
  await page.getByRole('alert').filter({hasText:'Select a course'}).waitFor();
  check(!writes.some(w => w.path === '/aspirant/me'), 'Free text must not submit');
  await shot('04-aspirant-invalid-course');
  await course.fill('Comp');
  await page.getByRole('option', { name: 'Computer Science', exact: true }).click();
  check(await course.inputValue() === 'Computer Science', 'Option must set canonical course');
  await shot('05-aspirant-selected-course');
  await page.getByRole('button', { name: 'Save my choices' }).click();
  await page.waitForURL('**/house');
  const saved = writes.find(w => w.path === '/aspirant/me');
  check(saved?.body.firstChoice.programId === 'cs-program', 'Selected programme ID must be submitted');

  role = 'user'; await page.goto(base+'/department');
  const open = page.getByRole('link', { name: 'Open document', exact: true }); await open.waitFor();
  check(await open.getAttribute('href') === '/reading-hub/doc/fixture-pdf', 'Programme must link to reader');
  check(await open.getAttribute('target') === null, 'Reader link must stay in same tab');
  await shot('06-programme-documents');
  const pages = page.context().pages().length; await open.click();
  await page.waitForURL('**/reading-hub/doc/fixture-pdf');
  await page.getByText('The in-app PDF reader is working.', { exact: false }).first().waitFor({ timeout: 30000 });
  check(page.context().pages().length === pages, 'Opening document must not create a tab');
  await shot('07-reader-pdf');
  await page.goto(base+'/reading-hub/doc/unsupported');
  await page.getByText('This file type cannot be read in the app.', { exact: false }).waitFor(); await shot('08-reader-unsupported');
  await page.goto(base+'/reading-hub/doc/missing-file');
  await page.getByText('This material has no document attached.').waitFor(); await shot('09-reader-missing');

  role = 'admin'; await page.goto(base+'/admin/documents');
  await page.getByRole('combobox', { name: 'Review status' }).waitFor();
  await page.getByRole('combobox', { name: 'Review status' }).selectOption('pending');
  await shot('10-admin-review-pending');
  const row = page.locator('div.flex.items-center.justify-between.gap-3.px-4.py-3').filter({hasText:doc.title});
  await row.getByRole('button', { name: 'Reject', exact: true }).click();
  await page.getByRole('combobox', { name: 'Review status' }).selectOption('rejected');
  await row.getByRole('button', { name: 'Approve', exact: true }).waitFor(); await shot('11-admin-review-rejected');
  await row.getByRole('button', { name: 'Approve', exact: true }).click();
  await page.getByRole('combobox', { name: 'Review status' }).selectOption('approved');
  await row.getByRole('button', { name: 'Reject', exact: true }).waitFor(); await shot('12-admin-review-approved');
  documentsFail = true; await page.reload();
  await page.getByRole('alert').filter({hasText:'Fixture API temporarily unavailable'}).waitFor(); await shot('13-admin-load-error');
  documentsFail = false; await page.getByRole('button', { name: 'Retry loading documents' }).click();
  await page.getByText(doc.title, {exact:true}).waitFor();
  check(errors.length === 0, `Unexpected UI exceptions: ${errors.join('; ')}`);
  return { result: 'PASS', mode: 'Local real UI / intercepted fixture API; not production integration', contrast, writes: writes.filter(w => w.path === '/aspirant/me' || w.path.endsWith('/approve')), unknownEndpoints: [...new Set(unknown)], pageErrors: errors };
}
