/* 12x12 pixel sprites, drawn to <canvas> and scaled with image-rendering: pixelated. */
(function (root) {
  'use strict';
  const PAL = {
    k: '#1a1c2c', w: '#f4f4f4', r: '#e43b44', o: '#f77622', y: '#feae34', g: '#63c74d', G: '#265c42',
    b: '#0099db', B: '#124e89', p: '#b55088', c: '#2ce8f5', s: '#8b9bb4', S: '#5a6988', n: '#a05b3b',
    m: '#e8b796', l: '#c0cbdc', d: '#3a4466',
  };

  const SPRITES = {
    gum: [
      '....kkkk....',
      '..kkwwrrkk..',
      '.kwyrgbrpwk.',
      '.kbrypgybrk.',
      '.kgpbrygpbk.',
      '..kkyrbgkk..',
      '....kkkk....',
      '...krrrrk...',
      '...krkkrk...',
      '...krrrrk...',
      '..krrrrrrk..',
      '..kkkkkkkk..',
    ],
    vhs: [
      '............',
      'kkkkkkkkkkkk',
      'kSSSSSSSSSSk',
      'kSwwwwwwwwSk',
      'kSwrrrrrrwSk',
      'kSwwwwwwwwSk',
      'kSSkkSSkkSSk',
      'kSkwwkkwwkSk',
      'kSkwwkkwwkSk',
      'kSSkkSSkkSSk',
      'kSSSSSSSSSSk',
      'kkkkkkkkkkkk',
    ],
    arc: [
      '..kkkkkkkk..',
      '..kppppppk..',
      '..kyyyyyyk..',
      '..kkkkkkkk..',
      '..kBccccBk..',
      '..kBcgcgBk..',
      '..kBccccBk..',
      '..kkkkkkkk..',
      '.kpprkyppppk',
      '.kppppppppk.',
      '..kppppppk..',
      '..kkkkkkkk..',
    ],
    piz: [
      'kkkkkkkkkkkk',
      'knnnnnnnnnnk',
      'kyyryyyyryyk',
      '.kyyyygyyyk.',
      '.kyryyyyryk.',
      '..kyyyyyyk..',
      '..kygyryyk..',
      '...kyyyyk...',
      '...kyryyk...',
      '....kyyk....',
      '....kyk.....',
      '.....k......',
    ],
    cas: [
      'kkkkkkkkkkkk',
      'kooooooooook',
      'kowwwwwwwwok',
      'kowkkwwkkwok',
      'kowkskwkskok',
      'kowkkwwkkwok',
      'kowwwwwwwwok',
      'kooooooooook',
      'koodddddddok',
      'kodkddddkdok',
      'kooooooooook',
      'kkkkkkkkkkkk',
    ],
    flp: [
      'kkkkkkkkkkk.',
      'kBBslllsBBkk',
      'kBBslSlsBBBk',
      'kBBslSlsBBBk',
      'kBBsllllBBBk',
      'kBBBBBBBBBBk',
      'kBwwwwwwwwBk',
      'kBwrrrrrrwBk',
      'kBwwwwwwwwBk',
      'kBwbbbbbbwBk',
      'kBwwwwwwwwBk',
      'kkkkkkkkkkkk',
    ],
    crt: [
      '..kkkkkkkk..',
      '.kSSSSSSSSk.',
      'kSllllllllSk',
      'kSlkkkkkklSk',
      'kSlkrrggklSk',
      'kSlkrrggklSk',
      'kSlkbbyyklSk',
      'kSlkkkkkklSk',
      'kSllllllllSk',
      'kSkSkSkSkSSk',
      'kSSSSSSSSSSk',
      'kkkkkkkkkkkk',
    ],
    sat: [
      '.......kk...',
      '......kyyk..',
      '..kkk..kk...',
      '.klllkk.....',
      'klllllk.....',
      'kllllllk....',
      'kllllllk....',
      '.klllllk....',
      '..kllkk.....',
      '...kSk......',
      '..kSSSk.....',
      '.kkkkkkk....',
    ],
    mfr: [
      'kkkkkkkkkkkk',
      'kSSSSSSSSSSk',
      'kSkkkSSkkkSk',
      'kSkwkSSkwkSk',
      'kSkkkSSkkkSk',
      'kSSSSSSSSSSk',
      'kSgSrSySgSSk',
      'kSSSSSSSSSSk',
      'kSkkkkkkkkSk',
      'kSkgkgkgkkSk',
      'kSSSSSSSSSSk',
      'kkkkkkkkkkkk',
    ],
    moon: [
      '....kkkk....',
      '..kkllllkk..',
      '.klllsllllk.',
      '.kllllllslk.',
      'kllslllllllk',
      'klllllkkklll',
      'kllllkcccklk',
      'klllkccccckk',
      '.kllkkkkkkk.',
      '.klslllllk..',
      '..kkllllkk..',
      '....kkkk....',
    ],
    coin: [
      '....kkkk....',
      '..kkyyyykk..',
      '.kyyywwyyyk.',
      '.kyywyyyyok.',
      'kyywyyyyyyok',
      'kyyyykkyyyok',
      'kyyyykkyyyok',
      'kyyyyyyyyyok',
      '.kyyyyyyyok.',
      '.kooyyyyook.',
      '..kkooookk..',
      '....kkkk....',
    ],
    token: [
      '....kkkk....',
      '..kkcccckk..',
      '.kcwwccccck.',
      '.kcwbbbbcck.',
      'kccbbwwbbcck',
      'kccbwbbwbcck',
      'kccbbbwbbcck',
      'kccbbwbbbcck',
      '.kccbbbbcck.',
      '.kcccccccck.',
      '..kkcccckk..',
      '....kkkk....',
    ],
    mgr: [
      '...kkkkkk...',
      '..kkkkkkkk..',
      '..kmmmmmmk..',
      '..kmkmmkmk..',
      '..kmmmmmmk..',
      '...kmrrmk...',
      '....kmmk....',
      '..kkwrrwkk..',
      '.kBBwrrwBBk.',
      '.kBBBrrBBBk.',
      '.kBBBBBBBBk.',
      '.kkkkkkkkkk.',
    ],
  };

  const cache = {};
  function draw(name, scale, opts) {
    opts = opts || {};
    const key = name + ':' + scale + ':' + (opts.mono || '');
    if (cache[key]) return cache[key];
    const rows = SPRITES[name];
    const c = document.createElement('canvas');
    c.width = 12 * scale; c.height = 12 * scale;
    const ctx = c.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < 12; x++) {
        const ch = row[x];
        if (!ch || ch === '.' || !PAL[ch]) continue;
        ctx.fillStyle = opts.mono ? (ch === 'k' ? PAL.k : opts.mono) : PAL[ch];
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    });
    cache[key] = c;
    return c;
  }

  // Returns a fresh <canvas> element with the sprite painted on it.
  function el(name, px, opts) {
    const src = draw(name, 4, opts);
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    c.className = 'sprite';
    c.style.width = px + 'px';
    c.style.height = px + 'px';
    c.setAttribute('aria-hidden', 'true');
    return c;
  }

  function dataURL(name) { return draw(name, 4).toDataURL(); }

  root.Sprites = { el, dataURL, PAL, SPRITES };
})(window);
