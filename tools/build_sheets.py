#!/usr/bin/env python3
"""Build js/sheets-more.js from data/sheets.json, adding package versions from Repology.

data/sheets.json holds one sheet per system, keyed by the system's id (see js/sheets.js
for the fields). A sheet with "repo" (a Repology repository name, e.g. "debian_13") and
no "versions" of its own gets them from that repository.

    python3 tools/build_sheets.py --fetch   # download the Repology data again (about 2 minutes)
    python3 tools/build_sheets.py           # rebuild js/sheets-more.js from what is downloaded

Repology (https://repology.org/) is a free, open-source service; its API asks for at most
one request a second, which --fetch keeps to.
"""
import json, os, re, sys, time, urllib.request
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data', 'sheets.json')
CACHE = os.path.join(ROOT, 'data', 'repology')
OUT = os.path.join(ROOT, 'js', 'sheets-more.js')

# [group, role, Repology project, name shown]
ROWS = [
    ('system', 'kernel', 'linux', 'Linux kernel'),
    ('system', 'libc', 'glibc', 'glibc'), ('system', 'libc', 'musl', 'musl'),
    ('system', 'init', 'systemd', 'systemd'), ('system', 'init', 'openrc', 'OpenRC'), ('system', 'init', 'runit', 'runit'),
    ('system', 'core', 'coreutils', 'GNU coreutils'), ('system', 'core', 'busybox', 'BusyBox'),
    ('system', 'shell', 'bash', 'Bash'), ('system', 'boot', 'grub', 'GRUB'),
    ('system', 'fw', 'linux-firmware', 'linux-firmware'), ('system', 'fstools', 'btrfs-progs', 'btrfs-progs'),
    ('graphics', 'mesa', 'mesa', 'Mesa'), ('graphics', 'wayland', 'wayland', 'Wayland'),
    ('graphics', 'xorg', 'xorg-server', 'X.Org server'), ('graphics', 'audio', 'pipewire', 'PipeWire'),
    ('graphics', 'kde', 'plasma-desktop', 'KDE Plasma'), ('graphics', 'gnome', 'gnome-shell', 'GNOME'),
    ('graphics', 'toolkit', 'gtk', 'GTK'), ('graphics', 'toolkit2', 'qt', 'Qt'),
    ('tools', 'pkg', None, None), ('tools', 'flatpak', 'flatpak', 'Flatpak'),
    ('tools', 'containers', 'podman', 'Podman'), ('tools', 'admin', 'sudo', 'sudo'),
    ('tools', 'ssh', 'openssh', 'OpenSSH'), ('tools', 'tls', 'openssl', 'OpenSSL'),
    ('tools', 'curl', 'curl', 'curl'), ('tools', 'git', 'git', 'Git'),
    ('tools', 'net', 'networkmanager', 'NetworkManager'), ('tools', 'browser', 'firefox', 'Firefox'),
    ('langs', 'cc', 'gcc', 'GCC'), ('langs', 'cc', 'llvm', 'LLVM / Clang'),
    ('langs', 'python', 'python', 'Python'), ('langs', 'rust', 'rust', 'Rust'), ('langs', 'go', 'go', 'Go'),
    ('langs', 'perl', 'perl', 'Perl'), ('langs', 'lua', 'lua', 'Lua'),
    ('langs', 'node', 'nodejs', 'Node.js'), ('langs', 'ruby', 'ruby', 'Ruby'),
]
PKG_TOOLS = [('dpkg', 'dpkg'), ('apt', 'APT'), ('pacman-package-manager', 'pacman'), ('dnf5', 'DNF5'),
             ('rpm', 'RPM'), ('zypper', 'zypper'), ('portage', 'Portage'), ('xbps', 'XBPS'),
             ('apk-tools', 'apk-tools'), ('nix', 'Nix')]
# Which package tool a sheet means, from the words in its glance.packages and pkg.format.
PKG_WORDS = [(r'\bapt\b|\.deb', 'apt', 'APT'), (r'pacman|\.pkg\.tar', 'pacman-package-manager', 'pacman'),
             (r'\bdnf', 'dnf5', 'DNF5'), (r'zypper', 'zypper', 'zypper'), (r'emerge|portage', 'portage', 'Portage'),
             (r'xbps', 'xbps', 'XBPS'), (r'\bapk\b|\.apk', 'apk-tools', 'apk-tools'), (r'\bnix\b', 'nix', 'Nix'),
             (r'\.rpm|\brpm\b', 'rpm', 'RPM')]
PROJECTS = sorted({r[2] for r in ROWS if r[2]} | {p for p, _ in PKG_TOOLS})
# Repositories of systems that are not Linux: no kernel, libc, init or firmware rows.
NOT_LINUX = re.compile(r'^(freebsd|openbsd|netbsd|dragonfly|pkgsrc|openindiana|reactos|serenityos|haiku|os4depot|termux|macports|homebrew|ravenports)')
# Repositories that list installers of other programs, not the system's own packages.
NO_AUTO = {'reactos', 'os4depot', 'scoop', 'chromebrew', 'wikidata', 'vcpkg', 'spack'}
SKIP_STATUS = {'incorrect', 'ignored', 'noscheme', 'untrusted'}


def fetch():
    os.makedirs(CACHE, exist_ok=True)
    for p in PROJECTS:
        req = urllib.request.Request('https://repology.org/api/v1/project/' + p,
                                     headers={'User-Agent': 'findmeadistro-sheets/1.0'})
        body = urllib.request.urlopen(req, timeout=60).read()
        with open(os.path.join(CACHE, p + '.json'), 'wb') as f:
            f.write(body)
        print(p, len(json.loads(body)), flush=True)
        time.sleep(1.5)
    with open(os.path.join(CACHE, 'FETCHED'), 'w') as f:
        f.write(date.today().isoformat() + '\n')


