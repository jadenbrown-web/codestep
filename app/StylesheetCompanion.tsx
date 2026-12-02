"use client";
import React, {useCallback,useEffect,useId,useRef,useState,type ReactNode,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import CopyCodeButton from './CopyCodeButton';

export const stylesheetLink='<link rel="stylesheet" href="styles.css">';
export function linkedStylesheetHtml(content=''){
 if(/<link\b[^>]*href=["']styles\.css["']/i.test(content))return content;
 if(/<head\b[^>]*>/i.test(content))return content.replace(/<head\b[^>]*>/i,head=>`${head}\n  ${stylesheetLink}`);
 return stylesheetLink+(content?'\n'+content:'');
}
export default function StylesheetCompanion({html='',selector,onOpenHtml,onOpenLesson,renderCode,open:controlledOpen,onOpenChange,launcherRef,hideLauncher=false,dialogId}:{html?:string;selector?:string;onOpenHtml?:()=>void;onOpenLesson?:()=>void;renderCode:(value:string,language:'html')=>ReactNode;open?:boolean;onOpenChange?:(open:boolean)=>void;launcherRef?:RefObject<HTMLButtonElement|null>;hideLauncher?:boolean;dialogId?:string}){
 const code=linkedStylesheetHtml(html),id=useId();
 const [mobile,setMobile]=useState(false),[localOpen,setLocalOpen]=useState(false);
 const open=controlledOpen??localOpen,popupId=dialogId??`${id}-file`;
 const changeRef=useRef(onOpenChange);changeRef.current=onOpenChange;
 const setOpen=useCallback((value:boolean)=>{setLocalOpen(value);changeRef.current?.(value);},[]);
 const dialog=useRef<HTMLDialogElement>(null),localLauncher=useRef<HTMLButtonElement>(null),backdropPress=useRef(false);
 const launcher=launcherRef??localLauncher;
 const isBackdrop=(event:React.MouseEvent<HTMLDialogElement>|React.PointerEvent<HTMLDialogElement>)=>{
  if(event.target!==event.currentTarget)return false;
  const bounds=event.currentTarget.getBoundingClientRect();
  return event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom;
 };
 useEffect(()=>{
  const media=window.matchMedia('(max-width: 850px)');
  const update=()=>setMobile(media.matches);update();media.addEventListener('change',update);
  return ()=>media.removeEventListener('change',update);
 },[]);
 useEffect(()=>{if(!mobile)setOpen(false);},[mobile]);
 useEffect(()=>{
  const sync=()=>setOpen(window.history.state?.codestepHtmlFile===id&&window.matchMedia('(max-width: 850px)').matches);
  window.addEventListener('popstate',sync);return ()=>window.removeEventListener('popstate',sync);
 },[id]);
 useEffect(()=>{
  if(!open||!mobile)return;
  const file=dialog.current,previousOverflow=document.body.style.overflow,trigger=launcher.current??document.activeElement;
  const state={...window.history.state,codestepHtmlFile:id};
  if(window.history.state?.codestepHtmlFile!==id)window.history.pushState(state,'');
  document.body.style.overflow='hidden';file?.showModal();if(file)file.scrollTop=0;
  return ()=>{
   file?.close();document.body.style.overflow=previousOverflow;
   if(window.history.state?.codestepHtmlFile===id)window.history.back();
   if(trigger instanceof HTMLElement&&trigger.isConnected)trigger.focus({preventScroll:true});
  };
 },[open,id,mobile]);
 const explanation=<p id={`${id}-help`}>The link loads <code>styles.css</code> from the same folder. Its <code>href</code> must match that filename.{selector&&<> The <code>{selector}</code> selector matches <code>{`<${selector}>`}</code> elements here.</>}</p>;
 const lesson=onOpenLesson??onOpenHtml;
 if(mobile)return <>
  {!hideLauncher&&<button ref={launcher} className="html-file-launcher" onClick={()=>setOpen(true)} aria-haspopup="dialog" aria-expanded={open} aria-controls={popupId}>See matching HTML →</button>}
  {open&&createPortal(<dialog ref={dialog} id={popupId} className="mobile-html-file-view" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-help`} onPointerDown={event=>{backdropPress.current=isBackdrop(event);}} onClick={event=>{if(backdropPress.current&&isBackdrop(event))setOpen(false);backdropPress.current=false;}} onKeyDown={event=>{if(event.key==="Escape")event.stopPropagation();}} onCancel={event=>{event.preventDefault();setOpen(false);}}>
   <header className="mobile-file-heading"><h1 id={`${id}-title`}>index.html</h1><CopyCodeButton iconOnly code={code} label="matching HTML file"/><button className="mobile-file-back" aria-label="Back to CSS" title="Close HTML file" onClick={()=>setOpen(false)} autoFocus><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
   <div className="mobile-file-content"><pre><code className="file-example-code companion-html-code" tabIndex={0}>{renderCode(code,'html')}</code></pre>{explanation}
    {lesson&&<button className="stylesheet-lesson-link" onClick={()=>{setOpen(false);lesson();}}>Open HTML lesson</button>}
   </div>
  </dialog>,document.body)}
 </>;
 return <article className="stylesheet-file stylesheet-companion" aria-label="Matching HTML file">
  <header><b>index.html</b><CopyCodeButton iconOnly code={code} label="matching HTML file"/></header>
  <pre><code className="file-example-code companion-html-code" tabIndex={0}>{renderCode(code,'html')}</code></pre>
  {explanation}
  {lesson&&<button className="stylesheet-lesson-link" onClick={lesson}>Open HTML lesson</button>}
 </article>;
}
