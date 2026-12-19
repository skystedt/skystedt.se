// cSpell:ignore: corejs
import babelRuntime from '@babel/runtime/package.json' with { type: 'json' };
import corejs from 'core-js/package.json' with { type: 'json' };

/** @import { InputOptions, PluginItem, PresetAPI } from '@babel/core' */
/** @import { Options as BabelPluginTransformRuntimeOptions } from '@babel/plugin-transform-runtime' */
// eslint-disable-next-line jsdoc/reject-any-type
/** @typedef {Extract<PluginItem, [any, any]>[1]} PluginOptions */
/** @typedef {(api: PresetAPI) => InputOptions} ConfigFunction */

// we don't want polyfills in modern, but instead of disabling them, we exclude the ones that would be added (to check that we don't use unwanted functionality)
/** @type {PluginOptions} */
export const polyfillCorejsModern = {
  // prettier-ignore
  exclude: [
    // versions checked with
    //   core-js: 3.52.0, https://zloirock.github.io/core-js/master/compat/
    //   browserslist: 1.0.30001835
    //                                            chrome      edge     firefox  ios        opera       opera_m  safari     samsung
    'es.array.includes',                      //                                12.2-26.7                       13.1-26.6
    'es.array.index-of',                      //                                12.2-12.5                       13.1
    'es.array.push',                          //  70,103-121  109-120           12.2-15.8  95          80       13.1-15.6
    'es.array.splice',                        //  70+         109+              12.2-12.5  95+         80       13.1       26+
    'es.iterator.constructor',                //  70,103-121  109-120  115-121  12.2-18.3  95          80       13.1-18.3
    'es.iterator.find',                       //  70,103-134  109-120  115-140  12.2-18.7  95          80       13.1-18.7  26-28
    'es.json.parse',                          //  70,103-155  109-155  115-121  12.2-18.3  95,137-139  80       13.1-18.3  26+
    'es.json.stringify',                      //  70,103-113  109      115-121  12.2-18.3  95                   13.1-18.3
    'es.map.get-or-insert',                   //  70,103-144  109-120  115-140  12.2-26.1  95          80       13.1-26.1  26-30
    'es.map.get-or-insert-computed',          //  70,103-144  109-120  115-140  12.2-26.1  95          80       13.1-26.1  26-30
    'es.weak-map.get-or-insert',              //  70,103-144  109-120  115-140  12.2-26.1  95          80       13.1-26.1  26-30
    'es.weak-map.get-or-insert-computed',     //  70,103-144  109-120  115-140  12.2-26.1  95          80       13.1-26.1  26-30
    'esnext.iterator.constructor',            //  70,103-121  109-120  115-121  12.2-18.3  95          80       13.1-18.3
    'esnext.iterator.find',                   //  70,103-134  109-120  115-140  12.2-18.7  95          80       13.1-18.7  26-28
    'esnext.json.parse',                      //  70,103-155  109-155  115-121  12.2-18.3  95,137-139  80       13.1-18.3  26+
    'esnext.map.get-or-insert',               //  70,103-144  109-120  115-140  12.2-26.1  95          80       13.1-26.1  26-30
    'esnext.map.get-or-insert-computed',      //  70,103-144  109-120  115-140  12.2-26.1  95          80       13.1-26.1  26-30
    'esnext.weak-map.get-or-insert',          //  70,103-144  109-120  115-140  12.2-26.1  95          80       13.1-26.1  26-30
    'esnext.weak-map.get-or-insert-computed', //  70,103-144  109-120  115-140  12.2-26.1  95          80       13.1-26.1  26-30
    'web.dom-collections.iterator'            //                                12.2-12.5
  ],
  // when ThrowOnAssetEmittedPlugin is thrown for polyfills.*.mjs, set debug to true to find what files/polyfills is causing it
  debug: false
};

/**
 * @param {PluginOptions} [additionalOptions]
 * @returns {PluginItem}
 */
export const polyfillCorejs = (additionalOptions) => [
  'polyfill-corejs3',
  {
    method: 'usage-global',
    // https://github.com/babel/babel-polyfills/tree/main/packages/babel-plugin-polyfill-corejs3#version
    // "It is recommended to specify the minor version"
    version: corejs.version,

    ...additionalOptions
  }
];

/** @type {ConfigFunction} */
const babelConfig = (api) => {
  api.cache(true);

  return {
    presets: ['@babel/preset-env'],
    plugins: [
      [
        '@babel/plugin-transform-runtime', // "Enables the re-use of Babel's injected helper code"
        /** @type {BabelPluginTransformRuntimeOptions} */
        ({
          moduleName: '@babel/runtime',
          version: babelRuntime.version // https://babeljs.io/docs/babel-plugin-transform-runtime#version
        })
      ],
      polyfillCorejs({})
    ]
  };
};
export default babelConfig;