def vkey(v):
    return [(0, int(x)) if x.isdigit() else (1, x) for x in re.findall(r'\d+|[a-z]+', v.lower())]


# The package each project is usually built from; when a repository has it, its other
# packages (developer editions, cross compilers, docs) are ignored.
MAIN = {'linux': {'linux', 'kernel', 'gentoo-sources', 'linux-lts'}, 'python': set(), 'qt': {'qtbase', 'qt6-base', 'qt6-qtbase', 'qtbase6', 'qt6'},
        'gtk': {'gtk4', 'gtk', 'gtk+4', 'gtk4.0'}, 'llvm': {'llvm', 'clang'}, 'nodejs': {'nodejs', 'node'}, 'go': {'go', 'golang'},
        'gnome-shell': {'gnome-shell'}, 'plasma-desktop': {'plasma-desktop'}, 'xorg-server': {'xorg-server', 'xserver-xorg-core'},
        'pacman-package-manager': {'pacman'}, 'grub': {'grub', 'grub2'}}


def clean(v):
    """1.9.17_p2 -> 1.9.17p2, 7.3.9.arch1 -> 7.3.9, 3.2.2ubuntu0.1 -> 3.2.2; None for things like 1snap1."""
    if 'snap' in v or '9999' in v or re.search(r'p\d{8}', v) or re.search(r'\.9\d\.9\d\d', v) or re.search(r'\.r\d+\.g[0-9a-f]+', v):
        return None
    m = re.match(r'\d+(?:\.\d+)+(?:_?p\d+)?', v) or re.match(r'\d{8}', v)
    return m.group(0).replace('_p', 'p') if m else None


def load():
    by = {}
    for p in PROJECTS:
        path = os.path.join(CACHE, p + '.json')
        if not os.path.exists(path):
            continue
        main = MAIN.get(p, {p})
        per = {}
        for e in json.load(open(path)):
            v = clean(e['version'])
            if not v:
                continue
            name = (e.get('srcname') or e.get('binname') or '').split('/')[-1].lower()
            is_main = name in main
            if e.get('status') in SKIP_STATUS and not is_main:
                continue
            # rank: main package first, then stable before development builds, then the newest
            rank = (is_main, e.get('status') != 'devel', vkey(v))
            cur = per.get(e['repo'])
            if cur is None or rank > cur[0]:
                per[e['repo']] = (rank, v)
        by[p] = {r: v for r, (rank, v) in per.items()}
    return by


def text(v):
    return ' '.join(v) if isinstance(v, list) else str(v or '')


def versions(sheet, repo, by, fetched):
    d = sheet.get('defaults', {})
    libc = 'musl' if 'musl' in text(d.get('libc')).lower() else 'glibc'
    init = text(d.get('init')).lower()
    init = next((x for x in ('openrc', 'runit') if x in init), 'systemd' if ('systemd' in init or not init) else None)
    core = 'busybox' if 'busybox' in text(d.get('userland')).lower() else 'coreutils'
    linux = not NOT_LINUX.match(repo)
    out = {'system': [], 'graphics': [], 'tools': [], 'langs': []}
    seen = set()
    for group, role, proj, name in ROWS:
        if role in seen:
            continue
        if role == 'pkg':
            pk = text(sheet.get('glance', {}).get('packages')).lower() + ' ' + text(sheet.get('pkg', {}).get('format')).lower()
            for word, p, n in PKG_WORDS:
                v = by.get(p, {}).get(repo)
                if re.search(word, pk) and v:
                    out[group].append([role, n, v]); seen.add(role); break
            continue
        if role == 'libc' and proj != libc or role == 'init' and proj != init or role == 'core' and proj != core:
            continue
        if not linux and group == 'system':  # its base system is not in these repositories
            continue
        v = by.get(proj, {}).get(repo)
        if v:
            out[group].append([role, name, v]); seen.add(role)
    if not any(out.values()):
        return None
    note = sheet.get('repoNote')
    out = {k: v for k, v in out.items() if v}
    out.update({
        'asof': 'the ' + repo + ' repository on ' + fetched + (' (' + note + ')' if note else ''),
        'src': 'Repology: the newest version each package has there; not all are installed by default',
        'real': True,
    })
    return out


def main():
    if '--fetch' in sys.argv:
        fetch()
    try:
        fetched = open(os.path.join(CACHE, 'FETCHED')).read().strip()
    except OSError:
        fetched = 'an unknown date'
    by = load()
    sheets = json.load(open(DATA, encoding='utf-8'))
    n = 0
    for sid, s in sheets.items():
        repo = s.get('repo')
        if repo and repo not in NO_AUTO and not s.get('versions'):
            v = versions(s, repo, by, fetched)
            if v:
                s = dict(s, versions=v); n += 1
        sheets[sid] = {k: v for k, v in s.items() if k not in ('repo', 'repoNote')}
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// @license magnet:?xt=urn:btih:1f739d935676111cfff4b4693e3816e664797050&dn=gpl-3.0.txt GPL-3.0\n')
        f.write('// Generated by tools/build_sheets.py from data/sheets.json; edit that file, not this one.\n')
        f.write('// Adds to SHEETS (js/sheets.js); a sheet written there by hand wins.\n')
        f.write('(function (more) {\n  for (var id in more) if (!(id in SHEETS)) SHEETS[id] = more[id];\n})(')
        json.dump(sheets, f, ensure_ascii=False, separators=(',', ':'))
        f.write(');\n// @license-end\n')
    print(len(sheets), 'sheets,', n, 'with versions from Repology ->', os.path.relpath(OUT, ROOT))


if __name__ == '__main__':
    main()
