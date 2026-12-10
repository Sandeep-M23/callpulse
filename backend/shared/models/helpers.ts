import { Model } from 'sequelize';

/**
 * pg returns bigint columns as strings. Epoch milliseconds and our row ids
 * stay far below 2^53, so reading them as numbers is exact.
 */
export const bigintGetter = (field: string) =>
  function (this: Model) {
    const value = this.getDataValue(field);
    return value === null || value === undefined ? value : Number(value);
  };
