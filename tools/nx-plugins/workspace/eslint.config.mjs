import baseConfig from '../../../eslint.config.mjs';

const eslintConfig = [...baseConfig, { ignores: ['**/*__tmpl__'] }];

export default eslintConfig;
