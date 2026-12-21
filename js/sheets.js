// @license magnet:?xt=urn:btih:1f739d935676111cfff4b4693e3816e664797050&dn=gpl-3.0.txt GPL-3.0
// What is known about a system beyond the catalogue (js/handlelink.js).
//
// SHEETS: one sheet per system, keyed by the system's id (its link's host,
// plus the path when there is one: the same id js/app.js makes). Every field
// is optional; what is missing shows as "Not recorded" and counts against the
// sheet's "n / m facts". A value is a string, or [value, small print], or
// [1-3, word] for how hard it is to install.
//   draft: true     the facts were not checked against the project's own site
//                   (its facts come from Wikipedia, the news or memory): the sheet says so.
//   checked         the month the sheet was last checked, YYYY-MM.
//   versions        go stale in weeks: `asof` and `src` say when and from
//                   where; `real: false` marks approximate ones. Each entry is
//                   [role, name, version, note?]; the role lines systems up
//                   when they are compared (VCAT in js/app.js).
//   pkg.cmds        [task, command, role?]; role (install, remove, find,
//                   update, undo) lines commands up when comparing.
//   pkg.sites       [label, url]: where its packages can be searched.
//
// PKG_SITES: the same package-site links for systems that have no sheet yet,
// keyed by the system's name in the catalogue. Checked 2026-12-20.

