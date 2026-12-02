"use client";
import React, {useId,useRef,useState,type ReactNode} from 'react';
import CopyCodeButton from './CopyCodeButton';
import StylesheetCompanion from './StylesheetCompanion';

export default function StylesheetExample({css,html,copyLabel,primaryClassName='',onOpenHtml,renderCode}:{css:string;html:string;copyLabel:string;primaryClassName?:string;onOpenHtml?:()=>void;renderCode?:(value:string,syntax:'html'|'css')=>ReactNode}){
 const highlight=renderCode??((value:string)=>value);
 const [open,setOpen]=useState(false),launcher=useRef<HTMLButtonElement>(null),dialogId=useId();
 return <>
 <button ref={launcher} className="colour-lesson-link matching-html-lesson-link html-file-launcher mobile-html-file-control" onClick={()=>setOpen(true)} aria-haspopup="dialog" aria-expanded={open} aria-controls={dialogId}>See matching HTML →</button>
 <div className="stylesheet-file-pair">
  <article className="stylesheet-file"><header><b>styles.css</b><CopyCodeButton iconOnly code={css} label={copyLabel}/></header><pre><code className={`example-syntax-code stylesheet-primary-code ${primaryClassName}`} tabIndex={0} aria-label="Lesson example code">{highlight(css,'css')}</code></pre></article>
  <StylesheetCompanion html={html} onOpenLesson={onOpenHtml} renderCode={highlight} open={open} onOpenChange={setOpen} launcherRef={launcher} hideLauncher dialogId={dialogId}/>
 </div>
 </>;
}
