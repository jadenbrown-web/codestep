import assert from 'node:assert/strict';

export const phoneFileView=page=>page.locator('.mobile-html-file-view[open]');

export async function openHtmlFile(page,width){
 if(width<=850){
  await page.getByRole('button',{name:'View HTML file',exact:true}).click();
  await phoneFileView(page).waitFor();
  const geometry=await phoneFileView(page).evaluate(el=>{const box=el.getBoundingClientRect(),content=el.querySelector('.mobile-file-content');return {left:box.left,right:box.right,top:box.top,bottom:box.bottom,height:box.height,width:innerWidth,viewportHeight:innerHeight,headerHeight:el.querySelector('header').getBoundingClientRect().height,contentHeight:content.scrollHeight,contentBottom:content.getBoundingClientRect().bottom};});
  assert.ok(geometry.left>=10&&geometry.right<=geometry.width-10,'The HTML file opens in an inset popup with the CSS lesson visible behind it');
  assert.ok(geometry.top>=10&&geometry.height<=geometry.viewportHeight*.8+1,'The popup uses content height within the phone viewport');
  assert.ok(geometry.height<=geometry.headerHeight+geometry.contentHeight+1,'A short HTML file fits its content without a reserved blank panel');
  assert.ok(Math.abs(geometry.bottom-geometry.contentBottom)<=1,'The popup ends with its file content rather than an empty lower panel');
  return phoneFileView(page);
 }
 return page.locator('.stylesheet-companion');
}

export async function closeHtmlFile(page,width){
 if(width>850)return;
 await page.getByRole('button',{name:'Back to CSS',exact:true}).click();
 await phoneFileView(page).waitFor({state:'detached'});
 await page.waitForFunction(()=>!window.history.state?.codestepHtmlFile);
 await page.waitForFunction(()=>document.activeElement?.classList.contains('html-file-launcher'));
}

export async function inHtmlFile(page,width,action){
 const file=await openHtmlFile(page,width);
 try{return await action(file);}finally{await closeHtmlFile(page,width);}
}

export async function openHtmlLesson(page,width){
 const matching=page.getByRole('button',{name:'See matching HTML →',exact:true});
 if(await matching.isVisible())await matching.click();
 else if(width<=850){
  await openHtmlFile(page,width);
  await page.getByRole('button',{name:'Open HTML lesson',exact:true}).click();
  await phoneFileView(page).waitFor({state:'detached'});
  await page.waitForFunction(()=>!window.history.state?.codestepHtmlFile);
 }else await matching.click();
}