var SHEETS = {
  'bazzite.gg': {
      since: '2023',
      line: 'A Fedora Atomic image built for games: on a desktop PC, a handheld or a living-room box.',
      about: 'Bazzite comes with Steam, the graphics drivers and controller support already set up, so a fresh install plays games with no extra steps. The system is one image: an update replaces it whole, and the previous one stays on disk to boot back into. Apps come from Flathub; anything else goes in a Distrobox container or through Homebrew.',
      tree: ['Fedora Linux', 'Fedora Atomic', 'Universal Blue', 'Bazzite'],
      glance: {
        base: ['Fedora Atomic', 'through Universal Blue'],
        release: ['Follows Fedora', 'image updates in between'],
        packages: ['Flatpak', 'system: bootc / rpm-ostree'],
        desktop: ['KDE Plasma', 'GNOME also offered'],
        init: ['systemd'],
        immutable: ['Yes', 'an update can be undone'],
        level: [1, 'Beginner'],
        cost: ['Free', 'community project'],
      },
      good: ['Games on a PC with an AMD, Intel or NVIDIA card', 'Steam Deck and other handhelds', 'A console-style PC under the TV', 'Updates you can undo by booting the previous image'],
      bad: ['You install system packages often: layering is slow and discouraged', 'You need a kernel module the image does not carry', 'ARM or 32-bit hardware', 'Secure Boot needs a key enrolled on first boot'],
      defaults: { desktop: ['KDE Plasma', 'GNOME on its own image'], display: 'Wayland', init: 'systemd', shell: 'Bash', fs: 'Btrfs', boot: 'GRUB', audio: 'PipeWire', browser: 'Firefox (Flatpak)', store: 'Bazaar (Flathub)', terminal: 'Ptyxis', libc: 'glibc', secureboot: 'Yes, after enrolling a key' },
      pkg: {
        sites: [['Flathub', 'https://flathub.org/'], ['Fedora Packages', 'https://packages.fedoraproject.org/'], ['Homebrew', 'https://formulae.brew.sh/']],
        how: 'The system is an image you do not install packages into. Apps are Flatpaks; command-line tools come from Homebrew; anything else runs in a container.',
        format: 'Flatpak · OCI image (bootc) · RPM only as a layer',
        cmds: [['Install an app', 'flatpak install flathub <app>', 'install'], ['Remove an app', 'flatpak uninstall <app>', 'remove'], ['Find an app', 'flatpak search <name>', 'find'], ['Update everything', 'ujust update', 'update'], ['Install a command-line tool', 'brew install <name>'], ['Undo the last update', 'rpm-ostree rollback', 'undo'], ['Another distro’s packages', 'distrobox create -n box -i fedora:45'], ['Add to the system (last resort)', 'rpm-ostree install <name>']],
      },
      versions: {
        asof: 'Bazzite 45.20261217, 17 Dec 2026', src: 'its release notes and Fedora 45’s packages', real: true,
        system: [['kernel', 'Linux kernel', '7.3.9', 'ogc build'], ['libc', 'glibc', '2.44'], ['init', 'systemd', '262'], ['core', 'GNU coreutils', '9.11'], ['shell', 'Bash', '5.3'], ['boot', 'GRUB', '2.12'], ['fw', 'linux-firmware', '20261124'], ['fstools', 'btrfs-progs', '7.1']],
        graphics: [['mesa', 'Mesa', '26.3.2'], ['wayland', 'Wayland', '1.26.0'], ['audio', 'PipeWire', '1.6.12'], ['kde', 'KDE Plasma', '6.8.4'], ['gnome', 'GNOME', '51.2'], ['gamescope', 'Gamescope', '3.17']],
        tools: [['pkg', 'Flatpak', '1.18.6'], ['image', 'bootc', '1.17.1'], ['image2', 'rpm-ostree', '2026.3'], ['containers', 'Podman', '6.2.1'], ['distrobox', 'Distrobox', '1.8.2'], ['ssh', 'OpenSSH', '10.6'], ['tls', 'OpenSSL', '4.0.4'], ['curl', 'curl', '8.21.0'], ['git', 'Git', '2.56.1'], ['net', 'NetworkManager', '1.58.1'], ['browser', 'Firefox', '162']],
        langs: [['python', 'Python', '3.15.2', 'preinstalled'], ['cc', 'GCC', '16.2.1', 'in a container'], ['rust', 'Rust', '1.100.1', 'in a container'], ['go', 'Go', '1.27.5', 'in a container'], ['perl', 'Perl', '5.44.0', 'in a container'], ['lua', 'Lua', '5.5.1', 'in a container'], ['node', 'Node.js', '22.23', 'in a container']],
      },
      editions: ['Desktop · KDE Plasma', 'Desktop · GNOME', 'Deck / HTPC · Steam Gaming Mode', 'NVIDIA · drivers included'],
      get: { installer: 'Anaconda (graphical)' },
      project: { founder: 'Kyle Gospodnetich', by: 'Universal Blue contributors', origin: 'Community, worldwide', first: '2023', latest: ['45.20261217', '17 Dec 2026, on Fedora 45'], licence: ['Apache-2.0', 'the build; each package keeps its own'] },
      links: [['Site', 'https://bazzite.gg/'], ['Docs', 'https://docs.bazzite.gg/'], ['Source', 'https://github.com/ublue-os/bazzite'], ['Forum', 'https://universal-blue.discourse.group/']],
      related: [['Built from', ['Universal Blue', 'Fedora Linux']], ['Siblings', ['Bluefin', 'Aurora']], ['Same job', ['Nobara', 'ChimeraOS', 'SteamOS', 'CachyOS']]],
      checked: '2026-12', draft: true,
  },
  'chimera-linux.org': {
      statusNote: 'beta', since: '2021',
      line: 'An independent Linux built with LLVM and musl, with its core tools taken from FreeBSD.',
      about: 'Chimera is written from scratch, not forked. The kernel is Linux, but the everyday tools come from FreeBSD, the compiler is Clang and the C library is musl. It aims to be a simple, modern, general-purpose system that is easy to build from source. The project still calls it beta.',
      tree: ['Independent', 'Chimera Linux'],
      glance: {
        base: ['Independent', 'not a fork'],
        release: ['Rolling'],
        packages: ['apk', 'apk-tools, as in Alpine'],
        desktop: ['GNOME', 'KDE Plasma also offered'],
        init: ['dinit'],
        immutable: ['No'],
        level: [3, 'Advanced'],
        cost: ['Free', 'community project'],
      },
      good: ['Seeing a Linux that is not GNU underneath', 'POWER, RISC-V and ARM machines', 'Building the whole system from source (cports)'],
      bad: ['Software built only for glibc, such as Steam or NVIDIA’s driver', 'You want a graphical installer: it is done in a terminal', 'You need a system past beta'],
      defaults: { desktop: ['GNOME', 'KDE Plasma image too'], display: 'Wayland', init: 'dinit', shell: ['FreeBSD sh', 'Bash is not installed by default'], audio: 'PipeWire', browser: 'Firefox', libc: 'musl', userland: 'FreeBSD tools (chimerautils)', toolchain: 'LLVM / Clang', root: 'doas' },
      pkg: {
        sites: [['pkgs.chimera-linux.org', 'https://pkgs.chimera-linux.org/']],
        how: 'One package manager for everything: apk, the same tool Alpine uses, in its version 3. Packages are built from the cports tree.',
        format: '.apk · repositories: main, user',
        cmds: [['Install', 'doas apk add <name>', 'install'], ['Remove', 'doas apk del <name>', 'remove'], ['Find', 'apk search <name>', 'find'], ['Update everything', 'doas apk upgrade --available', 'update'], ['What is installed', 'apk info'], ['Build from source', './cbuild pkg main/<name>']],
      },
      versions: {
        asof: 'the rolling repository on 20 Dec 2026', src: 'pkgs.chimera-linux.org', real: true,
        system: [['kernel', 'Linux kernel', '7.3.9'], ['libc', 'musl', '1.2.6'], ['init', 'dinit', '0.23.0'], ['core', 'chimerautils (BSD)', '15.1.2'], ['shell', 'FreeBSD sh', '15.1.2', 'in chimerautils'], ['boot', 'GRUB', '2.12'], ['fstools', 'OpenZFS', '2.4.5']],
        graphics: [['mesa', 'Mesa', '26.3.2'], ['wayland', 'Wayland', '1.26.0'], ['audio', 'PipeWire', '1.6.12'], ['kde', 'KDE Plasma', '6.8.4'], ['gnome', 'GNOME', '51.1'], ['toolkit', 'GTK', '4.24.1'], ['toolkit2', 'Qt', '6.12.1']],
        tools: [['pkg', 'apk-tools', '3.0.12'], ['flatpak', 'Flatpak', '1.18.6'], ['containers', 'Podman', '6.2.1'], ['admin', 'opendoas', '6.8.2'], ['ssh', 'OpenSSH', '10.6p2'], ['curl', 'curl', '8.24.0'], ['git', 'Git', '2.56.1'], ['net', 'NetworkManager', '1.58.1'], ['browser', 'Firefox', '162.0.1']],
        langs: [['cc', 'LLVM / Clang', '23.1.7'], ['python', 'Python', '3.14.11'], ['rust', 'Rust', '1.100.1'], ['go', 'Go', '1.27.3'], ['perl', 'Perl', '5.44.0'], ['lua', 'Lua', '5.4.9'], ['node', 'Node.js', '26.15.1'], ['ruby', 'Ruby', '3.4.13']],
      },
      editions: ['Live · GNOME', 'Live · KDE Plasma', 'Base · console only'],
      get: { installer: 'By hand, from the live image', live: 'Yes' },
      project: { founder: 'q66', by: 'A community of contributors', first: '2021', latest: 'Rolling: no version numbers', licence: ['BSD-2-Clause', 'the project’s own code'] },
      links: [['Site', 'https://chimera-linux.org/'], ['Docs', 'https://chimera-linux.org/docs/'], ['Source', 'https://github.com/chimera-linux']],
      related: [['Same spirit', ['Void Linux', 'Alpine Linux']], ['Borrows from', ['FreeBSD']]],
      checked: '2026-12', draft: true,
  },
  'archiveos.org/antergos': {
      since: '2012', until: '2019',
      line: 'Arch Linux with a graphical installer and a ready desktop. It ended in 2019.',
      about: 'Antergos made Arch approachable: its installer, Cnchi, let you pick a desktop and then installed plain Arch packages plus a small repository of its own. It began in 2012 as Cinnarch and closed in May 2019, when its developers no longer had the time. Its community started EndeavourOS to carry on.',
      tree: ['Arch Linux', 'Antergos'],
      glance: {
        base: ['Arch Linux'],
        release: ['Rolling', 'while it lived'],
        packages: ['pacman', 'plus the AUR'],
        desktop: ['GNOME', 'six others in the installer'],
        init: ['systemd'],
        immutable: ['No'],
        cost: ['Free'],
      },
      good: ['Reading about how Arch became easy to install', 'A virtual machine, for the history'],
      bad: ['Any computer you rely on: no security updates since 2019', 'Its site is an archive, and the old mirrors are gone'],
      goodTitle: 'Still worth it for', badTitle: 'Do not use it for',
      defaults: { desktop: ['GNOME', 'six others in the installer'], init: 'systemd', shell: 'Bash', fs: 'ext4', boot: 'GRUB', audio: 'PulseAudio', store: 'Pamac', libc: 'glibc' },
      pkg: {
        sites: [['Arch packages', 'https://archlinux.org/packages/'], ['AUR', 'https://aur.archlinux.org/']],
        how: 'Arch’s pacman and Arch’s own repositories, plus a small Antergos repository. Pamac gave it a graphical front and reached the AUR.',
        format: '.pkg.tar.xz · repositories: Arch’s, antergos, AUR',
        cmds: [['Install', 'sudo pacman -S <name>', 'install'], ['Remove', 'sudo pacman -Rs <name>', 'remove'], ['Find', 'pacman -Ss <name>', 'find'], ['Update everything', 'sudo pacman -Syu', 'update']],
      },
      versions: {
        asof: 'its last image, April 2019', src: 'memory, approximate', real: false,
        system: [['kernel', 'Linux kernel', '5.0'], ['libc', 'glibc', '2.29'], ['init', 'systemd', '242'], ['core', 'GNU coreutils', '8.31'], ['shell', 'Bash', '5.0'], ['boot', 'GRUB', '2.02']],
        graphics: [['mesa', 'Mesa', '19.0'], ['xorg', 'X.Org server', '1.20'], ['audio', 'PulseAudio', '12.2'], ['gnome', 'GNOME', '3.32']],
        tools: [['pkg', 'pacman', '5.1'], ['ssh', 'OpenSSH', '8.0'], ['net', 'NetworkManager', '1.16']],
        langs: [['python', 'Python', '3.7'], ['cc', 'GCC', '8.3']],
      },
      editions: ['GNOME', 'Cinnamon', 'KDE Plasma', 'Xfce', 'MATE', 'Openbox', 'Deepin'],
      get: { installer: 'Cnchi (graphical)', live: 'Yes' },
      project: { founder: 'Alexandre Filgueira', by: 'A small volunteer team', origin: 'Galicia, Spain', first: '2012', latest: 'Last images: 2019' },
      links: [['Archive', 'https://archiveos.org/antergos/']],
      related: [['Carried on by', ['EndeavourOS']], ['Built from', ['Arch Linux']], ['Same job, alive', ['Manjaro', 'CachyOS', 'Garuda Linux']]],
      checked: '2026-12', draft: true,
  },
};

