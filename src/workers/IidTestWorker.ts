import { TransferDescriptor } from 'threads';
import { expose } from 'threads/worker';
import { IidTestMethods } from '../IidTestMethods';
import { IidTestName } from '../IidTestName';

const runAllTests = (numArray: number[]): Record<string, number> => {
  const testStatisticsResults: Record<string, number> = {};

  Object.values(IidTestName).forEach((iidTestName) => {
    testStatisticsResults[iidTestName] = IidTestMethods.runTest(
      iidTestName as IidTestName,
      numArray
    );
  });

  return testStatisticsResults;
};

const iidTestWorker = {
  runTests: (values: ArrayBuffer | TransferDescriptor<ArrayBuffer>): Record<string, number> => {
    return runAllTests(Array.from(new Float64Array(values as ArrayBuffer)));
  },
  shuffleAndRunTests: (
    values: ArrayBuffer | TransferDescriptor<ArrayBuffer>
  ): Record<string, number> => {
    return runAllTests(
      IidTestMethods.shuffleArray(Array.from(new Float64Array(values as ArrayBuffer)))
    );
  },
};

export type IidTestWorker = typeof iidTestWorker;

expose(iidTestWorker);
