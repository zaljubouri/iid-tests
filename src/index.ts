#!/usr/bin/env node
import fs from 'fs';
import os from 'os';
import { ModuleThread, Pool, spawn, Transfer, Worker } from 'threads';
import { QueuedTask } from 'threads/dist/master/pool';
import yargs from 'yargs';

import { IidTestName } from './IidTestName';
import { IidTestWorker } from './workers/IidTestWorker';

const argv = yargs(process.argv.slice(2))
  .usage('Usage: $0 -f [file]')
  .options({
    f: { type: 'string', demandOption: true },
    m: { type: 'boolean' },
    o: { type: 'boolean' },
    r: { type: 'boolean' },
    t: { type: 'number' },
  })
  .help('h')
  .alias({
    f: 'file',
    h: 'help',
    m: 'multithread',
    o: 'original',
    r: 'results',
    t: 'threads',
    v: 'version',
  })
  .nargs({ f: 1, t: 1 })
  .describe({
    f: 'Load a file containing a comma-separated sequential dataset of numbers',
    m: `Use all threads available to run the tests; this will override any value set by the -t --threads option`,
    o: 'Show results of the individual statistical tests on the original dataset',
    r: 'Show overall results for each statistical test',
    t: `Specify number of CPU threads you wish to use to run the tests; default is half the CPU's thread count`,
  })
  .demandOption(['file']).argv;

type TestResult = {
  testName: string;
  pass: boolean;
  counterZero: number;
  counterOne: number;
};

const main = async () => {
  let threads: number;

  const threadsMax = os.cpus().length;
  if (argv.m) threads = threadsMax;
  else if (argv.t) threads = argv.t > threadsMax ? threadsMax : argv.t;
  else threads = Math.ceil(threadsMax / 2);

  console.log(`Using ${threads} / ${threadsMax} threads.`);

  let file: string;

  try {
    file = fs.readFileSync(argv.f, 'utf8');
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
    return;
  }

  const tokens = file
    .split(',')
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
  const values = tokens.map(Number);

  const invalidIndex = values.findIndex(Number.isNaN);
  if (invalidIndex !== -1) {
    console.error(
      `Invalid number '${tokens[invalidIndex]}' at position ${
        invalidIndex + 1
      }; the file must contain only comma-separated numbers.`
    );
    process.exitCode = 1;
    return;
  }

  if (values.length === 0) {
    console.error('The given file contains no numbers.');
    process.exitCode = 1;
    return;
  }

  const sampleSize = values.length;
  console.log(`Given dataset size is ${sampleSize.toLocaleString()}.`);
  if (values.length < 1000000)
    console.warn('A sample containing less than 1,000,000 numbers may give inaccurate results.');

  const counterZero: Record<string, number> = {};
  const counterOne: Record<string, number> = {};

  const pool = Pool(() => spawn<IidTestWorker>(new Worker('./workers/IidTestWorker')), threads);

  const originalValues = Float64Array.from(values);
  const originalStatistics = await pool.queue(
    async (testRunner) =>
      await testRunner.runTests(Transfer(originalValues.buffer, [originalValues.buffer]))
  );
  if (argv.o) console.table(originalStatistics);

  Object.values(IidTestName).forEach((iidTestName) => {
    counterZero[iidTestName] = 0;
    counterOne[iidTestName] = 0;
  });

  let loadingBreakpoint = 10;
  if (sampleSize < 1000000) loadingBreakpoint = 25;
  if (sampleSize < 500000) loadingBreakpoint = 50;
  if (sampleSize < 250000) loadingBreakpoint = 100;
  if (process.stdout.isTTY) {
    process.stdout.cursorTo(0);
    process.stdout.write(`0 / 10,000 arrays completed`);
  }
  console.time('Time taken to complete permutation tests');

  const iidTestTasks: QueuedTask<ModuleThread<IidTestWorker>, Record<string, number>>[] = [];
  let completed = 0;

  for (let i = 0; i < 10000; i++) {
    const task = pool.queue(async (testRunner) => {
      const valuesToShuffle = Float64Array.from(values);
      return await testRunner.shuffleAndRunTests(
        Transfer(valuesToShuffle.buffer, [valuesToShuffle.buffer])
      );
    });
    task
      .then(() => {
        completed += 1;
        if (completed % loadingBreakpoint === 0 && process.stdout.isTTY) {
          process.stdout.cursorTo(0);
          process.stdout.write(`${completed.toLocaleString()} / 10,000 arrays completed`);
        }
      })
      .catch(() => {
        // Errors are surfaced by the Promise.all below.
      });
    iidTestTasks.push(task);
  }

  const shuffledStatistics = await Promise.all(iidTestTasks);

  for (const statistics of shuffledStatistics) {
    Object.values(IidTestName).forEach((iidTestName) => {
      if (statistics[iidTestName] > originalStatistics[iidTestName]) counterZero[iidTestName] += 1;
      if (statistics[iidTestName] === originalStatistics[iidTestName]) counterOne[iidTestName] += 1;
    });
  }

  await pool.terminate();

  if (process.stdout.isTTY) process.stdout.write('\n');
  console.timeEnd('Time taken to complete permutation tests');

  const testResults: TestResult[] = [];
  let isDataIid = true;

  Object.values(IidTestName).forEach((iidTestName) => {
    const testResult = {
      testName: iidTestName,
      pass: true,
      counterZero: counterZero[iidTestName],
      counterOne: counterOne[iidTestName],
    };

    if (counterZero[iidTestName] + counterOne[iidTestName] <= 5) {
      testResult.pass = false;
      isDataIid = false;
    } else if (counterZero[iidTestName] >= 9995) {
      testResult.pass = false;
      isDataIid = false;
    }

    testResults.push(testResult);
  });

  if (argv.r) {
    console.table(testResults);
  }

  console.log(
    `The data ${isDataIid ? 'can' : 'cannot'} be assumed to be independent ${
      isDataIid ? 'and' : 'or'
    } identically distributed.`
  );
};

main();
