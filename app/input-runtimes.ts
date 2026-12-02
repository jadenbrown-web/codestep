export type InputRuntime = 'node' | 'browser';
export const BROWSER_INPUT_CODE = 'let name = prompt("What is your name?");\nconsole.log(`Hello ${name}`);';
export const BROWSER_INPUT_HTML = '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Name input</title></head>\n<body>\n<script src="name.js"></script>\n</body>\n</html>';

export function browserInputPatch() {
  return {
    answer: BROWSER_INPUT_CODE,
    fileName: 'name.js',
    explanation: 'prompt() opens a browser dialog and returns the text you enter. name stores that reply. console.log prints the greeting in the browser developer console. The browser provides prompt(); Node.js does not provide it by default.',
    prompt: 'Ask for a name with browser prompt(), then print Hello and the name.',
    note: '// Run in a browser, not with node',
    runHint: 'Save the browser example as name.js and the HTML launcher as index.html in the same folder. Open index.html in a browser, enter your name, then open the browser developer console to see the greeting. Do not run this example with node name.js.',
    parts: [
      {code: 'prompt(...)', name: 'Ask in a browser dialog', meaning: 'Displays a question and returns the entered text. The browser provides this function; Node.js does not provide it by default.'},
      {code: 'let name', name: 'Store the reply', meaning: 'Creates a variable called name and saves the reply in it.'},
      {code: 'console.log(`Hello ${name}`)', name: 'Print the greeting', meaning: 'Writes Hello and the saved name in the browser developer console.'},
    ],
    output: ['Hello Alex'],
    outputAnnotations: ['shown in the browser developer console'],
    outputNote: 'Example output when you enter Alex in the browser dialog. The question is shown in the dialog, not printed in the console.',
  };
}

export type RunCommand = {label: string; code: string; note: string};
export function runCommands(language: string, fileName: string, answer: string): RunCommand[] {
  if (language === 'javascript') {
    if (/\b(?:prompt|document|window)\b/.test(answer)) return [];
    return [{label:'Node.js · terminal',code:`node ${fileName}`,note:'Install Node.js, then run this in the folder containing the file. The node command starts the JavaScript runtime; it is not JavaScript code. VS Code is the editor, not the runtime.'}];
  }
  if (language === 'cpp') {
    const executable=fileName.replace(/\.cpp$/i,''),flags=`-std=c++17${/#include\s*<thread>/.test(answer)?' -pthread':''}`;
    return [
      {label:'macOS / Linux · compile with GCC',code:`g++ ${flags} ${fileName} -o ${executable}`,note:`Builds only ${fileName} into an executable named ${executable}. Requires GCC. Compile again after saving changes.`},
      {label:'macOS / Linux · run',code:`./${executable}`,note:'Runs the compiled program. Run this only after compilation succeeds.'},
      {label:'macOS / Linux · compile with Clang instead',code:`clang++ ${flags} ${fileName} -o ${executable}`,note:'Use this compiler command instead of the GCC command if Clang is installed. Then use the same run command above.'},
      {label:'Windows PowerShell · compile with GCC',code:`g++ ${flags} ${fileName} -o ${executable}.exe`,note:'Requires MinGW-w64 GCC on PATH. Builds this source file into a Windows executable. MSVC uses different compiler commands.'},
      {label:'Windows PowerShell · run',code:`.\\${executable}.exe`,note:'Runs the Windows executable. Run this only after compilation succeeds.'},
    ];
  }
  if (language === 'python') return [
    {label:'Python 3 · macOS / Linux',code:`python3 ${fileName}`,note:'Runs only the named Python file. Save it before running this command.'},
    {label:'Python 3 · Windows',code:`py ${fileName}`,note:'Uses the Windows Python launcher. Use this alternative if Python 3 is installed through the Windows installer.'},
  ];
  if (language === 'csharp') return [
    {label:'C# · existing project',code:'dotnet run',note:'Run inside the folder containing your .csproj project. Requires the .NET SDK; dotnet run does not automatically create a project.'},
    {label:'C# · single file, .NET 10+',code:`dotnet run --file ${fileName}`,note:'Requires .NET SDK 10 or newer and a supported file-based app. Older SDKs require a project.'},
  ];
  return [];
}
