import { parse } from 'parse5';
import webpack from 'webpack';

/** @import { DefaultTreeAdapterTypes } from 'parse5' */
/** @typedef {DefaultTreeAdapterTypes.Element} Parse5Element */

/** Puts injected tags on their own lines, since webpack injects them directly after each other */
export default class PostProcessHtmlPlugin {
  /** @type {string} */
  #headIndentation;

  /** @param {{ headIndentation: string }} options */
  constructor({ headIndentation }) {
    this.#headIndentation = headIndentation;
  }

  /** @param {webpack.Compiler} compiler */
  apply(compiler) {
    compiler.hooks.thisCompilation.tap(PostProcessHtmlPlugin.name, (compilation) => {
      const hooks = webpack.html.HtmlModulesPlugin.getCompilationHooks(compilation);
      hooks.transformHtml.tap(PostProcessHtmlPlugin.name, (html) => {
        let result = html;
        // insert from the end, to not affect the remaining offsets
        for (const offset of this.#adjacentTagOffsets(html).toReversed()) {
          result = `${result.slice(0, offset)}\n${this.#headIndentation}${result.slice(offset)}`;
        }
        return result;
      });
    });
  }

  /**
   * @param {string} html
   * @returns {number[]} offsets of the tags in head that start directly where the previous tag ends
   */
  #adjacentTagOffsets(html) {
    const document = parse(html, { sourceCodeLocationInfo: true });
    const root = /** @type {Parse5Element} */ (document.childNodes.find((node) => node.nodeName === 'html'));
    const head = /** @type {Parse5Element} */ (root.childNodes.find((node) => node.nodeName === 'head'));
    return head.childNodes
      .filter(
        (node, index) => index > 0 && node.nodeName !== '#text' && head.childNodes[index - 1].nodeName !== '#text'
      )
      .map((node) => /** @type {{ startOffset: number }} */ (node.sourceCodeLocation).startOffset);
  }
}
