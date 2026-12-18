import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import base from '@fc/config/eslint';

const config = [...base, ...nextVitals, ...nextTs, { ignores: ['.next/**', 'next-env.d.ts'] }];
export default config;
