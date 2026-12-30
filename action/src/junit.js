import { existsSync } from 'node:fs';
import path from 'node:path';
import { XMLParser } from 'fast-xml-parser';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  isArray: (name) => ['testsuite', 'testcase'].includes(name),
});

function outcomeOf(testcase) {
  if ('failure' in testcase || 'error' in testcase) return 'failed';
  if ('skipped' in testcase) return 'skipped';
  return 'passed';
}

// pytest writes "tests.unit.test_cart.TestTotals" instead of a path, so look for the file it means
function fileFromClassname(classname, cwd) {
  const parts = classname.split('.');
  for (let length = parts.length; length > 0; length--) {
    const file = `${parts.slice(0, length).join('/')}.py`;
    if (existsSync(path.join(cwd, file))) {
      return { file, name: parts.slice(length).map((part) => `${part}::`).join('') };
    }
  }
  return { file: classname, name: '' };
}

// Returns [{ file, name, outcome, seconds }] for every test in a JUnit report.
export function parseJUnit(xml, cwd = '.') {
  const root = parser.parse(xml);
  const tests = [];

  function visit(suite) {
    for (const testcase of suite.testcase ?? []) {
      const { file, classname = '', name, time } = testcase;
      const place = file ? { file: file.replaceAll('\\', '/'), name: '' } : fileFromClassname(classname, cwd);
      tests.push({
        file: place.file,
        name: place.name + name,
        outcome: outcomeOf(testcase),
        seconds: Number(time) || 0,
      });
    }
    for (const child of suite.testsuite ?? []) visit(child);
  }

  visit(root.testsuites || root);
  return tests;
}
