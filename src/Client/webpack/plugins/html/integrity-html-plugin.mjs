import crypto from 'node:crypto';
import webpack from 'webpack';

/** @typedef {'sha256' | 'sha384' | 'sha512'} HashAlgorithm */

/**
 * Adds integrity to the tags in the html, webpack's own output.html.integrity only handles tags written in the page
 * (webpack-subresource-integrity handles the chunks that are loaded in runtime)
 */
export default class IntegrityHtmlPlugin {
  /** @type {HashAlgorithm} */
  #hashAlgorithm;

  /** @param {HashAlgorithm} hashAlgorithm */
  constructor(hashAlgorithm) {
    this.#hashAlgorithm = hashAlgorithm;
  }

  /** @param {webpack.Compiler} compiler */
  apply(compiler) {
    compiler.hooks.thisCompilation.tap(IntegrityHtmlPlugin.name, (compilation) => {
      const hooks = webpack.html.HtmlModulesPlugin.getCompilationHooks(compilation);
      hooks.transformTags.tap(IntegrityHtmlPlugin.name, (tags) => {
        for (const { tag, attrs } of tags) {
          const url = this.#scriptUrl(tag, attrs);
          // a tag can opt out by having the attribute without a value
          if (url && !Object.hasOwn(attrs, 'integrity')) {
            attrs.integrity = this.#integrity(compilation, url);
            attrs.crossorigin = compilation.outputOptions.crossOriginLoading || 'anonymous';
          }
        }
      });
    });
  }

  /**
   * @param {string} tag
   * @param {{ [attribute: string]: string | boolean | undefined }} attributes
   * @returns {string | undefined}
   */
  #scriptUrl(tag, attributes) {
    if (tag === 'script') {
      return /** @type {string | undefined} */ (attributes.src);
    }
    const preloadsScript =
      attributes.rel === 'modulepreload' || (attributes.rel === 'preload' && attributes.as === 'script');
    return tag === 'link' && preloadsScript ? /** @type {string} */ (attributes.href) : undefined;
  }

  /**
   * @param {webpack.Compilation} compilation
   * @param {string} url
   * @returns {string}
   */
  #integrity(compilation, url) {
    const asset = compilation.getAsset(url);
    if (!asset) {
      throw new Error(`Asset not found: ${url}`);
    }
    const hash = crypto.createHash(this.#hashAlgorithm).update(asset.source.buffer()).digest('base64');
    return `${this.#hashAlgorithm}-${hash}`;
  }
}
