# **Find Me A Distro**

**[Find yours →](https://distro.carino.systems/)** — runs in your browser.

[Find Me A Distro](https://distro.moe), or **FMAD** for short, is a browsable list of Linux and BSD distributions and other open operating systems. Narrow it by family, by the chips a system runs on and by whether discontinued projects count; open a system to read its sheet, or let **Surprise me** pick one at random. Mark the ones you like as favourites, and compare up to three side by side. The filters, the open sheet and the comparison are kept in the link so any view can be shared; favourites stay in your browser. This is a fork from [Find Me a Linux Distro](https://github.com/KripC2160/findmealinuxdistro) by [KripC2160](https://github.com/KripC2160/).

![randomdistrofaviconbig](https://raw.githubusercontent.com/MiguelCarino/Depot/refs/heads/main/NonFree/ICO/distromoe.png)

These distributions may include familiar options, remixes, country exclusives, and more. FMAD is seeking additional distributions, so if you have suggestions, please submit them in the [issues](https://github.com/MiguelCarino/findmeadistro/issues). Currently, the focus is on Linux distributions primarily for x86_64 workstations, though server images and other architectures may be included. Feedback is welcome.

## Dependencies per platform

Use: any current browser on Linux, macOS or Windows, nothing to install. To run a copy locally,
serve this folder with `python3 -m http.server` and open http://localhost:8000/.

Rebuilding the icons (`tools/build_icons.sh`, below) needs a POSIX shell, Node, Python 3 with
Pillow and `rsvg-convert`, on Linux or macOS. Not run on Windows: the script is `sh`.

```
# Fedora (on an Atomic desktop, inside a toolbox)
sudo dnf install nodejs python3-pillow librsvg2-tools
```

```
# Debian / Ubuntu
sudo apt install nodejs python3-pil librsvg2-bin
```

```
# macOS, Homebrew only
brew install node python pillow librsvg
```

## The data

- `js/handlelink.js` is the catalogue: every system's link, name, chips and family.
- `js/sheets.js` holds what is known beyond that. `SHEETS` has one sheet per system (what it is, its defaults, the package commands to know, versions, the project and its founder); `PKG_SITES` links to where a system's packages can be searched. The fields are described at the top of the file.
- `data/sheets.json` holds the sheets for every other system, researched in December 2026 from each project's own site, Wikipedia and the news. `tools/build_sheets.py` turns it into `js/sheets-more.js`; a sheet in `js/sheets.js` wins over one there. Edit the JSON, never the generated file.
- A sheet marked `draft: true` was not checked against the project's own site (its facts come from Wikipedia, the news or memory) and says so on the page until someone checks it.
- Versions go stale within weeks, so each sheet records when and from where they were read. A sheet with `"repo"` (a [Repology](https://repology.org/) repository, such as `debian_13`) gets its versions from there: `python3 tools/build_sheets.py --fetch` reads them again (about two minutes, one request a second) and rebuilds.

## Distro icons

The list and the sheets show each distro's own icon from `img/d/`, taken from its official site, and fall back to the family icon. `tools/build_icons.sh` rebuilds them and `js/icons.js`; look the set over afterwards and add any icon that is a host's or theme's default to `tools/icon-skip.txt`. The icons are the projects' own marks, shown only to identify them.

## Licensing

**GNU General Public License v3.0** — see [LICENSE](LICENSE).

This is a **fork**, not original work. The upstream project is
[Find Me A Linux Distro](https://github.com/KripC2160/findmealinuxdistro) by
[KripC2160](https://github.com/KripC2160/), and it is GPL-3.0. That licence
carries forward to this fork: the copyright in the inherited code stays with the
upstream authors, and changes made here are contributed back under the same
terms. No separate Carino copyright is asserted over it.

Unlike the rest of the [carino.systems](https://carino.systems/) fleet, this
repository is therefore **not** available for relicensing or for a commercial
exception — that is not mine to grant.

**Not mine either.** The fonts below are third-party works under their own
licences, which the GPL above does not displace.

| Path | What it is | Licence | Notice |
| --- | --- | --- | --- |
| [`fonts/`](fonts/) | IBM Plex Sans, IBM Plex Mono, Red Hat Display (the shared Carino fonts) | SIL OFL 1.1 | [`fonts/OFL.txt`](fonts/OFL.txt) |
