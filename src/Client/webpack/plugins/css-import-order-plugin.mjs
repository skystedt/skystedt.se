import webpack from 'webpack';

/** Orders css by when it's imported, webpack orders css from different chunk groups (e.g. an entry and its dynamic imports) by path */
export default class CssImportOrderPlugin {
  /** @param {webpack.Compiler} compiler */
  apply(compiler) {
    compiler.hooks.thisCompilation.tap(CssImportOrderPlugin.name, (compilation) => {
      const hooks = webpack.css.CssModulesPlugin.getCompilationHooks(compilation);
      const importIndex = (/** @type {webpack.Module} */ module) =>
        compilation.moduleGraph.getPostOrderIndex(module) ?? Number.MAX_SAFE_INTEGER;
      hooks.orderModules.tap(CssImportOrderPlugin.name, (_, modules) =>
        modules.toSorted((a, b) => importIndex(a) - importIndex(b))
      );
    });
  }
}
