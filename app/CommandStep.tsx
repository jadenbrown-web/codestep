import CopyCodeButton from './CopyCodeButton';

export default function CommandStep({title,command,explanation}:{title:string;command:string;explanation:string}) {
 return <article className="terminal-step"><h3>{title}</h3><p>{explanation}</p><div className="runtime-command"><pre><code>{command}</code></pre><CopyCodeButton iconOnly code={command} label={title+' command'}/></div></article>;
}
