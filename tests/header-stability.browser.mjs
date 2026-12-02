import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const source=fs.readFileSync('app/page.tsx','utf8'),start=source.indexOf('{',source.indexOf('const lessons:'));
const lessons=JSON.parse(source.slice(start,source.indexOf('\n};',start)+2));
const bundle=await build({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import App from './app/page';createRoot(document.getElementById('root')).render(<App/>);`,loader:'tsx',resolveDir:process.cwd()},bundle:true,format:'iife',platform:'browser',write:false,define:{'process.env.NODE_ENV':'"production"'}});
const browser=await chromium.launch({headless:true,...(fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{})});
try{
 for(const width of [1952,1024,390])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://codestep.test/**',route=>{
   const path=new URL(route.request().url()).pathname;
   if(path==='/')return route.fulfill({contentType:'text/html',body:`<html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${fs.readFileSync('app/globals.css','utf8')}</style><body><div id="root"></div></body></html>`});
   return fs.existsSync('public'+path)?route.fulfill({body:fs.readFileSync('public'+path),contentType:path.endsWith('.wasm')?'application/wasm':path.endsWith('.js')?'text/javascript':'image/svg+xml'}):route.fulfill({status:404,body:''});
  });
  const render=async()=>{await page.goto('https://codestep.test/');await page.evaluate(({theme,pins})=>{localStorage.setItem('codestep-theme',theme);localStorage.setItem('codestep-code-blocks','false');localStorage.setItem('codestep-pinned-lessons',JSON.stringify({csharp:pins}));}, {theme,pins:lessons.csharp.slice(0,2).map(l=>l.title)});await page.addScriptTag({content:bundle.outputFiles[0].text});await page.locator('.course-card').first().waitFor();};
  const settings=async()=>page.locator('button[aria-label="Settings"]:visible').boundingBox();
  const same=(actual,expected,label)=>{for(const key of ['x','y','width','height'])assert.ok(Math.abs(actual[key]-expected[key])<1,`${label}: ${key}: ${JSON.stringify({actual,expected})}`);};
  await render();const home=await settings();
  assert.equal(await page.locator('.terminal-card').evaluate(e=>getComputedStyle(e).boxShadow),'none');
  await page.locator('.course-card.cs-card').click();
  const name=page.locator('.editor-file-name');await name.waitFor();
  const filename=await name.evaluate(e=>({text:e.textContent,w:e.clientWidth,scroll:e.scrollWidth,overflow:getComputedStyle(e).textOverflow}));
  assert.equal(filename.text,'Program.cs');assert.ok(filename.scroll<=filename.w+1,'C# filename is never truncated');assert.notEqual(filename.overflow,'ellipsis');
  same(await settings(),home,'Home and C# Settings share a position');
  const filenameBox=await name.boundingBox(),tabBox=await page.locator('.file-tab').boundingBox();
  assert.ok(filenameBox.x+filenameBox.width<=tabBox.x+tabBox.width+1,'The full filename fits inside its tab');
  for(const property of ['comparisonExample','displayCurrentTime','loopExample']){
   const chosen=lessons.csharp.find(l=>l[property]);
   if(width===390)await page.getByRole('button',{name:'Open lesson list',exact:true}).click();
   await page.locator('.drawer-lessons .topic-lesson-button').filter({hasText:chosen.title}).click();
   if(width===390)await page.getByRole('button',{name:'Practice',exact:true}).click();
   same(await settings(),home,`${property} selector does not move Settings`);
   if(property==='loopExample')await page.getByRole('button',{name:'For · fixed count',exact:true}).click();
   if(property==='comparisonExample')await page.locator('.editor-panel').getByRole('button',{name:'Less than',exact:true}).click();
   if(property==='displayCurrentTime'){await page.locator('.time-zone-trigger').click();await page.getByRole('button',{name:'Paris, France',exact:true}).click();}
   same(await settings(),home,`${property} changes keep Settings fixed`);
  }

  const programmingMode=width>850?await page.locator('.editor-panel .editor-mode-toggle').boundingBox():null;
  let referenceMode=null;
  for(const kind of ['text','fonts','pages','combined-styles']){
   await render();await page.locator('.course-card.py-card').click();
   const lesson=lessons.html.find(l=>l.referenceKind===kind);
   if(width===390)await page.getByRole('button',{name:'Open lesson list',exact:true}).click();
   await page.locator('.drawer-lessons .topic-lesson-button').filter({hasText:lesson.title}).click();
   if(width===390)await page.getByRole('button',{name:'Practice',exact:true}).click();
   await page.locator('.reference-workspace').waitFor();same(await settings(),home,`${kind} Settings stays fixed`);
   if(width>850){
    const controls=await page.locator('.reference-workspace .desktop-pane-actions button').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().x));
    assert.ok(Math.abs(controls[1]-controls[0]-44)<1,'Available actions are packed into adjacent slots');
    const mode=await page.locator('.reference-workspace .editor-mode-toggle').boundingBox();
    same(mode,programmingMode,'The global mode slot is shared by programming and web lessons');
    if(referenceMode)same(mode,referenceMode,'The global mode control stays in the same slot across references');else referenceMode=mode;
    assert.equal(await page.locator('.reference-workspace .stylesheet-file .settings-button,.reference-workspace .stylesheet-file .editor-mode-toggle').count(),0,'Global controls stay outside source file cards');
   }

   if(kind==='pages'){
    for(const selector of ['.pages-reference-preview','.pages-reference-preview .reference-pane-heading','.file-pair article'])assert.equal(await page.locator(selector).first().evaluate(e=>getComputedStyle(e).borderTopWidth),'0px',selector);
    assert.equal(await page.locator('.file-pair article>header .copy-code-button').count(),2);
    const headers=page.locator('.file-pair article>header');
    const initialColours=await headers.evaluateAll(es=>es.map(e=>getComputedStyle(e).backgroundColor));
    assert.notEqual(initialColours[0],initialColours[1],'Current source file has its own filled header');
    for(const header of await headers.all())assert.equal(await header.locator('.copy-code-button').evaluate(e=>getComputedStyle(e).color),await header.evaluate(e=>getComputedStyle(e).color),'Copy stays readable in the file header');
    const preview=page.getByRole('document',{name:'Linked HTML page'});
    await preview.getByRole('heading',{name:'First Page',exact:true}).waitFor();
    await preview.getByRole('link',{name:'Go to Page 2',exact:true}).click();
    await preview.getByRole('heading',{name:'Page 2',exact:true}).waitFor();
    assert.equal(await page.locator('.linked-pages-browser .browser-preview-navigation>span').textContent(),'page2.html');
    assert.deepEqual(await headers.evaluateAll(es=>es.map(e=>getComputedStyle(e).backgroundColor)),[initialColours[1],initialColours[0]],'Source highlight follows the displayed page');
    await preview.getByRole('link',{name:'Go back',exact:true}).click();
    await preview.getByRole('heading',{name:'First Page',exact:true}).waitFor();
    assert.equal(await page.locator('.linked-pages-browser .browser-preview-navigation>span').textContent(),'index.html');

   }
   if(width===1952&&theme==='dark'&&kind==='pages')await page.screenshot({path:'/tmp/codestep-pages-clean.png'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  }
  if(width>850){
   let quizControls=null;
   for(const language of ['html','css']){
    await render();await page.locator(language==='html'?'.course-card.py-card':'.course-card.css-card').click();
    const toolbar=page.locator('.web-practice-heading');await toolbar.waitFor();
    same(await settings(),home,`${language}: shared Settings stays at the workspace edge`);
    same(await toolbar.locator('.editor-mode-toggle').boundingBox(),referenceMode,`${language}: mode uses the same slot as reference lessons`);
    assert.equal(await page.locator('.editor-panel .settings-button,.editor-panel .editor-mode-toggle,.editor-panel .editor-expand-button:visible,.editor-panel .editor-reset-button:visible').count(),0,'Global lesson controls are above the files rather than inside the code editor');
    const controls={};
    for(const label of ['Expand editor','Reset code','Use blocks','Settings']){
     const button=toolbar.getByRole('button',{name:label,exact:true});const box=await button.boundingBox();assert.equal(box.width,44);assert.equal(box.height,44);controls[label]=box;
    }
    if(quizControls)for(const label of Object.keys(controls))same(controls[label],quizControls[label],`${language}: ${label} stays fixed when changing language`);else quizControls=controls;
    const fileCopy=page.locator('.editor-panel .panel-bar .copy-code-button');assert.equal(await fileCopy.count(),1,'The primary file keeps its own copy control');
    if(language==='css'){assert.equal(await toolbar.locator('.mobile-html-file-control').isVisible(),false,'Desktop does not repeat a primary reveal button for an already visible HTML file');assert.ok(await page.locator('.css-editor-companion .companion-html-code').isVisible());}
   }
  }
  assert.deepEqual(errors,[]);console.log(`PASS ${width} ${theme}: full C# filename, single demo frame, clean HTML files and stable shared toolbar slots`);await page.close();
 }
}finally{await browser.close();}
