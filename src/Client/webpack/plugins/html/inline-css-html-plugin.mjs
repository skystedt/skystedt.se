import path from 'node:path';
import webpack from 'webpack';

/** Moves all extracted css assets into the html, webpack's own output.html.inline only handles css referenced by the page */
export default class InlineCssHtmlPlugin {
  /** @param {webpack.Compiler} compiler */
  apply(compiler) {
    compiler.hooks.thisCompilation.tap(InlineCssHtmlPlugin.name, (compilation) => {
      const hooks = webpack.html.HtmlModulesPlugin.getCompilationHooks(compilation);
      hooks.injectTags.tap(InlineCssHtmlPlugin.name, (tags) => {
        const cssAssets = compilation.getAssets().filter((asset) => path.extname(asset.name) === '.css');
        const styleTags = cssAssets.map((asset) => ({
          tag: 'style',
          attrs: { type: 'text/css' },
          children: asset.source.source().toString()
        }));
        for (const asset of cssAssets) {
          compilation.deleteAsset(asset.name);
        }
        return [...tags, ...styleTags];
      });
    });
  }
}
