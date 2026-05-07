import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*']
  },
  ...Object.values(firebaseRulesPlugin.configs).map(config => ({
    ...config,
    files: ['*.rules']
  }))
];
