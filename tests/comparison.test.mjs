import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const source = fs.readFileSync('app/page.tsx', 'utf8');
const ast = ts.createSourceFile('page.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const start = source.indexOf('{', source.indexOf('const lessons:'));
const lessons = JSON.parse(source.slice(start, source.indexOf('\n};', start) + 2));
const functions = ast.statements.filter(node => ts.isFunctionDeclaration(node) && ['matchingLesson', 'comparisonUnavailable', 'javascriptInputLesson', 'LanguageComparison'].includes(node.name?.text)).map(node => node.getText(ast)).join('\n');
const compiled = ts.transpileModule(functions, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText;
const pinModule = ts.transpileModule(fs.readFileSync("app/topic-pins.ts", "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { firstTopicLessonIndex, pinnedLessonIndex, lessonTopic } = await import("data:text/javascript;base64," + Buffer.from(pinModule).toString("base64"));

const inputModule=ts.transpileModule(fs.readFileSync('app/input-runtimes.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {browserInputPatch}=await import('data:text/javascript;base64,'+Buffer.from(inputModule).toString('base64'));

const clockModule=ts.transpileModule(fs.readFileSync('app/clock-lessons.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {applyClockTarget}=await import('data:text/javascript;base64,'+Buffer.from(clockModule).toString('base64'));
const clockTarget={hour:18,minute:29,label:'18:29'};

const comparisonModule=ts.transpileModule(fs.readFileSync('app/comparison-examples.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {comparisonExample}=await import('data:text/javascript;base64,'+Buffer.from(comparisonModule).toString('base64'));
const zoneModule=ts.transpileModule(fs.readFileSync('app/time-zones.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {applyTimeZone}=await import('data:text/javascript;base64,'+Buffer.from(zoneModule).toString('base64'));


const loopModule=ts.transpileModule(fs.readFileSync('app/loop-examples.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {applyLoopExample,defaultLoopOptions}=await import('data:text/javascript;base64,'+Buffer.from(loopModule).toString('base64'));

const editModule=ts.transpileModule(fs.readFileSync('app/loop-count-edit.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {patchLoopCount}=await import('data:text/javascript;base64,'+Buffer.from(editModule).toString('base64'));

function setup(language = 'python', reveal = code => code, pinLimit = 2) {
  const states = [];
  let cursor = 0;
  const Picker = () => null;
  const Copy = () => null;
  const Pins = () => null;
  const Code = ({ code }) => React.createElement(React.Fragment, null, code);
  const names = ['React', 'useState', 'useRef', 'useEffect', 'lessons', 'lessonComment', 'lessonExample', 'languageName', 'lessonTone', 'challengeFile', 'MenuHeader', 'ComparisonExamplePicker', 'CopyCodeButton', 'HighlightedCode', 'LessonExplanation', 'CppSetupGuide', 'BackButton', 'CodeLineNumbers', 'useQuickCodeReveal', 'PinnedTopicShortcuts', 'pinnedLessonIndex', 'lessonTopic', 'LessonSymbol', 'LessonBreakdown', 'lessonOverview', 'CodeProse', 'browserInputPatch', 'useMemo', 'applyClockTarget', 'nextClockTarget', 'comparisonExample', 'ComparisonCasePicker', 'applyTimeZone', 'TimeZonePicker', 'applyLoopExample', 'defaultLoopOptions', 'LoopExamplePicker', 'patchLoopCount', 'ComputerRunGuide'];
  const values = [React, initial => { const index = cursor++; if (!(index in states)) states[index] = initial; return [states[index], next => { states[index] = next; }]; }, () => ({ current: null }), () => {}, lessons, () => '', lesson => lesson.answer, value => value, () => 'blue', () => 'code', () => null, Picker, Copy, Code, ({ lesson }) => lesson.explanation, () => null, () => null, () => null, (code, key, enabled = true) => enabled ? reveal(code, key) : "", Pins, pinnedLessonIndex, lessonTopic, () => null, () => null, lesson => lesson.title, () => null, browserInputPatch, callback=>callback(), applyClockTarget, ()=>clockTarget, comparisonExample, ()=>null, applyTimeZone, ()=>null, applyLoopExample, defaultLoopOptions, ()=>null, patchLoopCount, ()=>null];
  const Component = new Function(...names, compiled + '\nreturn LanguageComparison;')(...values);
  const props = { language, pinLimit, lesson: lessons[language][0], editorCode: 'original editor code', showComments: false, pinnedTopics: ['Functions', 'Time'].map(topic => lessons[language].find(lesson => lessonTopic(lesson) === topic).title), onClose() {} };
  function render() { cursor = 0; return Component(props); }
  function find(element, predicate) {
    if (!React.isValidElement(element)) return undefined;
    if (predicate(element)) return element;
    for (const child of React.Children.toArray(element.props.children)) { const found = find(child, predicate); if (found) return found; }
  }
  return {
    selectPin(topic) { const chosen = lessons[language].find(lesson => lesson.title === topic) ?? lessons[language].find(lesson => lessonTopic(lesson) === topic); find(render(), node => node.type === Pins).props.onSelect(chosen.title); },
    pinSelectorCount() { let count = 0; function visit(node) { if (!React.isValidElement(node)) return; if (node.type === Pins) count += 1; React.Children.forEach(node.props.children, visit); } visit(render()); return count; },
    activePin() { return find(render(), node => node.type === Pins).props.activeTopic; },
    select(title) { find(render(), node => node.type === Picker).props.onSelect(title); },
    selectRuntime(runtime) { find(render(), node => node.type === 'button' && node.props.children === (runtime === 'browser' ? 'Browser prompt()' : 'Node.js terminal')).props.onClick(); },
    switchTo(target) { find(render(), node => node.type === 'button' && node.props.className?.includes(`language-${target}`)).props.onClick(); },
    code() { const tree = render(); const sections = []; function visit(node) { if (!React.isValidElement(node)) return; if (node.type === 'section' && node.props.className?.split(' ').includes('comparison-card')) sections.push(node); React.Children.forEach(node.props.children, visit); } visit(tree); return sections.map(section => find(section, node => node.type === Code).props.code); },
    toggleNotes() { find(render(), node => node.type === "button" && node.props["aria-label"] === "Lesson explanations").props.onClick(); },
    reservedCode() { const result = []; function visit(node) { if (!React.isValidElement(node)) return; if (node.type === "code" && node.props.className === "comparison-code-space") result.push(node.props.children); React.Children.forEach(node.props.children, visit); } visit(render()); return result; },
    copies() { const result = []; function visit(node) { if (!React.isValidElement(node)) return; if (node.type === Copy) result.push(node.props.code); React.Children.forEach(node.props.children, visit); } visit(render()); return result; },
    html() { return renderToStaticMarkup(render()); },
  };
}

test('choosing a function replaces both examples and stops using unrelated editor code', () => {
  const comparison = setup();
  comparison.select('Make something happen');
  assert.deepEqual(comparison.code(), ['python', 'javascript'].map(language => lessons[language].find(lesson => lesson.title === 'Make something happen').answer));
  assert.doesNotMatch(comparison.html(), /original editor code/);
});

test('switching comparison language preserves the selected function topic', () => {
  const comparison = setup();
  comparison.select('Make something happen');
  comparison.switchTo('cpp');
  assert.deepEqual(comparison.code(), ['python', 'cpp'].map(language => lessons[language].find(lesson => lesson.title === 'Make something happen').answer));
});

test('opening comparison preserves current editor code until a topic is chosen', () => {
  const comparison = setup();
  assert.equal(comparison.code()[0], 'original editor code');
});

test('delay comparison preserves original JavaScript and C++ source lines', () => {
  const comparison = setup('javascript');
  comparison.select('Run code after a delay');
  const expected = ['javascript', 'cpp'].map(language => lessons[language].find(lesson => lesson.title === 'Run code after a delay').answer);
  assert.deepEqual(comparison.code(), expected);
  assert.match(comparison.code()[1], /std::this_thread::sleep_for\(std::chrono::seconds\(2\)\);/);
  assert.match(comparison.html(), /<aside[^>]*id="comparison-notes-panel"[^>]*hidden=""[^>]*aria-label="Explanations and setup"/);
});


test('toolbar notes toggle opens and closes the explanations panel', () => {
  const comparison = setup();
  assert.match(comparison.html(), /<aside[^>]*id="comparison-notes-panel"[^>]*hidden=""/);
  comparison.toggleNotes();
  assert.doesNotMatch(comparison.html(), /<aside[^>]*id="comparison-notes-panel"[^>]*hidden=""/);
  comparison.toggleNotes();
  assert.match(comparison.html(), /<aside[^>]*id="comparison-notes-panel"[^>]*hidden=""/);
});

test('all comparison languages have visible names in the toolbar', () => {
  const comparison = setup();
  assert.equal((comparison.html().match(/class="comparison-language-name"/g) ?? []).length, 3);
  assert.match(comparison.html(), /class="comparison-language-name">javascript<\/span>/);
  comparison.switchTo('cpp');
  assert.equal((comparison.html().match(/class="comparison-language-name"/g) ?? []).length, 3);
  assert.match(comparison.html(), /class="comparison-language-name">cpp<\/span>/);
});


test('copy keeps the full source while comparison typing is still in progress', () => {
  const comparison = setup('python', code => code.slice(0, 3));
  comparison.select('Make something happen');
  assert.deepEqual(comparison.code(), ['python', 'javascript'].map(language => lessons[language].find(lesson => lesson.title === 'Make something happen').answer).map(code => code.slice(0, 3)));
  assert.deepEqual(comparison.copies(), ['python', 'javascript'].map(language => lessons[language].find(lesson => lesson.title === 'Make something happen').answer));
});


test('complete code reserves panel geometry while only a few characters are visible', () => {
  const comparison = setup('python', code => code.slice(0, 2));
  comparison.select('Run code after a delay');
  const complete = ['python', 'javascript'].map(language => lessons[language].find(lesson => lesson.title === 'Run code after a delay').answer);
  assert.deepEqual(comparison.reservedCode(), complete);
  assert.deepEqual(comparison.code(), complete.map(code => code.slice(0, 2)));
});


test('comparison pins switch both examples directly between complete topics', () => {
  const comparison = setup();
  for (const topic of ['Functions', 'Time']) {
    comparison.selectPin(topic);
    const chosen = lessons.python[firstTopicLessonIndex(lessons.python, topic)];
    assert.equal(comparison.activePin(), chosen.title);
    assert.deepEqual(comparison.code(), [chosen.answer, lessons.javascript.find(lesson => lesson.title === chosen.title).answer]);
  }
});


test('comparison reveals both files simultaneously before either finishes', () => {
  let finished = false;
  const comparison = setup('python', code => finished ? code : code.slice(0, 2));
  comparison.selectPin('Functions');
  assert.deepEqual(comparison.code(), comparison.reservedCode().map(code => code.slice(0, 2)));
  finished = true;
  const code = comparison.code();
  assert.deepEqual(code, comparison.reservedCode());
  assert.ok(code[1].length > 2);
});


test('comparison has one shared pinned-topic selector', () => {
  const comparison = setup();
  assert.equal(comparison.pinSelectorCount(), 1);
  comparison.selectPin('Functions');
  assert.equal(comparison.activePin(), 'Make something happen');
  comparison.selectPin('Time');
  assert.equal(comparison.activePin(), 'Run code after a delay');
  assert.equal(comparison.pinSelectorCount(), 1);
});


test('a pinned second date-and-time lesson opens that exact example in both languages', () => {
  const comparison = setup();
  comparison.selectPin('Keep checking until the time is reached');
  assert.equal(comparison.activePin(), 'Keep checking until the time is reached');
  assert.deepEqual(comparison.code(), ['python', 'javascript'].map(language => applyClockTarget(lessons[language].find(lesson => lesson.title === 'Keep checking until the time is reached'),clockTarget).answer));
});


test('a pin without an equivalent never substitutes another lesson in that topic', () => {
  const comparison = setup('javascript');
  comparison.selectPin('Repeat code every second');
  assert.equal(comparison.activePin(), 'Repeat code every second');
  assert.equal(comparison.copies()[0], lessons.javascript.find(lesson => lesson.title === 'Repeat code every second').answer);
  assert.equal(comparison.copies()[1], '');
  assert.match(comparison.html(), /cpp does not have JavaScript&#x27;s setInterval/);
  assert.match(comparison.html(), /loop with a delay or a timer library/);
});


test('desktop comparison keeps its single pin selector below the navigation bar', () => {
  const comparison = setup('python', code => code, 5);
  assert.equal(comparison.pinSelectorCount(), 1);
  assert.match(comparison.html(), /class="comparison-pinned-topics"/);
  assert.doesNotMatch(comparison.html().split('</header>')[0], /comparison-pinned-topics/);
  assert.doesNotMatch(comparison.html(), /comparison-file-tab has-pinned-topics/);
  comparison.selectPin('Time');
  assert.equal(comparison.activePin(), 'Run code after a delay');
});

test('JavaScript comparison defaults to browser input and can switch to Node opposite C#',()=>{
 const comparison=setup('csharp');
 comparison.select('Ask for a name in VS Code');
 assert.match(comparison.code()[0],/Console.ReadLine/);
 assert.match(comparison.code()[1],/let name = prompt/);
 comparison.selectRuntime('node');
 assert.match(comparison.code()[1],/createInterface/);
 assert.match(comparison.code()[0],/Console.ReadLine/);
 comparison.selectRuntime('browser');
 assert.match(comparison.code()[1],/let name = prompt/);
});
test('JavaScript source can swap input environment while the compared C++ sample stays intact',()=>{
 const comparison=setup('javascript');
 comparison.select('Ask for a name in VS Code');
 assert.match(comparison.code()[0],/let name = prompt/);
 const cpp=comparison.code()[1];
 comparison.selectRuntime('node');
 assert.match(comparison.code()[0],/createInterface/);
 assert.equal(comparison.code()[1],cpp);
});
