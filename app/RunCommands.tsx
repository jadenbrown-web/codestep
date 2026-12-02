import CommandStep from './CommandStep';
import {runCommands} from './input-runtimes';
export default function RunCommands({language,fileName,answer}:{language:string;fileName:string;answer:string}) {
  const commands=runCommands(language,fileName,answer);
  if(!commands.length)return null;
  return <div className="run-commands"><p>Copy each command into the terminal. Save changes first: the terminal runs the file on disk. Use the commands for your operating system.</p>{commands.map(command=><CommandStep key={command.label} title={command.label} command={command.code} explanation={command.note}/>)}</div>;
}
