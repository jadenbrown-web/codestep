import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const source=fs.readFileSync('app/page.tsx','utf8'),start=source.indexOf('{',source.indexOf('const lessons:'));
const lessons=JSON.parse(source.slice(start,source.indexOf('\n};',start)+2));
const bundle=await build({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import App from './app/page';createRoot(document.getElementById('root')).render(<App/>);`,loader:'tsx',resolveDir:process.cwd()},bundle:true,format:'iife',platform:'browser',write:false,define:{'process.env.NODE_ENV':'"production"'}});
const browser=await chromium.launch({headless:true,...(fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{})});
try{
 for(const width of [1400,390,320])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:900},isMobile:width<=850,hasTouch:width<=850});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://codestep.test/**',route=>{
   const path=new URL(route.request().url()).pathname;
   if(path==='/')return route.fulfill({contentType:'text/html',body:`<html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${fs.readFileSync('app/globals.css','utf8')}</style><body><div id="root"></div></body></html>`});
   return fs.existsSync('public'+path)?route.fulfill({body:fs.readFileSync('public'+path),contentType:path.endsWith('.wasm')?'application/wasm':path.endsWith('.js')?'text/javascript':'image/svg+xml'}):route.fulfill({status:404,body:''});
  });
  await page.goto('https://codestep.test/');await page.evaluate(theme=>{localStorage.setItem('codestep-theme',theme);localStorage.setItem('codestep-code-blocks','false');Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text;}}});},theme);
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const course=async card=>{if(await page.locator('.lesson-shell').count())await page.getByRole('button',{name:'Go home',exact:true}).click();await page.locator(`.course-card.${card}-card`).click();};
  const practice=async()=>{if(width<=850)await page.getByRole('button',{name:'Practice',exact:true}).click();};
  const lesson=async()=>{if(width<=850)await page.getByRole('button',{name:'Lesson',exact:true}).click();};
  let common;
  const checkZone=async()=>{
   await practice();const zone=page.getByRole('region',{name:'Lesson example and practice',exact:true});await zone.waitFor();
   const geometry=await zone.evaluate(el=>{const style=getComputedStyle(el),sample=document.createElement('span');sample.style.background='var(--app-surface)';el.appendChild(sample);const expected=getComputedStyle(sample).backgroundColor;sample.remove();const rect=el.getBoundingClientRect();return {background:style.backgroundColor,expected,radius:style.borderRadius,border:style.borderTopWidth,padding:style.padding,contentWidth:rect.width-12};});
   assert.equal(geometry.background,geometry.expected,'One continuous outer surface surrounds every lesson');
   const design={radius:geometry.radius,border:geometry.border,padding:geometry.padding};if(common)assert.deepEqual(design,common,'Reference and editable lessons share the same outer shell');else common=design;
   assert.equal(geometry.radius,'8px');assert.equal(geometry.border,'0px');assert.equal(geometry.padding,'8px');
   for(const root of await zone.locator(':scope>.web-practice-heading,:scope>.html-text-reference,:scope>.pages-reference-preview,:scope>.comparison-reference-preview').all())assert.equal(await root.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)','Lesson headings and reference roots do not form separate outer cards');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   return zone;
  };
  const copy=async(label,expected)=>{const guide=page.locator('.computer-run-guide');const button=guide.getByRole('button',{name:`Copy ${label} command code`,exact:true});await button.click();assert.equal(await page.evaluate(()=>window.copied),expected);const step=button.locator('xpath=ancestor::article[1]');assert.ok(await step.locator('p').count()>0);assert.ok(await step.locator('p').evaluate(p=>p.compareDocumentPosition(p.parentElement.querySelector('.runtime-command'))&Node.DOCUMENT_POSITION_FOLLOWING),'Explanation appears before the copyable command');const command=await step.locator('pre').evaluate(el=>({background:getComputedStyle(el).backgroundColor,size:getComputedStyle(el.querySelector('code')).fontSize}));assert.equal(command.background,'rgba(0, 0, 0, 0)','Commands do not inherit an extra green code box');assert.equal(command.size,'14px','Terminal commands retain readable text');};
  for(const [card,name,label,expected]of [['cs','csharp','Build and run the project','dotnet run'],['js','javascript','Node.js · terminal','node main.js'],['python','python','Python 3 · macOS / Linux','python3 main.py'],['cpp','cpp','macOS / Linux · compile with GCC','g++ -std=c++17 main.cpp -o main']]){
   await course(card);await checkZone();await page.screenshot({path:`/tmp/unified-zone-${width}-${theme}-${name}-practice.png`});await lesson();
   if(name==='javascript')await copy(label,`node ${await page.locator('.editor-file-name').textContent()}`);else await copy(label,expected);
   if(name==='cpp'){await copy('macOS / Linux · run','./main');await copy('Windows PowerShell · compile with GCC','g++ -std=c++17 main.cpp -o main.exe');await copy('Windows PowerShell · run','.\\main.exe');}
   if(name==='python')await copy('Python 3 · Windows','py main.py');
   if(name==='csharp')await copy('Alternative: run only this C# file','dotnet run --file Program.cs');
   await page.screenshot({path:`/tmp/unified-zone-${width}-${theme}-${name}-commands.png`});
  }
  for(const [card,name]of [['css','css'],['py','html']]){
   await course(card);await checkZone();await page.screenshot({path:`/tmp/unified-zone-${width}-${theme}-${name}-practice.png`});
   for(const selected of lessons[name].filter(item=>item.referenceOnly)){
    if(width<=850)await page.getByRole('button',{name:'Open lesson list',exact:true}).click();
    await page.locator('.drawer-lessons .topic-lesson-button').filter({hasText:selected.title}).click();await checkZone();if(selected.referenceKind==='text')await page.screenshot({path:`/tmp/unified-zone-${width}-${theme}-text-elements.png`});
   }
   await page.screenshot({path:`/tmp/unified-zone-${width}-${theme}-${name}.png`});
  }
  assert.deepEqual(errors,[]);await page.close();console.log(`PASS ${width} ${theme}: one outer example zone across courses and all references; terminal explanations precede independent, exact command copies`);
 }
}finally{await browser.close();}
