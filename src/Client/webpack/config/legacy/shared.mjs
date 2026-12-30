import MinimizerPlugin from 'minimizer-webpack-plugin';
import webpack from 'webpack';
import RendererImplementation from '../../../src/renderers/renderer-implementation.mjs';
import BuildInfo, { browserslistBrowsers } from '../../build-info.mjs';
import { dir, rendererPath } from '../../dir.mjs';
import LicenseWebpackPluginWrapper from '../../plugins/license-webpack-plugin-wrapper.mjs';
import ThrowOnUnnamedChunkPlugin from '../../plugins/throw-on-unnamed-chunk-plugin.mjs';
import { cacheGroups, performanceFilter, sideEffects, transformPackages } from '../chunks.mjs';
import {
  licenseAdditionals,
  licenseAllowed,
  licenseFilename,
  licenseFormatter,
  licenseOverrides,
  licensePreamble
} from '../licenses.mjs';

/** @typedef {NonNullable<Parameters<typeof webpack.javascript.jsMinify>[2]>} JsMinifyOptions */
/** @typedef {NonNullable<Parameters<typeof webpack.css.cssMinify>[2]>} CssMinifyOptions */
/** @typedef {JsMinifyOptions & CssMinifyOptions} MinifyOptions */ // The types of MinimizerPlugin only support one type of options, shared by all minimizers
/** @typedef {NonNullable<ConstructorParameters<typeof MinimizerPlugin<MinifyOptions>>[0]>['minify']} Minify */

/** @type {webpack.Configuration} */
export default {
  name: 'legacy',
  target: 'browserslist:legacy',
  output: {
    filename: '[name].[contenthash].js',
    path: dir.dist_legacy,
    publicPath: 'legacy/',
    clean: true
  },
  optimization: {
    moduleIds: 'deterministic',
    runtimeChunk: false,
    splitChunks: {
      chunks: 'all',
      minSize: 0,
      minSizeReduction: 0,
      cacheGroups: cacheGroups('legacy')
    },
    minimizer: [
      new MinimizerPlugin({
        test: [/\.m?js$/i, /\.css$/i],
        extractComments: false, // don't extract comments to a separate LICENSE file, license-webpack-plugin handles licenses
        minify: /** @type {Minify} */ ([
          {
            implementation: webpack.javascript.jsMinify,
            options: {
              module: false,
              format: {
                comments: false, // don't include comments in the output
                preamble: licensePreamble
              }
            }
          },
          {
            implementation: webpack.css.cssMinify,
            options: {
              environment: { browsers: browserslistBrowsers('all') }
            }
          }
        ])
      })
    ],
    realContentHash: true,
    removeAvailableModules: true,
    sideEffects: true
  },
  performance: {
    assetFilter: performanceFilter
  },
  resolve: {
    alias: {
      $renderer: rendererPath(RendererImplementation.Html)
    }
  },
  module: {
    rules: [
      {
        // used to set sideEffects: false
        test: /\.m?js$/i,
        include: sideEffects.include,
        exclude: sideEffects.exclude,
        sideEffects: false
      },
      {
        test: /\.m?js$/i,
        include: dir.src,
        use: {
          loader: 'babel-loader',
          options: {
            browserslistEnv: 'legacy'
          }
        }
      },
      {
        test: /\.m?js$/i,
        include: transformPackages,
        use: {
          loader: 'babel-loader',
          options: {
            browserslistEnv: 'legacy'
          }
        }
      },
      {
        test: /\.(png|svg|jpg|jpeg|gif)$/i,
        type: 'asset/inline'
      },
      {
        // css is only used in modern, imports without side effects are removed
        test: /\.css$/i,
        sideEffects: false
      }
    ]
  },
  plugins: [
    new LicenseWebpackPluginWrapper({
      nodeModulesDirectory: dir.node_modules,
      filename: licenseFilename,
      acceptableLicenses: licenseAllowed.redistributed,
      formatter: licenseFormatter,
      additionals: licenseAdditionals.legacy,
      overrides: licenseOverrides,
      callback: (name, version, licenseId) => {
        BuildInfo.instance.addLicense('redistributed', name, version, licenseId);
      }
    }),
    new ThrowOnUnnamedChunkPlugin()
  ]
};
