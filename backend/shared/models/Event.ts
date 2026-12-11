import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/db';
import { bigintGetter } from '../utils/helpers/models';

// The durable inbox and the projection queue; processedAt null means pending
class Event extends Model<
  InferAttributes<Event>,
  InferCreationAttributes<Event>
> {
  declare id: CreationOptional<number>;
  declare accountId: string;
  declare runId: string;
  declare eventId: string;
  declare type: string;
  declare occurredAtMs: number;
  declare callId: string | null;
  declare agentId: string | null;
  declare payload: Record<string, unknown>;
  declare payloadHash: string;
  declare receivedAt: CreationOptional<Date>;
  declare processedAt: CreationOptional<Date | null>;
  declare processAttempts: CreationOptional<number>;
  declare nextAttemptAt: CreationOptional<Date | null>;
  declare lastError: CreationOptional<string | null>;
}

// Column mapping for the events table
Event.init(
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
      get: bigintGetter('id'),
    },
    accountId: { type: DataTypes.TEXT, allowNull: false },
    runId: { type: DataTypes.TEXT, allowNull: false },
    eventId: { type: DataTypes.TEXT, allowNull: false },
    type: { type: DataTypes.TEXT, allowNull: false },
    occurredAtMs: {
      type: DataTypes.BIGINT,
      allowNull: false,
      get: bigintGetter('occurredAtMs'),
    },
    callId: { type: DataTypes.TEXT, allowNull: true },
    agentId: { type: DataTypes.TEXT, allowNull: true },
    payload: { type: DataTypes.JSONB, allowNull: false },
    payloadHash: { type: DataTypes.CHAR(64), allowNull: false },
    receivedAt: { type: DataTypes.DATE },
    processedAt: { type: DataTypes.DATE, allowNull: true },
    processAttempts: { type: DataTypes.SMALLINT, allowNull: false },
    nextAttemptAt: { type: DataTypes.DATE, allowNull: true },
    lastError: { type: DataTypes.TEXT, allowNull: true },
  },
  { sequelize, tableName: 'events', timestamps: false, underscored: true }
);

export default Event;
