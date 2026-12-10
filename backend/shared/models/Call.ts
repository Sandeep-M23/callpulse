import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/db';
import { bigintGetter } from './helpers';

// Current facts per call. Each fact keeps its winning event id so merges
// stay order-independent (earliest (occurred_at, event_id) wins).
class Call extends Model<InferAttributes<Call>, InferCreationAttributes<Call>> {
  declare accountId: string;
  declare runId: string;
  declare callId: string;
  declare queuedAtMs: number | null;
  declare queuedEventId: string | null;
  declare fromNumber: string | null;
  declare queue: string | null;
  declare ringingAtMs: number | null;
  declare ringingAgentId: string | null;
  declare answeredAtMs: number | null;
  declare answeredEventId: string | null;
  declare agentId: string | null;
  declare endedAtMs: number | null;
  declare endedEventId: string | null;
  declare endReason: 'completed' | 'abandoned' | null;
  declare lastEventMs: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

const msColumn = (field: string) => ({
  type: DataTypes.BIGINT,
  allowNull: true,
  get: bigintGetter(field),
});

Call.init(
  {
    accountId: { type: DataTypes.TEXT, primaryKey: true },
    runId: { type: DataTypes.TEXT, primaryKey: true },
    callId: { type: DataTypes.TEXT, primaryKey: true },
    queuedAtMs: msColumn('queuedAtMs'),
    queuedEventId: { type: DataTypes.TEXT, allowNull: true },
    fromNumber: { type: DataTypes.TEXT, allowNull: true },
    queue: { type: DataTypes.TEXT, allowNull: true },
    ringingAtMs: msColumn('ringingAtMs'),
    ringingAgentId: { type: DataTypes.TEXT, allowNull: true },
    answeredAtMs: msColumn('answeredAtMs'),
    answeredEventId: { type: DataTypes.TEXT, allowNull: true },
    agentId: { type: DataTypes.TEXT, allowNull: true },
    endedAtMs: msColumn('endedAtMs'),
    endedEventId: { type: DataTypes.TEXT, allowNull: true },
    endReason: { type: DataTypes.TEXT, allowNull: true },
    lastEventMs: {
      type: DataTypes.BIGINT,
      allowNull: false,
      get: bigintGetter('lastEventMs'),
    },
    createdAt: { type: DataTypes.DATE },
    updatedAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'calls', timestamps: true, underscored: true }
);

export default Call;