var PKG_SITES = {
  'Debian': [['packages.debian.org', 'https://packages.debian.org/']],
  'Ubuntu': [['packages.ubuntu.com', 'https://packages.ubuntu.com/']],
  'Devuan': [['pkginfo.devuan.org', 'https://pkginfo.devuan.org/']],
  'Kali Linux': [['pkg.kali.org', 'https://pkg.kali.org/']],
  'Trisquel': [['packages.trisquel.org', 'https://packages.trisquel.org/']],
  'Arch Linux': [['Arch packages', 'https://archlinux.org/packages/'], ['AUR', 'https://aur.archlinux.org/']],
  'Artix Linux': [['packages.artixlinux.org', 'https://packages.artixlinux.org/']],
  'CachyOS': [['packages.cachyos.org', 'https://packages.cachyos.org/']],
  'Fedora Linux': [['Fedora Packages', 'https://packages.fedoraproject.org/']],
  'ALT Linux': [['packages.altlinux.org', 'https://packages.altlinux.org/en/']],
  'Bluefin': [['Flathub', 'https://flathub.org/'], ['Homebrew', 'https://formulae.brew.sh/']],
  'Aurora': [['Flathub', 'https://flathub.org/'], ['Homebrew', 'https://formulae.brew.sh/']],
  'openSUSE': [['software.opensuse.org', 'https://software.opensuse.org/']],
  'Gentoo Linux': [['packages.gentoo.org', 'https://packages.gentoo.org/']],
  'Slackware': [['packages.slackware.com', 'https://packages.slackware.com/'], ['SlackBuilds', 'https://slackbuilds.org/']],
  'FreeBSD': [['FreshPorts', 'https://www.freshports.org/']],
  'OpenBSD': [['OpenPorts', 'https://openports.pl/']],
  'NetBSD': [['pkgsrc.se', 'https://pkgsrc.se/']],
  'MidnightBSD': [['mports', 'https://www.midnightbsd.org/mports/']],
  'Alpine Linux': [['pkgs.alpinelinux.org', 'https://pkgs.alpinelinux.org/packages']],
  'NixOS': [['search.nixos.org', 'https://search.nixos.org/packages']],
  'GNU Guix System': [['packages.guix.gnu.org', 'https://packages.guix.gnu.org/']],
  'Void Linux': [['voidlinux.org/packages', 'https://voidlinux.org/packages/']],
  'Solus': [['getsolus/packages', 'https://github.com/getsolus/packages']],
  'CRUX': [['Port browser', 'https://crux.nu/portdb/']],
  'AOSC OS': [['packages.aosc.io', 'https://packages.aosc.io/']],
  'Adélie Linux': [['pkg.adelielinux.org', 'https://pkg.adelielinux.org/']],
  'Nura': [['pkgs.nura.eco', 'https://pkgs.nura.eco/packages']],
  'T2 SDE': [['t2linux.com/packages', 'https://t2linux.com/packages/']],
  'OpenWrt': [['openwrt.org/packages', 'https://openwrt.org/packages/start']],
  'Haiku': [['HaikuDepot', 'https://depot.haiku-os.org/']],
};
// @license-end
