/** Real local API/PostgreSQL. Only object-storage signing/transport is a local fixture. */
export default async function repSmoke(page, outputDir='docs/improvements/evidence') {
  const check=(ok,msg)=>{if(!ok)throw new Error(msg);};const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.context().addInitScript(()=>{localStorage.setItem('uofa-theme','dark');localStorage.setItem('uofa-font-scale','md');document.addEventListener('DOMContentLoaded',()=>{const tag=document.createElement('div');tag.textContent='LOCAL REP SMOKE • real API + PostgreSQL • object storage uses local fixture';tag.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:99999;background:#44ffd1;color:#0f0326;text-align:center;font:12px system-ui;padding:5px;pointer-events:none';document.body.appendChild(tag);});});
  await page.setViewportSize({width:1440,height:1000});
  // No R2 credentials or production uploads. Actual app create/edit/read endpoints stay unmocked.
  await page.route('http://localhost:4000/api/v1/storage/uploads/presign',route=>route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({uploadUrl:'http://localhost:4200/upload-fixture',publicUrl:'http://localhost:4200/lecture.pdf',key:'local-fixture',headers:{'Content-Type':'application/pdf','Content-Disposition':'inline'}})}));
  async function login(role,path){const r=await page.request.post('http://localhost:4000/api/v1/auth/login',{data:{identifier:role+'@improvements.invalid',password:'Local-UI-test-only-2026'}});const session=await r.json();check(r.ok()&&session.token,'Synthetic local login failed');await page.goto('http://localhost:5173/login');await page.evaluate(t=>localStorage.setItem('academicall_token',t),session.token);await page.goto('http://localhost:5173'+path);}
  await login('courseRep','/course-rep');
  await page.locator('[data-rep-ui="workspace-v1"]').waitFor();await page.getByRole('heading',{name:'Course Rep panel',exact:true}).waitFor();
  check((await page.title()).includes('Academicall'),'Expected Academicall title');
  const css=await page.locator('.rep-actions').evaluate(el=>({display:getComputedStyle(el).display,gap:getComputedStyle(el).gap}));check(css.display==='grid'&&css.gap==='12px','Latest panel CSS must be loaded');
  await page.screenshot({path:outputDir+'/23-rep-panel-desktop-dark.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Mobile page must not overflow horizontally');
  await page.screenshot({path:outputDir+'/24-rep-panel-mobile-dark.png',fullPage:true});
  await page.setViewportSize({width:1440,height:1000});await page.getByRole('button',{name:'Switch to light mode'}).click();
  await page.locator('html.light').waitFor();await page.screenshot({path:outputDir+'/25-rep-panel-desktop-light.png',fullPage:true});
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  for(const name of ['People','Courses','Schedule','Requests','Materials']){await page.getByRole('navigation',{name:'Course Rep sections'}).getByRole('button',{name,exact:true}).click();await page.getByRole('region',{name,exact:true}).waitFor();}
  await page.getByRole('button',{name:'Upload material',exact:true}).click();check(await page.getByRole('textbox',{name:'Material title',exact:true}).evaluate(el=>el===document.activeElement),'Upload action must focus title');
  await page.getByRole('button',{name:'Schedule class',exact:true}).first().click();let schedule=page.getByRole('dialog');await schedule.getByPlaceholder('Title * e.g. Week 5 — Tutorial').fill('UI smoke scheduled class');
  await schedule.locator('input[type=datetime-local]').first().fill('2027-01-15T10:00');const scheduleResponse=page.waitForResponse(r=>r.url().endsWith('/class-events')&&r.request().method()==='POST');
  await schedule.getByRole('button',{name:'Schedule class',exact:true}).click();check((await scheduleResponse).status()===201,'Schedule action must create assigned class');await schedule.waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Write update',exact:true}).click();
  const dialog=page.getByRole('dialog');await dialog.getByPlaceholder('Title * e.g. Test moved to Friday').fill('Rep publishes without admin approval');await dialog.getByPlaceholder('Message *').fill('This message is published directly to my assigned programme and level.');
  await page.screenshot({path:outputDir+'/19-rep-write-api-composer.png',fullPage:true});
  await dialog.getByRole('button',{name:'Post announcement'}).click();await dialog.waitFor({state:'hidden'});
  const form=page.locator('form').filter({has:page.getByPlaceholder('Material title')});
  await form.getByRole('button',{name:'Programme group',exact:true}).click();await form.getByPlaceholder('Material title').fill('Rep uploaded notes — immediately available');
  const pdf=await (await page.request.get('http://localhost:4200/lecture.pdf')).body();await form.locator('input[type=file]').setInputFiles({name:'rep-notes.pdf',mimeType:'application/pdf',buffer:pdf});
  const createdResponse=page.waitForResponse(r=>r.url()==='http://localhost:4000/api/v1/documents'&&r.request().method()==='POST');
  await form.getByRole('button',{name:'Publish to programme group'}).click();const response=await createdResponse;const created=await response.json();check(response.request().postDataJSON().programId==='ui-improvements-program','Rep request must carry the assigned programme ID');check(response.status()===201&&created.document.status==='approved','Rep upload must publish approved immediately');
  await page.getByText('Material published to the programme group.',{exact:true}).waitFor();await form.scrollIntoViewIfNeeded();await page.screenshot({path:outputDir+'/20-rep-upload-published.png',fullPage:true});
  const token=await page.evaluate(()=>localStorage.getItem('academicall_token'));
  const edit=await page.request.patch('http://localhost:4000/api/v1/documents/'+created.document.id,{headers:{Authorization:'Bearer '+token},data:{description:'Rep edited this material without an admin review step.'}});check(edit.ok()&&(await edit.json()).document.status==='approved','Rep edit must stay approved');
  await login('user','/programme');await page.getByText('Rep publishes without admin approval',{exact:true}).first().waitFor();await page.getByText('Rep uploaded notes — immediately available',{exact:true}).first().waitFor();await page.getByText('Rep edited this material without an admin review step.',{exact:true}).first().waitFor();await page.screenshot({path:outputDir+'/21-student-sees-rep-publications.png',fullPage:true});
  await page.goto('http://localhost:5173/department?from=legacy#message');await page.waitForURL('**/programme?from=legacy#message');
  await page.getByRole('button',{name:'Programme',exact:true}).and(page.locator('[aria-current=page]')).waitFor();
  await page.screenshot({path:outputDir+'/22-programme-legacy-redirect.png',fullPage:true});
  await page.goto('http://localhost:5173/dashboard/department?from=old-dashboard#message');await page.waitForURL('**/programme?from=old-dashboard#message');
  check(errors.length===0,'Uncaught page errors: '+errors.join('; '));
  return {result:'PASS',mode:'Real local API/PostgreSQL, synthetic accounts; presign and object upload use local fixture; production R2 unverified',checks:['Rep writing composer uses API and publishes to assigned institution','Rep upload returns approved immediately','Rep edit remains approved','Student sees both post and edited upload immediately','Rep upload carries validated programme ID','Legacy Department and dashboard URLs replace-redirect to Programme with query/hash intact','Current DOM/CSS confirmed; desktop dark/light and mobile without overflow captured','All grouped sections, upload focus and actual schedule creation verified'],pageErrors:errors};
}
