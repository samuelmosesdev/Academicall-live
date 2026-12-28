/** Uses the real local API and disposable PostgreSQL seeded by improvements-ui-server.mjs. */
export default async function integration(page, outputDir='docs/improvements/evidence') {
  const check=(ok,msg)=>{if(!ok) throw new Error(msg);};
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.context().addInitScript(()=>{
    localStorage.setItem('uofa-theme','dark');localStorage.setItem('uofa-font-scale','md');
    document.addEventListener('DOMContentLoaded',()=>{
      const tag=document.createElement('div');tag.textContent='LOCAL INTEGRATION • real API + PostgreSQL • synthetic test accounts and PDF';
      tag.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:99999;background:#44ffd1;color:#0f0326;text-align:center;font:12px system-ui;padding:5px;pointer-events:none';document.body.appendChild(tag);
    });
  });
  await page.setViewportSize({width:1440,height:1000});
  const shot=async name=>page.screenshot({path:`${outputDir}/${name}.png`,fullPage:true});
  async function login(role,path){
    // Fresh session with the real password-login endpoint; only synthetic local accounts.
    const r=await page.request.post('http://localhost:4000/api/v1/auth/login',{data:{identifier:role+'@improvements.invalid',password:'Local-UI-test-only-2026'}});
    const session=await r.json();check(r.ok()&&session.token,'Local fixture sign-in failed: '+JSON.stringify(session));
    await page.goto('http://localhost:5173/login');await page.evaluate(token=>localStorage.setItem('academicall_token',token),session.token);
    await page.goto('http://localhost:5173'+path);
  }
  await login('user','/materials');
  await page.getByText('My local integration notes',{exact:true}).first().waitFor();
  await shot('14-real-api-library');
  await page.goto('http://localhost:5173/department');
  const open=page.getByRole('link',{name:'Open document',exact:true});await open.waitFor();
  const count=page.context().pages().length;await open.click();await page.waitForURL('**/reading-hub/doc/ui-improvements-pdf');
  await page.getByText('Real local API and PostgreSQL.',{exact:false}).first().waitFor({timeout:30000});
  check(count===page.context().pages().length,'Document opened a new tab');await shot('15-real-api-reader');
  await login('aspirant','/choices');
  await page.getByRole('button',{name:/Search universities/}).click();await page.getByPlaceholder('Type a name, abbreviation or state').fill('Fixture');
  await page.getByRole('option',{name:/Fixture University/}).click();
  const course=page.getByRole('combobox',{name:'First choice course'});await course.fill('Computer');
  await page.getByRole('option',{name:'Computer Science',exact:true}).click();await shot('16-real-api-aspirant');
  await page.getByRole('button',{name:'Save my choices'}).click();await page.waitForURL('**/house');
  const profile=await (await page.request.get('http://localhost:4000/api/v1/auth/me',{headers:{Authorization:'Bearer '+await page.evaluate(()=>localStorage.getItem('academicall_token'))}})).json();
  check(profile.user.aspirations[0].programId==='ui-improvements-program','Selected programme was not persisted');
  await login('admin','/admin/documents');
  const row=page.locator('div.flex.items-center.justify-between.gap-3.px-4.py-3').filter({hasText:'CSC 101 • Local integration notes'});
  await row.getByRole('button',{name:'Reject',exact:true}).click();
  await page.getByRole('combobox',{name:'Review status'}).selectOption('rejected');await row.getByRole('button',{name:'Approve',exact:true}).waitFor();await shot('17-real-api-admin-rejected');
  await row.getByRole('button',{name:'Approve',exact:true}).click();await page.getByRole('combobox',{name:'Review status'}).selectOption('approved');await row.getByRole('button',{name:'Reject',exact:true}).waitFor();await shot('18-real-api-admin-approved');
  check(errors.length===0,'UI exceptions: '+errors.join('; '));
  return {result:'PASS',mode:'Real local UI + API + disposable PostgreSQL; synthetic data, no production integration',checks:['Library loaded actual saved fixture records','Programme opened rendered PDF in same tab','Aspirant selection persisted to PostgreSQL','Admin rejected and reapproved document through real authorized endpoints'],pageErrors:errors};
}
