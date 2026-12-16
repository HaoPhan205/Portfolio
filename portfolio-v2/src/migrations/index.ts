import * as migration_20261216_090643_initial from './20261216_090643_initial';

export const migrations = [
  {
    up: migration_20261216_090643_initial.up,
    down: migration_20261216_090643_initial.down,
    name: '20261216_090643_initial'
  },
];
