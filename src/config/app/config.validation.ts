import * as Joi from 'joi';

export default Joi.object({
 APP_NAME: Joi.string().default('noora'),
 APP_ENV: Joi.string()
  .valid('development', 'production', 'test', 'provision')
  .default('development'),
 APP_PORT: Joi.number().port().default(3000),
 SEPIDAR: Joi.string(),
});
