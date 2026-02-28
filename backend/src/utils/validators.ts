import Joi from 'joi';

export const tradeSchema = Joi.object({
  symbol: Joi.string().required(),
  quantity: Joi.number().integer().min(1).required(),
  orderType: Joi.string().valid('MARKET', 'LIMIT').default('MARKET'),
  limitPrice: Joi.number().min(0)
});

export const manualPriceSchema = Joi.object({
  symbol: Joi.string().trim().required(),
  price: Joi.number().positive().required(),
  ttlSeconds: Joi.number().integer().min(15).max(86400).default(3600)
});
