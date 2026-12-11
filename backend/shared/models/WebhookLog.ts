import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/db';
import { WebhookOutcome } from '../interfaces/webhookEvent';
import { bigintGetter } from '../utils/helpers/models';

// One row per delivery attempt, whatever the outcome; never holds the body
class WebhookLog extends Model<
  InferAttributes<WebhookLog>,
  InferCreationAttributes<WebhookLog>
> {
  declare id: CreationOptional<number>;
  declare requestId: string;
  declare receivedAt: CreationOptional<Date>;
  declare accountId: string | null;
  declare outcome: WebhookOutcome;
  declare httpStatus: number;
  declare reason: string | null;
  declare runId: string | null;
  declare eventId: string | null;
  declare eventType: string | null;
  declare eventPk: number | null;
  declare payloadConflict: CreationOptional<boolean>;
  declare bodySha256: string | null;
  declare bodyBytes: number;
  declare sourceIp: string | null;
  declare userAgent: string | null;
  declare durationMs: number | null;
}

// Column mapping for the webhook_logs table
WebhookLog.init(
  {
    id: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true,
      get: bigintGetter('id'),
    },
    requestId: { type: DataTypes.TEXT, allowNull: false },
    receivedAt: { type: DataTypes.DATE },
    accountId: { type: DataTypes.TEXT, allowNull: true },
    outcome: { type: DataTypes.TEXT, allowNull: false },
    httpStatus: { type: DataTypes.SMALLINT, allowNull: false },
    reason: { type: DataTypes.TEXT, allowNull: true },
    runId: { type: DataTypes.TEXT, allowNull: true },
    eventId: { type: DataTypes.TEXT, allowNull: true },
    eventType: { type: DataTypes.TEXT, allowNull: true },
    eventPk: {
      type: DataTypes.BIGINT,
      allowNull: true,
      get: bigintGetter('eventPk'),
    },
    payloadConflict: { type: DataTypes.BOOLEAN, allowNull: false },
    bodySha256: { type: DataTypes.CHAR(64), allowNull: true },
    bodyBytes: { type: DataTypes.INTEGER, allowNull: false },
    sourceIp: { type: DataTypes.TEXT, allowNull: true },
    userAgent: { type: DataTypes.TEXT, allowNull: true },
    durationMs: { type: DataTypes.INTEGER, allowNull: true },
  },
  { sequelize, tableName: 'webhook_logs', timestamps: false, underscored: true }
);

export default WebhookLog;
