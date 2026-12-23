import ServerConfig from "./server.config.js";
import { prisma } from "./db.js";
import emailConfig, { transporter, defaultSender, verifySmtpConnection } from "./email.config.js";
import redis from "./redis.js";
import razorpay from "./razorpay.js";

export {
  ServerConfig,
  prisma,
  emailConfig,
  transporter,
  defaultSender,
  verifySmtpConnection,
  redis,
  razorpay,
};

export default {
  ServerConfig,
  prisma,
  emailConfig,
  transporter,
  defaultSender,
  verifySmtpConnection,
  redis,
  razorpay,
};
