import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/db';

// A tenant and its webhook secret; schema is owned by migrations/, models mirror it for typed queries
class Account extends Model<
  InferAttributes<Account>,
  InferCreationAttributes<Account>
> {
  declare accountId: string;
  declare name: string;
  declare webhookSecret: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

// Column mapping for the accounts table
Account.init(
  {
    accountId: { type: DataTypes.TEXT, primaryKey: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    webhookSecret: { type: DataTypes.TEXT, allowNull: true },
    createdAt: { type: DataTypes.DATE },
    updatedAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'accounts', timestamps: true, underscored: true }
);

export default Account;
