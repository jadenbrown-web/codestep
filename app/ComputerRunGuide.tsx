import CopyCodeButton from './CopyCodeButton';
import CommandStep from './CommandStep';
import DotNetSetup from './DotNetSetup';
import RunCommands from './RunCommands';

export function exampleRunNote(hint='') {
 const starts=['Enter a ','Enter whole ','Type your name','Run from the folder','Run it several times','Either message','Either line','The .mjs extension'];
 const positions=starts.map(start=>hint.indexOf(start)).filter(position=>position>=0);
 return positions.length?hint.slice(Math.min(...positions)):'';
}

export default function ComputerRunGuide({language,fileName,answer,hint='',fileBased=false}:{language:string;fileName:string;answer:string;hint?:string;fileBased?:boolean}) {
 const note=exampleRunNote(hint);
 if(language==='csharp')return <><DotNetSetup fileName={fileName} fileBased={fileBased}/>{note&&<p className="runtime-example-note">{note}</p>}</>;
 if(language==='javascript'&&/\b(?:prompt|document|window)\b/.test(answer))return <p>{hint||'Run this example in a browser developer console or an HTML script. The browser supplies the page and dialog tools used by this code.'}</p>;
 const setup=language==='python'?{name:'Python 3',url:'https://www.python.org/downloads/',check:'python3 --version',note:'Python is the interpreter that runs .py files. Install Python 3 for your operating system. On Windows, the installer also provides the py launcher; use py --version to check it.'}:language==='cpp'?{name:'a C++ compiler',url:'https://gcc.gnu.org/install/',check:'g++ --version',note:'Install a C++17 compiler such as GCC or Clang for your operating system. The compiler builds an executable; a separate command runs it. If you use Clang, check it with clang++ --version.'}:{name:'Node.js',url:'https://nodejs.org/en/download',check:'node --version',note:'Node.js is the runtime that runs JavaScript in a terminal. Install Node.js 18 or newer. VS Code is the editor; installing it alone does not install Node.js.'};
 return <div className="computer-run-steps">
  <article className="terminal-step"><h3>Install {setup.name}</h3><p>{setup.note}</p><div className="runtime-download"><a href={setup.url} target="_blank" rel="noreferrer">{language==='cpp'?'GCC installation instructions':`Download ${setup.name}`}</a><CopyCodeButton iconOnly code={setup.url} label={`${setup.name} download link`}/></div></article>
  <CommandStep title="Check the installation" command={setup.check} explanation="Open a new terminal after installing. This displays the installed version; it does not run your lesson example."/>
  <article className="terminal-step"><h3>Save the example</h3><p>Save the lesson code as <code>{fileName}</code>. Open a terminal in the folder containing that file. Keep each language in its own file; different languages can share a folder.</p></article>
  <RunCommands language={language} fileName={fileName} answer={answer}/>
  {note&&<p className="runtime-example-note">{note}</p>}
 </div>;
}
