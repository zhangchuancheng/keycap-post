import js from '@eslint/js';
import globals from 'globals';

export default [
  {ignores:['.work/**','node_modules/**']},
  js.configs.recommended,
  {files:['src/*.mjs','optimized/overlay/*.mjs'], languageOptions:{globals:{ ...globals.browser, __DEV__:'readonly' }}},
  {files:['tests/*.mjs','tools/*.mjs','optimized/*.mjs','optimized/tests/*.mjs'], languageOptions:{globals:globals.node}},
];
