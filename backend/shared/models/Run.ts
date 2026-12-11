import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/db';
import { bigintGetter } from '../utils/helpers/models';

// One simulation run: its latest simulated clock, event count and projection version
class Run extends Model<InferAttributes<Run>, InferCreationAttributes<Run>> {
  declare accountId: string;
  declare runId: string;
  declare clockMs: number;
  declare eventCount: CreationOptional<number>;
  declare version: CreationOptional<number>;
  declare firstSeenAt: CreationOptional<Date>;
  declare lastEventAt: CreationOptional<Date>;
}

// Column mapping for the runs table
Run.init(
  {
    accountId: { type: DataTypes.TEXT, primaryKey: true },
    runId: { type: DataTypes.TEXT, primaryKey: true },
    clockMs: {
      type: DataTypes.BIGINT,
      allowNull: false,
      get: bigintGetter('clockMs'),
    },
    eventCount: { type: DataTypes.INTEGER, allowNull: false },
    version: { type: DataTypes.INTEGER, allowNull: false },
    firstSeenAt: { type: DataTypes.DATE },
    lastEventAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'runs', timestamps: false, underscored: true }
);

export default Run;
