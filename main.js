const { Plugin, PluginSettingTab, Setting, MarkdownView, normalizePath } = require("obsidian");

const NEW_NOTE_MS = 5000;
const SETTLE_MS = 400;
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/;

const DEFAULT_SETTINGS = {
  excludeTemplateFolder: true,
  excludedFolders: [],
};

function cleanFolder(folder) {
  const trimmed = (folder || "").trim().replace(/^\/+|\/+$/g, "");
  return trimmed ? normalizePath(trimmed) : "";
}

module.exports = class BulletFirst extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    this.addSettingTab(new BulletFirstSettingTab(this.app, this));
    this.created = new Map();
    this.timers = new Map();
    this.register(() => this.timers.forEach((t) => window.clearTimeout(t)));
    this.app.workspace.onLayoutReady(() => {
      this.registerEvent(this.app.vault.on("create", (file) => {
        if (file.extension !== "md") return;
        this.created.set(file, Date.now());
        window.setTimeout(() => this.created.delete(file), NEW_NOTE_MS);
      }));
      this.registerEvent(this.app.workspace.on("file-open", (file) => {
        if (file && this.created.has(file)) this.schedule(file);
      }));
      this.registerEvent(this.app.vault.on("modify", (file) => {
        if (this.timers.has(file)) this.schedule(file);
      }));
    });
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  templateFolders() {
    const folders = [];
    const core = this.app.internalPlugins && this.app.internalPlugins.getPluginById("templates");
    if (core && core.enabled && core.instance && core.instance.options) folders.push(core.instance.options.folder);
    const templater = this.app.plugins.plugins["templater-obsidian"];
    if (templater && templater.settings) folders.push(templater.settings.templates_folder);
    return folders;
  }

  isExcluded(file) {
    const folders = [...this.settings.excludedFolders];
    if (this.settings.excludeTemplateFolder) folders.push(...this.templateFolders());
    return folders.map(cleanFolder).some((folder) => folder && file.path.startsWith(folder + "/"));
  }

  schedule(file) {
    window.clearTimeout(this.timers.get(file));
    this.timers.set(file, window.setTimeout(() => {
      this.timers.delete(file);
      this.startWithBullet(file);
    }, SETTLE_MS));
  }

  startWithBullet(file) {
    if (this.isExcluded(file)) return;
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view || view.file !== file) return;
    const editor = view.editor;
    const text = editor.getValue();
    if (text.replace(FRONTMATTER, "").trim() !== "") return;
    this.created.delete(file);
    const prefix = text === "" || text.endsWith("\n") ? "" : "\n";
    const end = editor.offsetToPos(text.length);
    editor.replaceRange(prefix + "- ", end);
    editor.setCursor(editor.offsetToPos(text.length + prefix.length + 2));
  }
};

class BulletFirstSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl)
      .setName("Skip the template folder")
      .setDesc("Leave new notes alone in the folder set for core Templates or Templater.")
      .addToggle((toggle) => toggle
        .setValue(this.plugin.settings.excludeTemplateFolder)
        .onChange(async (value) => {
          this.plugin.settings.excludeTemplateFolder = value;
          await this.plugin.saveSettings();
        }));
    new Setting(containerEl)
      .setName("Excluded folders")
      .setDesc("New notes in these folders and their subfolders stay empty. One folder path per line.")
      .addTextArea((area) => {
        area
          .setPlaceholder("Archive\nDaily/Old")
          .setValue(this.plugin.settings.excludedFolders.join("\n"))
          .onChange(async (value) => {
            this.plugin.settings.excludedFolders = value.split("\n").map(cleanFolder).filter(Boolean);
            await this.plugin.saveSettings();
          });
        area.inputEl.rows = 4;
      });
  }
}
