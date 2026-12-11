import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/db';
import { AgentStatus } from '../interfaces/webhookEvent';
import { bigintGetter } from '../utils/helpers/models';

// One agent in a run; status null means it never sent a status event (shown as unknown, not counted)
class Agent extends Model<
  InferAttributes<Agent>,
  InferCreationAttributes<Agent>
> {
  declare accountId: string;
  declare runId: string;
  declare agentId: string;
  declare name: string | null;
  declare status: AgentStatus | null;
  declare statusAtMs: number | null;
  declare statusEventId: string | null;
  declare firstSeenMs: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

// Column mapping for the agents table
Agent.init(
  {
    accountId: { type: DataTypes.TEXT, primaryKey: true },
    runId: { type: DataTypes.TEXT, primaryKey: true },
    agentId: { type: DataTypes.TEXT, primaryKey: true },
    name: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.TEXT, allowNull: true },
    statusAtMs: {
      type: DataTypes.BIGINT,
      allowNull: true,
      get: bigintGetter('statusAtMs'),
    },
    statusEventId: { type: DataTypes.TEXT, allowNull: true },
    firstSeenMs: {
      type: DataTypes.BIGINT,
      allowNull: false,
      get: bigintGetter('firstSeenMs'),
    },
    createdAt: { type: DataTypes.DATE },
    updatedAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'agents', timestamps: true, underscored: true }
);

export default Agent;
