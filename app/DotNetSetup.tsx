import CopyCodeButton from './CopyCodeButton';
import CommandStep from './CommandStep';

const sdkUrl='https://dotnet.microsoft.com/download/dotnet';
export default function DotNetSetup({fileName,fileBased=false}:{fileName:string;fileBased?:boolean}){
 const command=(title:string,code:string,note:string)=><CommandStep key={title} title={title} command={code} explanation={note}/>;
 return <div className="run-commands dotnet-setup">
  <article className="dotnet-setup-step"><h3>Install the .NET SDK</h3><p>The SDK includes the C# compiler, which builds your code, and the .NET runtime, which runs the program. Download the SDK for your operating system and follow its installer.{fileBased&&' Use .NET 10 or newer for this file-based example.'}</p><div className="dotnet-download"><a href={sdkUrl} target="_blank" rel="noreferrer">Download the .NET SDK</a><CopyCodeButton iconOnly code={sdkUrl} label=".NET SDK download link"/></div></article>
  {command('Check the installation','dotnet --version','Open a new terminal after installing. This displays the installed SDK version; it does not create or run a program.')}
  {!fileBased&&command('Create a console project','dotnet new console','Run this once in a new, empty project folder. It creates a project file and a starter Program.cs. It does not install the SDK.')}
  <article className="dotnet-setup-step"><h3>Save your C# code</h3><p>Save the lesson example as <code>{fileName}</code>{fileBased?' in your working folder.':' in the project folder, replacing the starter code.'} Save changes before running.</p></article>
  {command(fileBased?'Run the C# file':'Build and run the project',fileBased?`dotnet run --file ${fileName}`:'dotnet run',fileBased?'Requires .NET 10 or newer. Run this from the folder containing the saved file. .NET compiles and runs only that file without creating a console project.':'Run this from the project folder. It builds (compiles) the C# code in the project and starts the program. Run it again after saving changes.')}
  {!fileBased&&command('Alternative: run only this C# file',`dotnet run --file ${fileName}`,'With .NET SDK 10 or newer, use this instead of creating and running a project. It targets the named C# file, which is useful when your folder contains other examples. Save each language in its own file; different languages can share a folder.')}
 </div>;
}
