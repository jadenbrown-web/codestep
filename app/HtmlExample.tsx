import React, {type ReactNode} from 'react';
import CopyCodeButton from './CopyCodeButton';

export default function HtmlExample({code,copyLabel,codeClassName='',visualClassName='',codeLabel,renderCode}:{code:string;copyLabel:string;codeClassName?:string;visualClassName?:string;codeLabel?:string;renderCode?:(value:string)=>ReactNode}){
 return <article className="stylesheet-file html-example-file">
  <header><b>index.html</b><CopyCodeButton iconOnly code={code} label={copyLabel}/></header>
  <pre className={`visual-example-code ${visualClassName}`}><code className={`example-syntax-code ${codeClassName}`} tabIndex={0} aria-label={codeLabel}>{renderCode?renderCode(code):code}</code></pre>
 </article>;
}
