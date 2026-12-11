import { sequelize } from '../config/db';
import Account from './Account';
import Agent from './Agent';
import Call from './Call';
import Event from './Event';
import Run from './Run';
import WebhookLog from './WebhookLog';

// Every model plus the connection, from one import
export { sequelize, Account, Agent, Call, Event, Run, WebhookLog };
