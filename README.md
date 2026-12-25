# Bullet First

An Obsidian plugin for people who think in outlines: when you create a new note and open it, its body starts with `- `, so you can type your first bullet right away.

## How it works

- Only notes that were just created (and opened within 5 seconds) are touched. Files that arrive through sync, and empty notes that already existed, are left alone.
- If another plugin writes front matter (an ID, a title, and so on) to the new note, Bullet First waits until those writes settle and puts the bullet below the front matter.
- The bullet is added only when the note body is still empty.

## Settings

- **Skip the template folder** (on by default): new notes in the folder set for core Templates or Templater stay empty.
- **Excluded folders**: one folder path per line. New notes in these folders and their subfolders stay empty.

## Install

This plugin is not in the community list. Install it with [BRAT](https://github.com/TfTHacker/obsidian42-brat): add `otakumesi/obsidian-bullet-first` as a beta plugin.

Or download `main.js` and `manifest.json` from the latest release into `<vault>/.obsidian/plugins/bullet-first/` and enable the plugin.

## License

MIT
