// Find Me a Distro: a list of Linux, BSD and other open operating systems, a
// sheet for each one, favourites, and a side-by-side comparison of up to three.
//
// The catalogue is js/handlelink.js (`links.regular` / `links.eol`, keyed 1-9
// by family, each entry { url, name, cpu?, tier? }). What is known beyond that
// is in js/sheets.js: SHEETS (one sheet per system, by id) and PKG_SITES (where
// a system's packages can be searched, by name). A system with no sheet shows
// what the catalogue holds and says what is still to write.
//
// The filters, the open sheet and the comparison live in the URL hash, so any
// view can be shared: #fam=debian,arch&eol=on&cpu=arm&d=linuxmint.com, or
// #c=bazzite.gg,voidlinux.org (defaults are left out; old #pick=… and
// #family=… links still open). Favourites and recently opened systems are this
// browser's own (localStorage). Nothing is sent anywhere.

(function () {
    'use strict';

    const FAMILIES = {
        debian:    { n: 2, name: 'Debian',    icon: 'img/debian.ico' },
        arch:      { n: 3, name: 'Arch',      icon: 'img/arch.png' },
        fedora:    { n: 5, name: 'Fedora',    icon: 'img/fedora.ico' },
        suse:      { n: 6, name: 'SUSE',      icon: 'img/opensuse.png' },
        gentoo:    { n: 4, name: 'Gentoo',    icon: 'img/gentoo.ico' },
        slackware: { n: 7, name: 'Slackware', icon: 'img/slackware.png' },
        bsd:       { n: 8, name: 'BSD',       icon: 'img/freebsd.ico' },
        other:     { n: 9, name: 'Other',     icon: 'img/void.png' },
    };
    const FAM_KEYS = Object.keys(FAMILIES);
    const CPUS = { x64: '64-bit PC', x86: '32-bit PC', arm: 'ARM', riscv: 'RISC-V', ppc: 'PowerPC', retro: 'Retro chips' };
    const CPU_KEYS = Object.keys(CPUS);
    const EOL = ['off', 'on', 'only'];
    // More ways to narrow the pool, read from each system's sheet: [state key, label, [value, label]…].
    const MORE = [
        ['rel', 'Releases', [['any', 'Any'], ['rolling', 'Rolling'], ['fixed', 'Fixed']]],
        ['imm', 'Read-only system', [['any', 'Any'], ['yes', 'Yes'], ['no', 'No']]],
        ['lvl', 'To install', [['any', 'Any'], ['1', 'Beginner'], ['2', 'Intermediate'], ['3', 'Advanced']]],
    ];
    const CMP_MAX = 3;
    const RECENT_MAX = 30;
    const STORE = { fav: 'fmad-favourites', recent: 'fmad-recent' };
    const ISSUES = 'https://github.com/MiguelCarino/findmeadistro/issues';

    // The rows of a sheet: [key in the sheet, label].
    const GLANCE = [['base', 'Based on'], ['release', 'Releases'], ['packages', 'Packages'], ['desktop', 'Desktop'], ['init', 'Init'], ['immutable', 'Read-only system'], ['level', 'To install'], ['cost', 'Cost']];
    const DEFAULTS = [['desktop', 'Desktop'], ['display', 'Display'], ['init', 'Init'], ['shell', 'Shell'], ['root', 'Admin command'], ['fs', 'File system'], ['boot', 'Boot loader'], ['audio', 'Sound'], ['browser', 'Browser'], ['store', 'App store'], ['terminal', 'Terminal'], ['libc', 'C library'], ['userland', 'Core tools'], ['toolchain', 'Compiler'], ['secureboot', 'Secure Boot']];
    const GET = [['installer', 'Installer'], ['live', 'Live session'], ['size', 'Download'], ['ram', 'Memory'], ['disk', 'Disk']];
    const PROJECT = [['founder', 'Founded by'], ['by', 'Made by'], ['origin', 'From'], ['first', 'First release'], ['latest', 'Latest'], ['licence', 'Licence']];
    const VGROUPS = [['system', 'System'], ['graphics', 'Graphics and sound'], ['tools', 'Tools'], ['langs', 'Languages']];
    // What a version row is called when systems are compared; each system's own name for it goes in the cell.
    const VCAT = {
        kernel: 'Kernel', libc: 'C library', init: 'Init', core: 'Core utilities', shell: 'Shell', boot: 'Boot loader', fw: 'Firmware', fstools: 'File system tools',
        mesa: 'Mesa', wayland: 'Wayland', xorg: 'X server', audio: 'Sound server', kde: 'KDE Plasma', gnome: 'GNOME', gamescope: 'Gamescope', toolkit: 'GTK', toolkit2: 'Qt',
        pkg: 'Package manager', flatpak: 'Flatpak', image: 'Image tool', image2: 'Image tool (older)', containers: 'Containers', distrobox: 'Distrobox', admin: 'Admin command',
        ssh: 'SSH', tls: 'TLS library', curl: 'curl', git: 'Git', net: 'Network', browser: 'Browser',
        cc: 'C compiler', python: 'Python', rust: 'Rust', go: 'Go', perl: 'Perl', lua: 'Lua', node: 'Node.js', ruby: 'Ruby',
    };
    const PKGROWS = [['install', 'Install'], ['remove', 'Remove'], ['find', 'Find'], ['update', 'Update everything'], ['undo', 'Undo an update']];

    const tr = (key) => (typeof window.t === 'function' ? window.t(key) : key);
    const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
    const $ = (id) => document.getElementById(id);
    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }
    function btn(cls, text) { const b = el('button', cls, text); b.type = 'button'; return b; }

    // A readable id for a link: host without www, plus the path when there is one.
    function slug(url) {
        try {
            const u = new URL(url);
            const path = u.pathname.replace(/\/(index\.(html?|php))?$/i, '').replace(/\/+$/, '');
            return u.hostname.replace(/^www\./, '') + path;
        } catch (e) {
            return url;
        }
    }

    // A system's own icon (img/d/<key>.webp, from tools/build_icons.sh), else its family's.
    const OWN_ICONS = new Set(typeof DISTRO_ICONS !== 'undefined' ? DISTRO_ICONS : []);
    const iconKey = (id) => id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const ALL_SHEETS = typeof SHEETS !== 'undefined' ? SHEETS : {};
    const ALL_PKG_SITES = typeof PKG_SITES !== 'undefined' ? PKG_SITES : {};

    // The whole catalogue, once. A system listed twice (live and discontinued) keeps its live entry.
    const CATALOG = [];
    const BY_ID = new Map();
    const BY_NAME = new Map();
    ['regular', 'eol'].forEach((list) => FAM_KEYS.forEach((fam) => {
        (links[list][FAMILIES[fam].n] || []).forEach((e) => {
            const url = typeof e === 'string' ? e : e.url;
            const id = slug(url);
            if (BY_ID.has(id)) return;
            const item = {
                id, url, name: e.name || id, family: fam, eol: list === 'eol',
                cpu: (e.cpu || 'x64').split(/\s+/), known: e.tier === 'common', ownIcon: OWN_ICONS.has(iconKey(id)),
                icon: OWN_ICONS.has(iconKey(id)) ? 'img/d/' + iconKey(id) + '.webp' : FAMILIES[fam].icon,
            };
            item.sheet = ALL_SHEETS[id] || {};
            item.pkgSites = (item.sheet.pkg && item.sheet.pkg.sites) || ALL_PKG_SITES[item.name] || null;
            // what the extra filters read, once
            const g = item.sheet.glance || {};
            const word = (v) => String(Array.isArray(v) ? v[0] : v || '').toLowerCase();
            const rel = word(g.release), imm = word(g.immutable);
            item.rel = !rel ? '' : rel.includes('roll') ? 'rolling' : 'fixed';
            item.imm = /^(yes|atomic|mostly)/.test(imm) ? 'yes' : /^no/.test(imm) ? 'no' : '';
            item.lvl = Array.isArray(g.level) ? String(g.level[0]) : '';
            item.ai = !!item.sheet.ai;
            item.aiMade = !!item.sheet.aiMade;
            CATALOG.push(item);
            BY_ID.set(id, item);
            if (!BY_NAME.has(item.name)) BY_NAME.set(item.name, item);
        });
    }));
    CATALOG.sort((a, b) => a.name.localeCompare(b.name));
    const hasSheet = (i) => !!ALL_SHEETS[i.id];
    const famName = (i) => tr(FAMILIES[i.family].name);

    // ---------- state ----------
    const defaults = () => ({ fams: new Set(FAM_KEYS), cpus: new Set(CPU_KEYS), eol: 'off', rel: 'any', imm: 'any', lvl: 'any', ai: false, aiMade: false });
    const state = Object.assign(defaults(), { tab: 'all', find: '', cur: null, cmp: [], view: 'sheet', diffOnly: false });

    function load(key) {
        try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
    }
    function save(key, arr) {
        try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) { /* private window: it lasts this visit */ }
    }
    let favs = new Set(load(STORE.fav).filter((id) => BY_ID.has(id)));
    let recent = load(STORE.recent).filter((id) => BY_ID.has(id));

    const matchEol = (i) => (state.eol === 'off' ? !i.eol : state.eol === 'only' ? i.eol : true);
    // Every filter but `skip` (so a family tile can count what it would add).
    const passes = (i, skip) => (skip === 'fam' || state.fams.has(i.family)) && matchEol(i)
        && (skip === 'cpu' || i.cpu.some((c) => state.cpus.has(c)))
        && MORE.every(([k]) => state[k] === 'any' || i[k] === state[k]) && (!state.ai || i.ai) && (!state.aiMade || i.aiMade);
    const inFilters = (i) => passes(i);
    function shown() {
        const base = state.tab === 'fav' ? CATALOG.filter((i) => favs.has(i.id))      // favourites ignore the filters
            : state.tab === 'recent' ? recent.map((id) => BY_ID.get(id))
            : CATALOG.filter(inFilters);
        const q = state.find.trim().toLowerCase();
        if (!q) return base;
        // a name typed in All looks through every system, whatever the filters
        const hits = (state.tab === 'all' ? CATALOG : base).filter((i) => i.name.toLowerCase().includes(q));
        if (state.tab === 'recent') return hits;
        // names that start with what was typed come first
        return hits.filter((i) => i.name.toLowerCase().startsWith(q)).concat(hits.filter((i) => !i.name.toLowerCase().startsWith(q)));
    }

    function readHash() {
        const p = new URLSearchParams(location.hash.slice(1));
        const d = defaults();
        const list = (v, keys) => new Set((v || '').split(',').filter((k) => keys.includes(k)));
        if (p.has('fam')) d.fams = p.get('fam') === 'none' ? new Set() : list(p.get('fam'), FAM_KEYS);
        else if (FAM_KEYS.includes(p.get('family'))) d.fams = new Set([p.get('family')]);   // old links
        if (p.has('cpu')) d.cpus = list(p.get('cpu'), CPU_KEYS);
        if (EOL.includes(p.get('eol'))) d.eol = p.get('eol');
        MORE.forEach(([k, , opts]) => { if (opts.some((o) => o[0] === p.get(k))) d[k] = p.get(k); });
        d.ai = p.get('ai') === '1';
        d.aiMade = p.get('aimade') === '1';
        Object.assign(state, d);
        state.cur = BY_ID.get(p.get('d') || p.get('pick') || '') || null;                   // pick: old links
        state.cmp = (p.get('c') || '').split(',').map((id) => BY_ID.get(id)).filter(Boolean).slice(0, CMP_MAX);
        state.view = state.cmp.length >= 2 && !p.has('d') ? 'compare' : 'sheet';
    }
    function writeHash() {
        const p = new URLSearchParams();
        if (state.fams.size !== FAM_KEYS.length) p.set('fam', state.fams.size ? FAM_KEYS.filter((k) => state.fams.has(k)).join(',') : 'none');
        if (state.eol !== 'off') p.set('eol', state.eol);
        MORE.forEach(([k]) => { if (state[k] !== 'any') p.set(k, state[k]); });
        if (state.ai) p.set('ai', '1');
        if (state.aiMade) p.set('aimade', '1');
        if (state.cpus.size !== CPU_KEYS.length) p.set('cpu', CPU_KEYS.filter((k) => state.cpus.has(k)).join(','));
        if (state.cmp.length) p.set('c', state.cmp.map((i) => i.id).join(','));
        if (state.view === 'sheet' && state.cur) p.set('d', state.cur.id);
        const h = p.toString().replace(/%2F/gi, '/').replace(/%2C/gi, ',').replace(/%3A/gi, ':');
        history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
    }

    // ---------- copy on click ----------
    // The clipboard API where the page may use it, the old select-and-copy
    // otherwise. If neither works the text is left selected for Ctrl+C.
    let toastTimer = 0;
    function toast(msg, ok) {
        const t = $('toast');
        t.textContent = msg;
        t.className = 'toast ' + (ok ? 'ok' : 'err') + ' show';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
    }
    function copy(text, node, okMsg) {
        const done = (ok) => {
            toast(ok ? (okMsg || fill(tr('Copied: {text}'), { text })) : tr('Could not copy by itself: the text is selected, press Ctrl+C.'), ok);
            if (!node || !node.isConnected) return;
            if (ok) {
                node.classList.add('copied');
                setTimeout(() => node.classList.remove('copied'), 1400);
            } else {
                const code = node.querySelector('code');
                if (!code) return;
                const r = document.createRange();
                r.selectNodeContents(code);
                const sel = getSelection();
                sel.removeAllRanges();
                sel.addRange(r);
            }
        };
        const old = () => {
            const ta = el('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
            document.body.appendChild(ta);
            ta.select();
            let ok = false;
            try { ok = document.execCommand('copy'); } catch (e) { /* not allowed here */ }
            ta.remove();
            done(ok);
        };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => done(true), old);
        else old();
    }
    function cmdBtn(text) {
        const b = btn('cmd');
        b.setAttribute('aria-label', fill(tr('Copy the command: {text}'), { text }));
        b.appendChild(el('code', '', text));
        b.appendChild(el('span', 'cmd-copy', tr('Copy')));
        b.addEventListener('click', () => copy(text, b));
        return b;
    }

    // ---------- favourites and compare: the two toggles a system carries ----------
    function favBtn(item, big) {
        const on = favs.has(item.id);
        const b = btn('fav' + (big ? ' big' : ''), big ? (on ? '★ ' + tr('Favourite') : '☆ ' + tr('Add to favourites')) : (on ? '★' : '☆'));
        b.setAttribute('aria-pressed', String(on));
        b.title = tr(on ? 'Remove from favourites' : 'Add to favourites');
        b.setAttribute('aria-label', b.title + ': ' + item.name);
        b.addEventListener('click', (ev) => { ev.stopPropagation(); toggleFav(item); });
        return b;
    }
    function toggleFav(item) {
        if (favs.has(item.id)) favs.delete(item.id); else favs.add(item.id);
        save(STORE.fav, [...favs]);
        paint();
    }
    function cmpBtn(item, big) {
        const on = state.cmp.includes(item);
        const full = !on && state.cmp.length >= CMP_MAX;
        const b = btn('cmpb' + (big ? ' big' : ''), big ? '⇄ ' + tr(on ? 'In comparison' : 'Compare') : '⇄');
        b.setAttribute('aria-pressed', String(on));
        b.disabled = full;
        b.title = tr(full ? 'Three at most: take one out first' : on ? 'Take out of the comparison' : 'Add to the comparison');
        b.setAttribute('aria-label', b.title + ': ' + item.name);
        b.addEventListener('click', (ev) => { ev.stopPropagation(); toggleCmp(item); });
        return b;
    }
    function toggleCmp(item) {
        const i = state.cmp.indexOf(item);
        if (i >= 0) state.cmp.splice(i, 1);
        else if (state.cmp.length < CMP_MAX) state.cmp.push(item);
        else { toast(tr('Three at most: take one out first'), false); return; }
        if (state.view === 'compare' && state.cmp.length < 2) state.view = 'sheet';
        paint();
    }

    // ---------- filters ----------
    function renderFilters() {
        const fg = $('famGrid');
        fg.textContent = '';
        FAM_KEYS.forEach((k) => {
            const b = btn('fam');
            b.setAttribute('aria-pressed', String(state.fams.has(k)));
            const im = el('img'); im.src = k === 'other' && otherIcon ? otherIcon : FAMILIES[k].icon; im.alt = ''; im.width = 22; im.height = 22;
            if (k === 'other') { im.id = 'otherIcon'; im.classList.toggle('own', !!otherIcon); }
            b.appendChild(im);
            b.appendChild(el('span', 'fam-name', tr(FAMILIES[k].name)));
            b.appendChild(el('span', 'fam-n', String(CATALOG.filter((i) => i.family === k && passes(i, 'fam')).length)));
            b.addEventListener('click', () => { if (state.fams.has(k)) state.fams.delete(k); else state.fams.add(k); paint(); });
            fg.appendChild(b);
        });
        const cr = $('cpuRow');
        cr.textContent = '';
        CPU_KEYS.forEach((k) => {
            const b = btn('pchip', tr(CPUS[k]));
            b.setAttribute('aria-pressed', String(state.cpus.has(k)));
            const n = CATALOG.filter((i) => passes(i, 'cpu') && i.cpu.includes(k)).length;
            b.classList.toggle('empty', n === 0);
            b.title = fill(tr(n === 1 ? '{n} system' : '{n} systems'), { n });
            b.addEventListener('click', () => { if (state.cpus.has(k)) state.cpus.delete(k); else state.cpus.add(k); paint(); });
            cr.appendChild(b);
        });
        document.querySelectorAll('#eolSeg .seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.eol === state.eol)));
        const mr = $('moreRow');
        mr.textContent = '';
        MORE.forEach(([k, label, opts]) => {
            const sec = el('div', 'more-f');
            sec.appendChild(el('span', 'more-l', tr(label)));
            const seg = el('div', 'seg seg-sm');
            seg.style.gridTemplateColumns = 'repeat(' + opts.length + ', auto)';
            seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', tr(label));
            opts.forEach(([v, l]) => {
                const b = btn('seg-btn', tr(l));
                b.setAttribute('aria-pressed', String(state[k] === v));
                b.addEventListener('click', () => { state[k] = v; paint(); });
                seg.appendChild(b);
            });
            sec.appendChild(seg);
            mr.appendChild(sec);
        });
        // Two AI chips: systems that ship AI, and systems that were made with it.
        const chips = el('div', 'ai-chips');
        [['ai', 'AI built in', 'Systems that ship an AI assistant or local models'],
         ['aiMade', 'Made with AI', 'Systems whose code is largely written with AI coding tools, by their own account']].forEach(([k, label, title]) => {
            const n = CATALOG.filter((i) => i[k] && passes(Object.assign({}, i, { ai: true, aiMade: true }))).length;
            const b = btn('pchip', tr(label) + ' · ' + n);
            b.setAttribute('aria-pressed', String(state[k]));
            b.title = tr(title);
            b.classList.toggle('empty', n === 0 && !state[k]);
            b.addEventListener('click', () => { state[k] = !state[k]; paint(); });
            chips.appendChild(b);
        });
        mr.appendChild(chips);
        $('famAll').textContent = tr(state.fams.size === FAM_KEYS.length ? 'None' : 'All');
        $('cpuAll').textContent = tr(state.cpus.size === CPU_KEYS.length ? 'None' : 'All');
        const n = CATALOG.filter(inFilters).length;
        $('poolN').textContent = n;
        $('poolOf').textContent = fill(tr('of {n} systems'), { n: CATALOG.length });
        $('nAll').textContent = n;
        $('randomBtn').disabled = n === 0;
        $('againBtn').disabled = n === 0;
    }

    // ---------- list ----------
    function renderTray() {
        const tray = $('tray');
        tray.textContent = '';
        tray.hidden = state.cmp.length === 0;
        if (tray.hidden) return;
        const chips = el('div', 'tray-chips');
        state.cmp.forEach((i) => {
            const c = btn('tray-chip', i.name + ' ×');
            c.title = tr('Take out of the comparison');
            c.addEventListener('click', () => toggleCmp(i));
            chips.appendChild(c);
        });
        tray.appendChild(chips);
        const comparing = state.view === 'compare';
        const go = btn('btn' + (comparing ? '' : ' btn-primary'),
            state.cmp.length < 2 ? tr('Pick one more') : comparing ? tr('Back to the sheet') : fill(tr('Compare {n}'), { n: state.cmp.length }));
        go.id = 'cmpGo';
        go.disabled = state.cmp.length < 2;
        go.addEventListener('click', () => { state.view = comparing ? 'sheet' : 'compare'; if (!comparing) closePop(); paint(); });
        tray.appendChild(go);
    }

    function renderList() {
        $('nFav').textContent = favs.size;
        document.querySelectorAll('.dl-tabs .seg-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === state.tab)));
        const ul = $('rows');
        const keep = ul.scrollTop;
        ul.textContent = '';
        const items = shown();
        if (!items.length) {
            ul.appendChild(el('li', 'dl-empty', state.find ? fill(tr('No name matches “{q}”.'), { q: state.find })
                : state.tab === 'fav' ? tr('No favourites yet. Press the ☆ beside a system, or F while its sheet is open.')
                : state.tab === 'recent' ? tr('Nothing opened yet.') : tr('No system matches these filters.')));
            return;
        }
        items.forEach((i) => {
            const li = el('li', 'row' + (i.eol ? ' ended' : ''));
            if (state.view === 'sheet' && state.cur === i) li.setAttribute('aria-current', 'true');
            const b = btn('row-open');
            const im = el('img'); im.src = i.icon; im.alt = ''; im.loading = 'lazy'; im.width = 20; im.height = 20;
            b.appendChild(im);
            b.appendChild(el('span', 'nm', i.name));
            b.appendChild(el('small', '', (i.eol ? tr('ended') + ' · ' : '') + famName(i)));
            b.addEventListener('click', () => open(i));
            li.appendChild(b);
            li.appendChild(cmpBtn(i, false));
            li.appendChild(favBtn(i, false));
            ul.appendChild(li);
        });
        ul.scrollTop = keep;
    }

    // ---------- sheet ----------
    function sec(title) { const s = el('section'); s.appendChild(el('h3', 'sx-h', title)); return s; }
    function level(v) {
        const w = el('span', 'level');
        for (let i = 1; i <= 3; i++) w.appendChild(el('i', i <= v[0] ? 'on' : ''));
        w.appendChild(document.createTextNode(tr(v[1])));
        return w;
    }
    // A value is a string, [value, small print], or [1-3, word] for how hard it is to install.
    function value(v, into) {
        if (Array.isArray(v) && typeof v[0] === 'number') { into.appendChild(level(v)); return; }
        if (Array.isArray(v)) { into.appendChild(document.createTextNode(v[0])); if (v[1]) into.appendChild(el('small', '', v[1])); return; }
        into.appendChild(document.createTextNode(v));
    }
    const plain = (v) => (v == null ? null : Array.isArray(v) ? (typeof v[0] === 'number' ? tr(v[1]) : v[0]) : v);
    function outLink(label, href, cls) {
        const a = el('a', cls || '', label + ' ↗');
        a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
        return a;
    }
    // A name from a sheet (its tree, its related systems): a button when the catalogue has it.
    function sysLink(name) {
        const hit = BY_NAME.get(name);
        if (!hit) return el('span', '', name);
        const b = btn('sys', name);
        b.addEventListener('click', () => open(hit));
        return b;
    }

    function renderSheet(c) {
        const d = c.sheet;
        let filled = 0, total = 0;
        const todo = [];
        const root = $('sheetIn');
        root.textContent = '';

        // head: icon, name, status, the one line, where it comes from, its links
        const head = el('header', 'sx-head');
        const ic = el('div', 'sx-icon'); const im = el('img'); im.src = c.icon; im.alt = ''; ic.appendChild(im); head.appendChild(ic);
        const hb = el('div');
        const top = el('div', 'sx-top');
        const nm = el('h2', 'sx-name', c.name); nm.id = 'sxName'; top.appendChild(nm);
        const kick = el('div', 'sx-kicker');
        kick.appendChild(el('span', '', fill(tr('{family} family'), { family: famName(c) })));
        kick.appendChild(el('span', 'pill ' + (c.eol ? 'err' : 'ok'), c.eol ? tr('Discontinued') : tr('Active') + (d.statusNote ? ' · ' + d.statusNote : '')));
        if (d.since) kick.appendChild(el('span', 'pill muted num', d.until ? d.since + ' – ' + d.until : fill(tr('Since {year}'), { year: d.since })));
        if (c.known) kick.appendChild(el('span', 'pill muted', tr('Well known')));
        if (d.aiMade) { const p = el('span', 'pill warn', tr('Made with AI')); p.title = d.aiMade; kick.appendChild(p); }
        if (d.ai) { const p = el('span', 'pill muted', tr('AI built in')); p.title = d.ai; kick.appendChild(p); }
        if (d.draft) kick.appendChild(el('span', 'pill warn', tr('Draft: not yet checked')));
        top.appendChild(kick);
        hb.appendChild(top);
        total++;
        if (d.line) { filled++; hb.appendChild(el('p', 'sx-line', d.line)); } else todo.push(tr('one-line description'));
        const under = el('div', 'sx-under');
        const tree = el('ol', 'sx-tree'); tree.setAttribute('aria-label', tr('Where it comes from'));
        (d.tree || [fill(tr('{family} family'), { family: famName(c) }), c.name]).forEach((t, i, all) => {
            const li = el('li');
            if (i === all.length - 1 || !d.tree) li.textContent = t; else li.appendChild(sysLink(t));
            tree.appendChild(li);
        });
        under.appendChild(tree);
        const lw = el('div', 'links');
        lw.appendChild(favBtn(c, true));
        lw.appendChild(cmpBtn(c, true));
        (d.links || [[c.eol ? 'Archive' : 'Site', c.url]]).forEach((l) => lw.appendChild(outLink(tr(l[0]), l[1], 'btn')));
        under.appendChild(lw);
        hb.appendChild(under);
        head.appendChild(hb);
        root.appendChild(head);

        // at a glance
        const g = sec(tr('At a glance'));
        const src = el('span', 'src-line'); g.firstChild.appendChild(src);
        const grid = el('div', 'glance');
        const gl = d.glance || {};
        GLANCE.forEach((f) => {
            const t = el('div', 'stat-tile'); t.appendChild(el('div', 'st-label', tr(f[1])));
            const v = gl[f[0]], val = el('div', 'st-value');
            total++;
            if (v == null) val.appendChild(el('span', 'na', '—'));
            else if (typeof v[0] === 'number') { val.appendChild(level(v)); filled++; }
            else { val.textContent = v[0]; filled++; }
            t.appendChild(val);
            if (v && v[1] && typeof v[0] !== 'number') t.appendChild(el('div', 'st-more', v[1]));
            grid.appendChild(t);
        });
        g.appendChild(grid);
        root.appendChild(g);

        // packages: how it works here, the commands to know (click to copy), where to search them
        const pk = d.pkg || {};
        total++;
        if (d.pkg || c.pkgSites) {
            const s = sec(tr('Packages'));
            if (pk.how) {
                const how = el('p', 'sx-about pk-how', pk.how);
                if (pk.format) how.appendChild(el('span', 'pk-fmt', pk.format));
                s.appendChild(how);
            }
            if (pk.cmds) {
                filled++;
                const cl = el('dl', 'cmds');
                pk.cmds.forEach((c2) => {
                    const w = el('div'); w.appendChild(el('dt', '', c2[0]));
                    const dd = el('dd'); dd.appendChild(cmdBtn(c2[1])); w.appendChild(dd); cl.appendChild(w);
                });
                s.appendChild(cl);
            } else todo.push(tr('package commands'));
            if (c.pkgSites) {
                const ps = el('p', 'pk-sites');
                ps.appendChild(el('span', 'ex-label', tr('Search its packages')));
                c.pkgSites.forEach((l) => ps.appendChild(outLink(l[0], l[1], 'btn')));
                s.appendChild(ps);
            }
            root.appendChild(s);
        } else todo.push(tr('package commands'));

        // versions: what you get today, in four groups; the band says when and from where
        total++;
        if (d.versions) {
            filled++;
            const vs = sec(tr('Versions'));
            vs.firstChild.appendChild(el('span', 'src-line' + (d.versions.real ? '' : ' na'),
                fill(tr('As of {when} · source: {src}'), { when: d.versions.asof, src: d.versions.src })));
            const band = el('div', 'vers-band');
            VGROUPS.forEach((grp) => {
                const list = d.versions[grp[0]];
                if (!list) return;
                const box = el('div'), ul = el('ul', 'vers');
                ul.setAttribute('aria-label', tr(grp[1]));
                list.forEach((v) => {
                    const li = el('li');
                    li.appendChild(el('span', 'v-n', v[1]));
                    if (v[3]) li.appendChild(el('small', '', v[3]));
                    li.appendChild(el('b', 'num', v[2]));
                    ul.appendChild(li);
                });
                box.appendChild(el('div', 'vers-g', tr(grp[1])));
                box.appendChild(ul);
                band.appendChild(box);
            });
            vs.appendChild(band);
            root.appendChild(vs);
        } else todo.push(tr('versions'));

        // the rest flows into as many columns as there is room for
        const cols = el('div', 'sx-cols');
        root.appendChild(cols);
        total++;
        if (d.about) {
            filled++;
            const a = sec(tr('What it is'));
            a.appendChild(el('p', 'sx-about', d.about));
            // how AI is part of it, in its makers' words
            if (d.aiMade) a.appendChild(el('p', 'sx-ai', tr('Made with AI') + ': ' + d.aiMade));
            if (d.ai) a.appendChild(el('p', 'sx-ai', tr('AI built in') + ': ' + d.ai));
            cols.appendChild(a);
        } else todo.push(tr('what it is'));
        [['good', d.goodTitle || 'Good for', 'yes'], ['bad', d.badTitle || 'Think twice if', 'no']].forEach((f) => {
            total++;
            if (!d[f[0]]) { todo.push(tr(f[1]).toLowerCase()); return; }
            filled++;
            const s = sec(tr(f[1])), ul = el('ul', 'fit ' + f[2]);
            d[f[0]].forEach((x) => ul.appendChild(el('li', '', x)));
            s.appendChild(ul);
            cols.appendChild(s);
        });
        // facts: one row each; the ones nobody has recorded share one line at the foot of the block
        function facts(title, fields, obj) {
            const s = sec(tr(title)), dl = el('dl', 'kv'), miss = [];
            let any = false;
            fields.forEach((f) => {
                const v = (obj || {})[f[0]];
                total++;
                if (v == null) { miss.push(tr(f[1]).toLowerCase()); return; }
                filled++; any = true;
                dl.appendChild(el('dt', '', tr(f[1])));
                const dd = el('dd'); value(v, dd); dl.appendChild(dd);
            });
            if (any) s.appendChild(dl);
            if (miss.length) s.appendChild(el('p', 'missing na', fill(tr('Not recorded: {list}.'), { list: miss.join(', ') })));
            return s;
        }
        if (d.defaults) cols.appendChild(facts('Defaults', DEFAULTS.filter((f) => d.defaults[f[0]] != null), d.defaults));
        else { total++; todo.push(tr('defaults')); }

        const run = sec(tr('Runs on')), tags = el('div', 'tags');
        total++; filled++;
        c.cpu.forEach((k) => tags.appendChild(el('span', 'chip-tag on', tr(CPUS[k]))));
        run.appendChild(tags);
        total++;
        if (d.editions) {
            filled++;
            run.appendChild(el('h3', 'sx-h', tr(c.eol ? 'Desktops it offered' : 'Editions')));
            const et = el('div', 'tags');
            d.editions.forEach((x) => et.appendChild(el('span', 'chip-tag', x)));
            run.appendChild(et);
        } else todo.push(tr('editions'));
        cols.appendChild(run);
        cols.appendChild(facts('Getting it', GET, d.get));
        cols.appendChild(facts('The project', PROJECT, d.project));
        total++;
        if (d.related) {
            filled++;
            const r = sec(tr('Related')), rg = el('dl', 'rel');
            d.related.forEach((grp) => {
                rg.appendChild(el('dt', '', grp[0]));
                const dd = el('dd');
                grp[1].forEach((n) => dd.appendChild(sysLink(n)));
                rg.appendChild(dd);
            });
            r.appendChild(rg);
            cols.appendChild(r);
        } else todo.push(tr('related systems'));
        if (todo.length) {
            const td = sec(tr('Still to write'));
            td.appendChild(el('p', 'missing na', fill(tr('Not recorded: {list}.'), { list: todo.join(', ') })));
            td.appendChild(outLink(tr('Help write it'), ISSUES, 'btn'));
            cols.appendChild(td);
        }

        src.appendChild(document.createTextNode(tr('Source') + ': '));
        src.appendChild(outLink(c.id.replace(/^web\.archive\.org\/web\/\d+\/.*$/, tr('archived copy')), c.url));
        if (d.checked) src.appendChild(el('span', 'src-date', '· ' + fill(tr('checked {date}'), { date: d.checked })));
        src.appendChild(el('span', 'src-date num', '· ' + fill(tr('{n} / {of} facts'), { n: filled, of: total })));
        src.appendChild(outLink(tr('Correct it'), ISSUES));
        $('sheetIn').scrollTop = 0;
    }

    // ---------- compare ----------
    function renderCompare() {
        const items = state.cmp, root = $('sheetIn');
        root.textContent = '';
        const bar = el('div', 'cmp-bar');
        const h = el('h2', 'sx-name', tr('Compare')); h.id = 'sxName'; bar.appendChild(h);
        const lab = el('label', 'cmp-diff'), cb = el('input');
        cb.type = 'checkbox'; cb.checked = state.diffOnly;
        cb.addEventListener('change', () => { state.diffOnly = cb.checked; renderCompare(); });
        lab.appendChild(cb); lab.appendChild(document.createTextNode(' ' + tr('Only what differs')));
        bar.appendChild(lab);
        if (items.length < CMP_MAX) bar.appendChild(el('span', 'missing', tr('Add one more with ⇄ in the list.')));
        root.appendChild(bar);

        const table = el('table', 'cmp'), thead = el('thead'), tr0 = el('tr');
        tr0.appendChild(el('th'));
        items.forEach((c) => {
            const th = el('th'); th.scope = 'col';
            const top = el('div', 'cmp-top'), ic = el('span', 'sx-icon'), im = el('img');
            im.src = c.icon; im.alt = ''; ic.appendChild(im); top.appendChild(ic);
            const nb = btn('cmp-name', c.name);
            nb.title = tr('Open its sheet');
            nb.addEventListener('click', () => open(c));
            top.appendChild(nb);
            top.appendChild(favBtn(c, false));
            const x = btn('fav', '×');
            x.title = tr('Take out of the comparison');
            x.setAttribute('aria-label', x.title + ': ' + c.name);
            x.addEventListener('click', () => toggleCmp(c));
            top.appendChild(x);
            th.appendChild(top);
            th.appendChild(el('p', 'cmp-line' + (c.sheet.line ? '' : ' na'), c.sheet.line || tr('No sheet written yet.')));
            tr0.appendChild(th);
        });
        thead.appendChild(tr0);
        table.appendChild(thead);
        const tbody = el('tbody');
        table.appendChild(tbody);
        // one row: a label and one cell per system; rows where all agree are dimmed, or left out
        function row(g, label, get, isCmd) {
            const texts = items.map((c) => get(c) || '');
            if (texts.every((t) => !t)) return;
            const same = texts.every((t) => t === texts[0]);
            if (state.diffOnly && same) return;
            const r = el('tr', same ? 'same' : ''), th = el('th', '', label);
            th.scope = 'row'; r.appendChild(th);
            texts.forEach((t) => {
                const td = el('td');
                if (!t) td.appendChild(el('span', 'na', '—')); else if (isCmd) td.appendChild(cmdBtn(t)); else td.textContent = t;
                r.appendChild(td);
            });
            tbody.appendChild(r);
            g.shown = true;
        }
        function section(title, fillRows) {
            const g = el('tr', 'cmp-g'), th = el('th', '', title);
            th.colSpan = items.length + 1; th.scope = 'colgroup';
            g.appendChild(th); tbody.appendChild(g);
            fillRows(g);
            if (!g.shown) g.remove();
        }
        section(tr('At a glance'), (g) => {
            row(g, tr('Status'), (c) => (c.eol ? tr('Discontinued') : tr('Active'))
                + (c.sheet.until ? ', ' + c.sheet.since + ' – ' + c.sheet.until : c.sheet.since ? ', ' + fill(tr('Since {year}'), { year: c.sheet.since }).toLowerCase() : ''));
            row(g, tr('Family'), famName);
            GLANCE.forEach((f) => row(g, tr(f[1]), (c) => plain((c.sheet.glance || {})[f[0]])));
            row(g, tr('Runs on'), (c) => c.cpu.map((k) => tr(CPUS[k])).join(', '));
        });
        section(tr('Defaults'), (g) => DEFAULTS.forEach((f) => {
            if (f[0] !== 'desktop' && f[0] !== 'init') row(g, tr(f[1]), (c) => plain((c.sheet.defaults || {})[f[0]]));
        }));
        section(tr('Packages'), (g) => {
            row(g, tr('Formats'), (c) => (c.sheet.pkg || {}).format);
            PKGROWS.forEach((f) => row(g, tr(f[1]), (c) => {
                const m = ((c.sheet.pkg || {}).cmds || []).find((x) => x[2] === f[0]);
                return m ? m[1] : null;
            }, true));
        });
        VGROUPS.forEach((grp) => section(tr('Versions') + ' · ' + tr(grp[1]), (g) => {
            const keys = [];
            const of = (c) => ((c.sheet.versions || {})[grp[0]]) || [];
            items.forEach((c) => of(c).forEach((v) => { if (!keys.includes(v[0])) keys.push(v[0]); }));
            keys.forEach((k) => {
                const label = VCAT[k] || k;
                row(g, tr(label), (c) => { const v = of(c).find((x) => x[0] === k); return v ? (v[1] === label ? '' : v[1] + ' ') + v[2] : null; });
            });
        }));
        section(tr('The project'), (g) => {
            PROJECT.forEach((f) => row(g, tr(f[1]), (c) => plain((c.sheet.project || {})[f[0]])));
            row(g, tr('Versions as of'), (c) => (c.sheet.versions || {}).asof);
        });
        root.appendChild(table);
        $('sheetIn').scrollTop = 0;
    }

    // ---------- moving around ----------
    function paintPane() {
        if (state.view === 'compare' && state.cmp.length >= 2) renderCompare();
        else if (state.cur) renderSheet(state.cur);
    }
    function paint() {
        if (state.view === 'compare' && state.cmp.length < 2) state.view = 'sheet';
        $('stage').classList.toggle('sheet-open', !!state.cur || state.view === 'compare');
        renderFilters();
        renderTray();
        renderList();
        paintPane();
        writeHash();
    }
    function open(i) {
        state.cur = i;
        state.view = 'sheet';
        recent = [i.id, ...recent.filter((id) => id !== i.id)].slice(0, RECENT_MAX);
        save(STORE.recent, recent);
        closePop();
        paint();
    }
    function random() {
        const all = CATALOG.filter(inFilters).filter((i) => i !== state.cur);
        if (all.length) open(all[Math.floor(Math.random() * all.length)]);
    }
    // ---------- motion on the start ----------
    // The Other tile shows a different system from that family every 1-3 seconds,
    // and distro logos drift up behind the start. Both hold still under reduced
    // motion, behind a sheet, and when the pause button is pressed.
    let otherIcon = '';
    let paused = false;
    const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const moving = () => !paused && !reduced() && !document.hidden && !$('stage').classList.contains('sheet-open');
    function cycleOther() {
        if (moving()) {
            const pool = CATALOG.filter((i) => i.family === 'other' && i.ownIcon && passes(i, 'fam'));
            const img = $('otherIcon');
            if (pool.length && img) {
                otherIcon = pool[Math.floor(Math.random() * pool.length)].icon;
                img.src = otherIcon;
                img.classList.add('own');
            }
        }
        setTimeout(cycleOther, 1000 + Math.random() * 2000);
    }
    function buildSky() {
        const sky = $('sky');
        const icons = CATALOG.filter((i) => i.ownIcon).sort(() => Math.random() - 0.5).slice(0, 32);
        const lanes = 10;
        icons.forEach((i, n) => {
            const s = el('span', 'sky-logo');
            const im = el('img'); im.src = i.icon; im.alt = ''; im.loading = 'lazy';
            s.appendChild(im);
            const lane = n % lanes;
            const dur = 34 + ((n * 7) % 19);
            s.style.setProperty('--x', ((lane + 0.15 + ((n * 37) % 70) / 100) * (100 / lanes)) + '%');
            s.style.setProperty('--y', ((n * 29) % 100) + '%');
            s.style.setProperty('--dur', dur + 's');
            s.style.setProperty('--delay', -((n * 13) % dur) + 's');
            s.style.setProperty('--tilt', (((n * 5) % 13) - 6) + 'deg');
            s.style.setProperty('--scale', String(0.7 + ((n * 3) % 6) / 10));
            sky.appendChild(s);
        });
    }
    function setPaused(on) {
        paused = on;
        $('stage').classList.toggle('still', on);
        const b = $('motionBtn');
        b.setAttribute('aria-pressed', String(on));
        b.textContent = on ? '▶ ' + tr('Play motion') : '❚❚ ' + tr('Pause motion');
    }

    // ---------- search by name, over the page ----------
    let popFrom = null;
    function openPop() {
        popFrom = document.activeElement;
        $('pop').hidden = false;
        renderList();
        $('find').focus();
        $('find').select();
    }
    function closePop() {
        if ($('pop').hidden) return;
        $('pop').hidden = true;
        if (popFrom && popFrom.isConnected) popFrom.focus();
    }
    // Back to the pool, keeping the filters and the comparison.
    function home() {
        state.cur = null;
        state.view = 'sheet';
        paint();
        $('randomBtn').focus();
    }
    function startOver() {
        Object.assign(state, defaults(), { tab: 'all', find: '', cur: null, cmp: [], view: 'sheet', diffOnly: false });
        $('find').value = '';
        closePop();
        paint();
    }
    function fromHash() {
        readHash();
        paint();
    }

    document.addEventListener('DOMContentLoaded', () => {
        $('famAll').addEventListener('click', () => { if (state.fams.size === FAM_KEYS.length) state.fams.clear(); else state.fams = new Set(FAM_KEYS); paint(); });
        $('cpuAll').addEventListener('click', () => { if (state.cpus.size === CPU_KEYS.length) state.cpus.clear(); else state.cpus = new Set(CPU_KEYS); paint(); });
        document.querySelectorAll('#eolSeg .seg-btn').forEach((b) => b.addEventListener('click', () => { state.eol = b.dataset.eol; paint(); }));
        document.querySelectorAll('.dl-tabs .seg-btn').forEach((b) => b.addEventListener('click', () => { state.tab = b.dataset.tab; renderList(); }));
        $('find').placeholder = tr('Find by name');
        $('find').setAttribute('aria-label', tr('Find by name'));
        $('find').addEventListener('input', (e) => { state.find = e.target.value; renderList(); });
        $('randomBtn').addEventListener('click', random);
        $('againBtn').addEventListener('click', random);
        $('homeBtn').addEventListener('click', home);
        $('searchBtn').addEventListener('click', openPop);
        $('searchHome').addEventListener('click', openPop);
        $('pop').addEventListener('click', (e) => { if (e.target === $('pop')) closePop(); });
        $('find').addEventListener('keydown', (e) => {
            if (e.key !== 'Enter') return;
            const first = shown()[0];
            if (first) open(first);
        });
        $('copyLink').addEventListener('click', () => copy(location.href, null, tr('Link copied')));
        $('startOver').addEventListener('click', startOver);
        // Space: a random system. /: search. F: favourite. C: compare. Esc: close the search.
        // A control that has focus keeps its own keys.
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === 'Escape') { closePop(); return; }
            const t = e.target;
            if (t && t.closest && t.closest('button, a, input, select, textarea, [contenteditable="true"]')) return;
            if (!$('pop').hidden) return;
            if (e.key === '/') { e.preventDefault(); openPop(); }
            else if (e.key === ' ') { e.preventDefault(); if (!e.repeat) random(); }
            else if ((e.key === 'f' || e.key === 'F') && state.cur && state.view === 'sheet') toggleFav(state.cur);
            else if ((e.key === 'c' || e.key === 'C') && state.cur && state.view === 'sheet') toggleCmp(state.cur);
        });
        buildSky();
        $('motionBtn').addEventListener('click', () => setPaused(!paused));
        setPaused(false);
        fromHash();
        setTimeout(cycleOther, 1500);
    });
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('carino:langchange', () => { setPaused(paused); $('find').placeholder = tr('Find by name'); $('find').setAttribute('aria-label', tr('Find by name')); paint(); });
})();
