import { minimatch } from 'minimatch';
import path from 'node:path';
import webpack from 'webpack';

/**
 * @typedef {{
 *   files: {
 *   includeCompiledAssets: boolean,
 *   extraFileDirectories?: string[]
 * },
 *   tags: TagOption[]
 * }} Options
 */
/**
 * @typedef {{
 *   path: string,
 *   tag: string,
 *   attributes?: TagAttributes
 * }} TagOption
 */
/** @typedef {{ [attribute: string]: string | boolean | undefined }} TagAttributes */
/** @typedef {{ tag: string, attrs: TagAttributes }} Tag */
/** @typedef {{ name: string, isDirectory: () => boolean }} DirectoryEntry */

export default class TagsHtmlPlugin {
  #options;

  /** @param {Options} options */
  constructor(options) {
    this.#options = options;
  }

  /** @param {webpack.Compiler} compiler */
  apply(compiler) {
    // webpack adds a script to pages without one in their html, to run what RuntimeEntryPlugin adds (webpack-dev-server client)
    // pages get their scripts from tags instead, and the entries behind those already run it
    compiler.hooks.finishMake.tap({ name: TagsHtmlPlugin.name, stage: -1 }, (compilation) => {
      webpack.RuntimeEntryPlugin.getRuntimeEntries(compilation).length = 0;
    });

    compiler.hooks.thisCompilation.tap(TagsHtmlPlugin.name, (compilation) => {
      const hooks = webpack.html.HtmlModulesPlugin.getCompilationHooks(compilation);
      hooks.injectTags.tapPromise(TagsHtmlPlugin.name, async (tags, { outputName }) => {
        this.#throwOnMissingEntryTag(compilation, outputName);
        const files = await this.#readFiles(compilation);
        const newTags = this.#options.tags.flatMap((tagOption) =>
          files.filter((file) => minimatch(file, tagOption.path)).map((file) => this.#createTag(file, tagOption))
        );
        return [...tags, ...newTags];
      });
    });
  }

  /**
   * Scripts are only added when they are configured, without a tag for all of its scripts an entry would silently not run
   * @param {webpack.Compilation} compilation
   * @param {string} outputName
   */
  #throwOnMissingEntryTag(compilation, outputName) {
    for (const [name, entrypoint] of compilation.entrypoints) {
      const isPage = entrypoint.getEntrypointChunk().auxiliaryFiles.has(outputName);
      const scripts = isPage ? [] : entrypoint.getFiles().filter((file) => /\.m?js$/i.test(file));
      const missing = this.#withoutHotUpdates(scripts).find((file) =>
        this.#options.tags.every((tagOption) => !minimatch(file, tagOption.path))
      );
      if (missing) {
        throw new Error(`${TagsHtmlPlugin.name} - No tag configured for file in entry '${name}': ${missing}`);
      }
    }
  }

  /**
   * @param {webpack.Compilation} compilation
   * @returns {Promise<string[]>}
   */
  async #readFiles(compilation) {
    const outputPath = compilation.options.output.path;
    if (!outputPath) {
      throw new Error('Output path is not defined');
    }

    // use the output file system, since the files might only exist in memory, e.g. when using webpack-dev-server
    const { outputFileSystem } = compilation.compiler;
    if (!outputFileSystem) {
      throw new Error('Output file system is not defined');
    }

    const files = /** @type {string[]} */ (
      this.#options.files.includeCompiledAssets ? Object.keys(compilation.assets) : []
    );

    await Promise.all(
      this.#options.files.extraFileDirectories?.map(async (dir) => {
        const entries = await this.#readDirectory(outputFileSystem, dir);
        const relativeEntries = entries.map((entry) => path.join(path.relative(outputPath, dir), entry));
        files.push(...relativeEntries);
      }) || []
    );

    return this.#withoutHotUpdates(files);
  }

  /**
   * Hot updates (webpack-dev-server) are loaded by the hot module replacement runtime, not by tags
   * @param {string[]} files
   * @returns {string[]}
   */
  #withoutHotUpdates(files) {
    return files.filter((file) => !minimatch(file, '**/*.hot-update.*'));
  }

  /**
   * @param {webpack.OutputFileSystem} fileSystem
   * @param {string} dir
   * @returns {Promise<string[]>} files in the directory and its subdirectories, relative to the directory
   */
  async #readDirectory(fileSystem, dir) {
    const readdir = fileSystem.readdir?.bind(fileSystem);
    if (!readdir) {
      throw new Error('Output file system does not support reading directories');
    }

    /** @type {DirectoryEntry[]} */
    const entries = await new Promise((resolve, reject) => {
      readdir(dir, { withFileTypes: true }, (error, result = []) => (error ? reject(error) : resolve(result)));
    });

    const files = await Promise.all(
      entries.map(async (entry) => {
        if (!entry.isDirectory()) {
          return [entry.name];
        }
        const subEntries = await this.#readDirectory(fileSystem, path.join(dir, entry.name));
        return subEntries.map((subEntry) => path.join(entry.name, subEntry));
      })
    );

    return files.flat();
  }

  /**
   * @param {string} file
   * @param {TagOption} tagOption
   * @returns {Tag}
   */
  #createTag(file, { tag, attributes }) {
    return { tag, attrs: { ...(tag === 'script' ? { src: file } : { href: file }), ...attributes } };
  }
}
