import webpack from 'webpack';

export default class AddInlineStylesHtmlPlugin {
  #styles;

  /** @param {string} styles */
  constructor(styles) {
    this.#styles = styles;
  }

  /** @param {webpack.Compiler} compiler */
  apply(compiler) {
    compiler.hooks.thisCompilation.tap(AddInlineStylesHtmlPlugin.name, (compilation) => {
      const hooks = webpack.html.HtmlModulesPlugin.getCompilationHooks(compilation);
      hooks.injectTags.tap(AddInlineStylesHtmlPlugin.name, (tags) => [
        ...tags,
        { tag: 'style', attrs: { type: 'text/css' }, children: this.#styles }
      ]);
    });
  }
}
