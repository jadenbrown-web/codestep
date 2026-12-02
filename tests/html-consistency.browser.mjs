import assert from 'node:assert/strict';
import fs from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {inHtmlFile} from './web-file-helpers.mjs';
const source=fs.readFileSync('app/page.tsx','utf8');
const actionStart=source.indexOf('  const lessonActions =');
const actions=source.slice(actionStart,source.indexOf('\n  const ',actionStart+1));
const refStart=source.indexOf('{current!.referenceOnly ? <>');
const refEnd=source.indexOf('}</> : <>',refStart);assert.ok(refEnd>refStart,'Reference fixture finds the complete lesson branch');
const reference=source.slice(refStart+1,refEnd+4)+' : null';
const guideStart=source.indexOf('{(language === "html" || language === "css") && <section className="browser-run-guide"');
const highlighter=source.slice(source.indexOf('function HighlightedCode('),source.indexOf('\nfunction LearningCode('));
const guideEnd=source.indexOf('</section>}',guideStart);assert.ok(guideStart>=0&&guideEnd>guideStart,'Browser setup fixture finds its own complete section');
const guide=source.slice(guideStart,guideEnd+'</section>}'.length);
const entry=`import React from 'react';import {createRoot} from 'react-dom/client';import FontReference from './app/FontReference';import HtmlTextReference from './app/HtmlTextReference';import CopyCodeButton from './app/CopyCodeButton';import CssVisualReference from './app/CssVisualReference';import TextColourReference from './app/TextColourReference';import LinkedPagesPreview,{linkedPageCode} from './app/LinkedPagesPreview';
const language=window.fixtureLanguage||'html',blockMode=false,settingsOpen=false,showComments=false;
const current={referenceOnly:true,referenceKind:window.fixtureKind,answer:'<p>Full reference</p>'};
const lessonExample=(lesson)=>lesson.answer;const EditorModeSymbol=()=> <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18"/></svg>;
${highlighter}
const InlineCode=({code})=><code>{code}</code>;const nextLesson=()=>{};
${actions}
function Fixture(){const [textColour,setTextColour]=React.useState('Red');const [textColourTag,setTextColourTag]=React.useState('h1');const openReferenceLesson=()=>{};return <main className="lesson-shell reference-mode mobile-practice"><header className="app-header lesson-nav">{lessonActions}</header><div className={window.innerWidth>850?"lesson-layout drawer-open":"lesson-layout drawer-closed"}><aside className="lesson-drawer"/><aside className="lesson-copy">${guide}</aside><section aria-label="Lesson example and practice" className="workspace lesson-example-zone reference-workspace">{${reference}}</section></div></main>;}createRoot(document.getElementById('root')).render(<Fixture/>);`;
const bundle=await build({stdin:{contents:entry,loader:'tsx',resolveDir:process.cwd()},bundle:true,platform:'browser',format:'iife',write:false,define:{'process.env.NODE_ENV':'"production"'}});
const css=fs.readFileSync('app/globals.css','utf8');
const browser=await chromium.launch({headless:true,...(fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{})});
try{
 const page=await browser.newPage();
 const cases=process.env.CSS_REFERENCE_ONLY ? [['css','fonts'],['css','css'],['css','colours']] : [['html','text'],['html','named-colours'],['html','fonts'],['html','pages'],['css','fonts'],['css','css'],['css','colours']];
 for(const width of [1952,1400,390]) for(const theme of ['light','dark']) for(const [language,kind] of cases){
  await page.setViewportSize({width,height:900});
  await page.setContent(`<html data-theme="${theme}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><body><div id="root"></div></body></html>`);
  await page.evaluate(({language,kind})=>{window.fixtureLanguage=language;window.fixtureKind=kind;window.copied=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>window.copied.push(text)}});},{language,kind});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.waitForSelector('.reference-workspace');
  assert.equal(await page.locator('.reference-pane-toolbar').count(),0,'no detached reference heading');
  assert.equal(await page.locator('.browser-run-guide details,.browser-run-guide summary').count(),0,'browser instructions are direct text');
  if(width>850) assert.ok(await page.locator('.browser-run-guide').isVisible());
  if(language==='html'||language==='css') assert.equal(await page.getByRole('button',{name:'Compare with another language',includeHidden:true}).count(),0,'HTML and CSS never offer language comparison');
  {
   const selector=width>850?'.reference-workspace .desktop-pane-actions':'.app-header';
   const centers=await page.locator(selector+' button').evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().height).map(e=>{const r=e.getBoundingClientRect();return r.y+r.height/2;}));
   assert.ok(Math.max(...centers)-Math.min(...centers)<1,'toolbar controls share a center line');
  }
  const root=page.locator('.reference-workspace');
  if(width>850&&kind!=='pages'){
   const centres=await root.locator('.font-example-heading,.font-featured-example .desktop-pane-actions button').evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().height).map(e=>{const r=e.getBoundingClientRect();return r.top+r.height/2;}));
   assert.ok(Math.max(...centres)-Math.min(...centres)<1,'Reference titles and toolbar icons share the standard header centre');
  }
  const surfaces=await root.locator('.stylesheet-file,.file-pair article,.browser-page-preview,.html-tag-example,.html-reference-next,.reference-next').evaluateAll(es=>es.map(el=>({surface:el.className,radius:getComputedStyle(el).borderRadius})));
  assert.ok(surfaces.length>0);
  assert.deepEqual(await root.evaluate(el=>{const s=getComputedStyle(el);return [s.borderRadius,s.paddingLeft,s.paddingRight];}),['8px','8px','8px'],'One padded outer example zone surrounds every reference');
  for(const reference of await root.locator(':scope>.html-text-reference,:scope>.pages-reference-preview').all())assert.deepEqual(await reference.evaluate(el=>{const s=getComputedStyle(el);return [s.borderRadius,s.backgroundColor];}),['0px','rgba(0, 0, 0, 0)'],'Reference contents share the outer zone instead of adding another card');
  for(const surface of surfaces)assert.equal(surface.radius,'8px',`${language}/${kind}: ${surface.surface} shares the lesson corner size`);
  if(kind!=='pages')assert.deepEqual(await root.locator('.font-featured-example').evaluate(el=>{const s=getComputedStyle(el);return [s.paddingLeft,s.paddingRight];}),['0px','0px'],'The shared outer zone owns the horizontal inset');
  if(kind!=='pages'){const selected=root.locator('.html-tag-example[data-example="true"]');assert.equal(await selected.count(),1,'Each reference has one selected example');const colours=await selected.evaluate(e=>{const swatch=document.createElement('i');swatch.style.background='var(--app-selected)';e.appendChild(swatch);const result=[getComputedStyle(e).backgroundColor,getComputedStyle(swatch).backgroundColor];swatch.remove();return result;});assert.equal(colours[0],colours[1],'Font, text, colour and border choices share a visible flat highlight');}
  if(kind==='text'){
    const cards=await root.locator('.html-tag-code').evaluateAll(es=>es.map(el=>({base:getComputedStyle(el).color,colours:[...el.querySelectorAll('span')].map(span=>getComputedStyle(span).color)})));
    assert.equal(cards.length,18);
    assert.ok(cards.every(card=>card.colours.some(colour=>colour!==card.base)),'Every HTML card uses syntax colours');
    if(width===390) assert.ok((await root.locator('.font-featured-example').boundingBox()).height<300,'Phone featured code leaves room for the text examples');
  }
  if(kind==='fonts'){
    assert.ok(await root.locator('[data-font]').evaluateAll(es=>es.every(el=>el.getBoundingClientRect().height<=84)),'Font cards are compact');
  }
  if(kind!=='pages'){
   const syntax=await root.locator('.font-featured-example .example-syntax-code').first().evaluate(el=>({base:getComputedStyle(el).color,colours:[...el.querySelectorAll('span')].map(e=>getComputedStyle(e).color)}));
   assert.ok(syntax.colours.some(c=>c!==syntax.base),`${language}/${kind}: example has syntax colours`);
  }
  assert.equal(await root.locator('.lesson-actions .copy-code-button').count(),0,'no example copy control among navigation icons');
  if(language==='css'){
   const files=root.locator('.stylesheet-file-pair>.stylesheet-file');
   assert.equal(await files.count(),width<=850?1:2,'Desktop shows both files; phones reserve the pane for CSS');
   assert.equal(await files.first().locator('header>b').textContent(),'styles.css');
   if(width>850){const boxes=await files.evaluateAll(es=>es.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,right:r.right};}));assert.ok(boxes[0].right<=boxes[1].x,'CSS stays on the left and matching HTML on the right');}
   else{assert.equal(await root.locator('.companion-html-code').count(),0,'Phone HTML content is on its own screen');assert.equal(await root.getByRole('button',{name:'See matching HTML →',exact:true}).count(),1);}
   const checkCopy=async copy=>{
    await copy.hover();
    const state=await copy.evaluate(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect(),header=el.closest('header').getBoundingClientRect();return {background:s.backgroundColor,border:s.borderTopWidth,shadow:s.boxShadow,width:r.width,height:r.height,fits:r.x>=header.x&&r.right<=header.right+1};});
    assert.equal(state.background,'rgba(0, 0, 0, 0)','Copy hover stays visually unboxed');assert.equal(state.border,'0px');assert.equal(state.shadow,'none');assert.equal(state.width,44);assert.equal(state.height,44);assert.equal(state.fits,true,'Each copy target fits inside its file header');
   };
   await checkCopy(files.first().getByRole('button',{name:/^Copy /}));
   await inHtmlFile(page,width,async file=>{await checkCopy(file.getByRole('button',{name:'Copy matching HTML file code',exact:true}));assert.match(await file.locator('.companion-html-code').textContent(),/<link rel="stylesheet" href="styles.css">/);});
  }

  const misplaced=await root.locator('.copy-code-button').evaluateAll(es=>es.filter(e=>!e.closest('.visual-example-code,.tag-card-heading,.file-example-code,.file-pair article,.stylesheet-file')).map(e=>e.getAttribute('aria-label')));
  assert.deepEqual(misplaced,[],'each copy button is beside the code it copies');
  const offCentre=await root.locator('.copy-code-button').evaluateAll(buttons=>buttons.filter(button=>{
    const svg=button.querySelector('svg');if(!svg)return false;
    const b=button.getBoundingClientRect(),i=svg.getBoundingClientRect();
    return Math.abs(b.x+b.width/2-i.x-i.width/2)>1||Math.abs(b.y+b.height/2-i.y-i.height/2)>1;
  }).map(button=>button.getAttribute('aria-label')));
  assert.deepEqual(offCentre,[],'Every copy glyph is centred in its highlight');
  if(kind!=='pages'){
   assert.equal(await root.locator('.html-tag-grid .copy-code-button').count(),0,'individual cards only select the main example');
   assert.equal(await root.locator('.font-featured-example').evaluate(el=>getComputedStyle(el).borderBottomWidth),'0px');
   assert.equal(await root.locator('.html-reference-footer').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
   if(language==='html'){
    const file=root.locator('.html-example-file');
    assert.equal(await file.count(),1,'The HTML source has its own file card');
    assert.equal(await file.locator('header>b').textContent(),'index.html');
    const copy=file.locator('header .copy-code-button');
    const placement=await copy.evaluate(el=>{const box=el.getBoundingClientRect(),header=el.closest('header').getBoundingClientRect();return {width:box.width,height:box.height,inside:box.left>=header.left&&box.right<=header.right+1&&box.top>=header.top&&box.bottom<=header.bottom+1};});
    assert.deepEqual(placement,{width:44,height:44,inside:true},'The HTML file copy control stays in its own header');
    assert.equal(await root.locator('.font-example-heading .copy-code-button').count(),0,'Global lesson controls are separate from file copy controls');
    assert.equal(await file.locator('.settings-button,.editor-mode-toggle').count(),0,'HTML files contain no global toolbar icons');
   }
  }
  if(kind==='css'||kind==='colours'){
   const clipped=await root.locator('.html-tag-example').evaluateAll(es=>es.filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.outerHTML));
   assert.deepEqual(clipped,[],'visual cards do not clip their labels or previews');
   const heading=await root.locator('.font-example-heading').boundingBox();
   const pane=await root.locator('.css-visual-reference').boundingBox();
   assert.ok(heading.y>=pane.y&&heading.x>=pane.x,'featured heading stays inside the pane');
   if(width===1400&&theme==='light') await root.screenshot({path:`/tmp/codestep-${kind}-reference.png`});
  }
  if(kind==='fonts'){
   await root.getByRole('button',{name:'Show Lucida Console code',exact:true}).click();
   await root.getByRole('button',{name:'Copy font example code',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.copied.at(-1)),(language==='css'?"p { font-family: 'Lucida Console'; }":`<p style="font-family: 'Lucida Console';">Lucida Console</p>`));
   assert.equal(await root.locator('[data-font] button[aria-pressed="true"]').count(),1,'one font drives the displayed example');
   await root.getByRole('button',{name:'Show Courier New code',exact:true}).click();
   await root.getByRole('button',{name:'Copy font example code',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.copied.at(-1)),(language==='css'?"p { font-family: 'Courier New'; }":`<p style="font-family: 'Courier New';">Courier New</p>`));
  }else if(kind==='text'){
   const colours=await root.locator('.font-featured-example .visual-example-code>code').evaluate(el=>({
    normal:getComputedStyle(el).color,
    text:[...el.querySelectorAll('.syntax-plain')].map(e=>getComputedStyle(e).color),
    tags:[...el.querySelectorAll('.syntax-keyword')].map(e=>getComputedStyle(e).color)
   }));
   assert.ok(colours.text.length>0&&colours.text.every(c=>c===colours.normal),'text between the tags uses the normal text colour');
   assert.ok(colours.tags.length>0&&colours.tags.every(c=>c!==colours.normal),'actual tags retain their syntax colour');
   await root.getByRole('button',{name:'Copy text elements example code',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.copied.at(-1)),'<h1>Main heading</h1>');
   assert.equal(await root.locator('[data-html-tag] button[aria-pressed="true"]').count(),1);
   await root.getByRole('button',{name:'Show b code',exact:true}).click();
   assert.equal(await root.locator('.font-featured-example .visual-example-code>code').textContent(),'<b>Bold text</b>');
   assert.equal(await root.locator('[data-html-tag="b"]').getAttribute('data-example'),'true');
   assert.equal(await root.locator('[data-html-tag="h1"]').getAttribute('data-example'),null);
   await root.getByRole('button',{name:'Copy text elements example code',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.copied.at(-1)),'<b>Bold text</b>');
   await root.getByRole('button',{name:'Show p code',exact:true}).click();
   assert.equal(await root.locator('.font-featured-example .visual-example-code>code').textContent(),'<p>A paragraph.</p>');
   await root.getByRole('button',{name:'Show mark code',exact:true}).click();
   await root.getByRole('button',{name:'Copy text elements example code',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.copied.at(-1)),'<mark>Marked text</mark>');
  }else if(kind==='css'){
   const rounded=root.locator('[data-border="Rounded dotted border"] .border-example-sample');
   assert.deepEqual(await rounded.evaluate(e=>{const s=getComputedStyle(e);return [s.borderTopStyle,s.borderTopColor,s.borderRadius,s.backgroundColor];}),['dotted','rgb(0, 0, 255)','12px','rgb(255, 255, 255)']);
   assert.equal(await root.locator('.stylesheet-primary-code').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)','Code uses the flat reference surface');
   await page.screenshot({path:`/tmp/flat-border-${width}-${theme}.png`});
   if(width===390){
    for(const height of [700,568]){
     await page.setViewportSize({width,height});
     const flow=await root.locator('.border-reference').evaluate(el=>{el.scrollTop=0;const grid=el.querySelector('.border-example-grid');return {scroll:el.scrollHeight,height:el.clientHeight,gridScroll:grid.scrollHeight,gridHeight:grid.clientHeight,clipped:[...grid.children].filter(card=>card.scrollHeight>card.clientHeight+1||card.scrollWidth>card.clientWidth+1).length};});
     assert.ok(flow.gridScroll<=flow.gridHeight+1,'Border examples have no nested scrolling area');assert.equal(flow.clipped,0,'Compact border cards retain their labels and sample borders');
     if(height===700)assert.ok(flow.scroll<=flow.height+1,'All six border examples fit on a standard phone');
     else assert.ok(flow.scroll>flow.height,'A short phone scrolls the whole lesson instead of clipping examples');
     const next=root.locator('.html-reference-next');await next.scrollIntoViewIfNeeded();assert.equal(await next.isVisible(),true,'Continue remains available after the examples');
    }
    await page.setViewportSize({width,height:900});await root.locator('.border-reference').evaluate(el=>el.scrollTop=0);
   }
   await root.getByRole('button',{name:'Show Solid border code',exact:true}).click();
   await root.getByRole('button',{name:'Copy border example code',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.copied.at(-1)),'p.notice {\n  border: 5px solid red;\n}');
  }else if(kind==='colours'){
   assert.equal(await root.locator('.colour-example-grid .copy-code-button').count(),0);
   await root.getByRole('button',{name:'Copy hex colour example code',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.copied.at(-1)),'p {\n  color: #FF0000;\n}');
  }else if(kind==='pages'){
   assert.equal(await root.locator('.browser-page-preview .browser-preview-navigation').count(),1,'Linked pages use the shared browser frame');
   for(const file of ['index.html','page2.html']){
    const article=root.locator('.file-pair article').filter({has:page.locator('header>b',{hasText:file})});
    const code=await article.locator('pre').textContent();
    await article.getByRole('button',{name:`Copy ${file} code`,exact:true}).click();
    assert.equal(await page.evaluate(()=>window.copied.at(-1)),code,'copies the complete displayed file');
   }
  }
  if(language==='css'){
   await inHtmlFile(page,width,file=>file.getByRole('button',{name:'Copy matching HTML file code',exact:true}).click());
   const copied=await page.evaluate(()=>window.copied.at(-1));
   const paragraph=kind==='fonts'?'<p>Courier New</p>':kind==='css'?'<p class="notice">Border text</p>':'<p>Red text</p>';
   assert.equal(copied,'<link rel="stylesheet" href="styles.css">\n'+paragraph,'Matching HTML is linked and has no inline overrides');
  }
  console.log(`PASS ${theme} ${width} ${language}/${kind}: integrated heading, direct instructions, aligned actions and exact copied examples`);
 }
}finally{await browser.close();}
