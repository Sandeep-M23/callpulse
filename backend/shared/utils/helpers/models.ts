import { DataTypes, Model } from 'sequelize';

// pg returns bigint as a string; epoch ms and row ids stay below 2^53, so Number() is exact
export const bigintGetter = (field: string) =>
  function (this: Model) {
    const value = this.getDataValue(field);
    return value === null || value === undefined ? value : Number(value);
  };

// Nullable epoch-ms BIGINT column read back as a number
export const msColumn = (field: string) => ({
  type: DataTypes.BIGINT,
  allowNull: true,
  get: bigintGetter(field),
});
