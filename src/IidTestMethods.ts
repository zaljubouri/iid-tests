import zlib from 'zlib';

import { IidTestName } from './IidTestName';

export class IidTestMethods {
  static runTest = (iidTestName: IidTestName, values: number[], p?: number): number => {
    switch (iidTestName) {
      case IidTestName.Excursion:
        return IidTestMethods.excursion(values);
      case IidTestName.NumberOfDirectionalRuns:
        return IidTestMethods.noOfDirectionalRuns(values);
      case IidTestName.LengthOfDirectionalRuns:
        return IidTestMethods.lenOfDirectionalRuns(values);
      case IidTestName.NumberOfIncreasesAndDecreases:
        return IidTestMethods.noOfIncreasesAndDecreases(values);
      case IidTestName.NumberOfRunsMedian:
        return IidTestMethods.noOfRunsMedian(values);
      case IidTestName.LengthOfRunsMedian:
        return IidTestMethods.lenOfRunsMedian(values);
      case IidTestName.AverageCollision:
        return IidTestMethods.avgCollision(values);
      case IidTestName.MaxCollision:
        return IidTestMethods.maxCollision(values);
      case IidTestName.Periodicity:
        return IidTestMethods.periodicity(values, p);
      case IidTestName.Covariance:
        return IidTestMethods.covariance(values, p);
      // case IidTestName.Compression:
      //   return IidTestMethods.compression(values);
      default:
        return -1;
    }
  };

  static excursion = (values: number[]): number => {
    const average = values.reduce((total, value) => total + value) / values.length;

    const deviations = [];
    let totalSoFar = 0;

    for (let i = 0; i < values.length; i++) {
      totalSoFar += values[i];
      deviations.push(Math.abs(totalSoFar - (i + 1) * average));
    }

    let max = deviations[0];

    for (let i = 0; i < deviations.length; i++) {
      if (deviations[i] > max) max = deviations[i];
    }

    return max;
  };

  static noOfDirectionalRuns = (values: number[]): number => {
    return IidTestMethods.countRuns(IidTestMethods.calculateDirections(values));
  };

  static lenOfDirectionalRuns = (values: number[]): number => {
    return IidTestMethods.longestRun(IidTestMethods.calculateDirections(values));
  };

  static noOfIncreasesAndDecreases = (values: number[]): number => {
    let noOfOnes = 0;
    let noOfMinusOnes = 0;

    for (let i = 0; i < values.length - 1; i++) {
      if (values[i] > values[i + 1]) noOfMinusOnes += 1;
      else noOfOnes += 1;
    }

    return Math.max(noOfOnes, noOfMinusOnes);
  };

  static noOfRunsMedian = (values: number[]): number => {
    return IidTestMethods.countRuns(IidTestMethods.calculateMedianSigns(values));
  };

  static lenOfRunsMedian = (values: number[]): number => {
    return IidTestMethods.longestRun(IidTestMethods.calculateMedianSigns(values));
  };

  static avgCollision = (values: number[]): number => {
    let temp: number[] = [];
    const collisions: number[] = [];

    let i = 0;

    while (i < values.length) {
      if (temp.includes(values[i])) {
        collisions.push(temp.length + 1);
        temp = [];
        i += 1;
        continue;
      }

      temp.push(values[i]);
      i += 1;
    }

    if (collisions.length !== 0) {
      const average = collisions.reduce((total, value) => total + value) / collisions.length;
      return average;
    } else {
      return 0;
    }
  };

  static maxCollision = (values: number[]): number => {
    let temp: number[] = [];
    const collisions: number[] = [];

    let i = 0;

    while (i < values.length) {
      if (temp.includes(values[i])) {
        collisions.push(temp.length + 1);
        temp = [];
        i += 1;
        continue;
      }

      temp.push(values[i]);
      i += 1;
    }

    if (collisions.length !== 0) {
      let max = collisions[0];

      for (let i = 0; i < collisions.length; i++) {
        if (collisions[i] > max) max = collisions[i];
      }

      return max;
    } else {
      return 0;
    }
  };

  static periodicity = (values: number[], p = 2): number => {
    let result = 0;

    for (let i = 0; i < values.length - p; i++) {
      if (values[i] === values[i + p]) result += 1;
    }

    return result;
  };

  static covariance = (values: number[], p = 2): number => {
    let result = 0;

    for (let i = 0; i < values.length - p; i++) {
      result += values[i] * values[i + p];
    }

    return result;
  };

  // static compression = (values: number[]): number => {
  //   const stringValues = Buffer.from(values.join(' '));

  //   const compressed = zlib.deflateSync(stringValues);

  //   return compressed.byteLength;
  // };

  static shuffleArray = (array: number[]): number[] => {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }

    return array;
  };

  private static calculateDirections = (values: number[]): number[] => {
    const directions = [];

    for (let i = 0; i < values.length - 1; i++) {
      directions.push(values[i] > values[i + 1] ? -1 : 1);
    }

    return directions;
  };

  private static calculateMedianSigns = (values: number[]): number[] => {
    const median = IidTestMethods.calculateMedian(values);

    return values.map((value) => (value < median ? -1 : 1));
  };

  private static countRuns = (sequence: number[]): number => {
    if (sequence.length === 0) return 0;

    let runCount = 1;

    for (let i = 1; i < sequence.length; i++) {
      if (sequence[i] !== sequence[i - 1]) runCount += 1;
    }

    return runCount;
  };

  private static longestRun = (sequence: number[]): number => {
    let longestRun = 0;
    let currentRun = 0;

    for (let i = 0; i < sequence.length; i++) {
      currentRun = i > 0 && sequence[i] === sequence[i - 1] ? currentRun + 1 : 1;
      if (currentRun > longestRun) longestRun = currentRun;
    }

    return longestRun;
  };

  private static calculateMedian = (numbers: number[]) => {
    const sorted = numbers.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
      return (sorted[middle - 1] + sorted[middle]) / 2;
    }

    return sorted[middle];
  };
}
