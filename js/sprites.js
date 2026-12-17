export const TILE = 16;

const PAL = {
  '.': null,
  'R': '#e52521', 'r': '#9c1410', 'W': '#ffffff', 'S': '#fbd000',
  'K': '#111111', 'B': '#6b3e1d', 'b': '#c86b28', 'F': '#ffcca0',
  'U': '#1c56d6', 'G': '#24b424', 'g': '#0e6e18', 'L': '#7ef25a',
  'C': '#48a0ff', 'c': '#1c4499', 'D': '#555555', 'd': '#999999',
  'O': '#ff7800', 'Y': '#ffe848', 'P': '#d93870'
};

function bake(rows, flip = false, palOverride = null) {
  const h = rows.length, w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  for (let r = 0; r < h; r++) {
    for (let col = 0; col < w; col++) {
      const ch = rows[r][col];
      const color = (palOverride && palOverride[ch]) ?? PAL[ch];
      if (!color) continue;
      x.fillStyle = color;
      x.fillRect(flip ? (w - 1 - col) : col, r, 1, 1);
    }
  }
  return c;
}

const HERO_SMALL = {
  idle: [
    '....RRRRR.......','...RRRRRRRRR....','...BBBFFKFF.....','..BFBFFFKFFF....',
    '..BFBBFFFKFFF...','..BBFFFFKKKK....','....FFFFFFF.....','...RRURRR.......',
    '..RRRURRR.......'..replace('..','..').padEnd(16,'.'),
    '..FFRUUURFF.....','..FFFUUUFFF.....','..FFUUUUUFF.....','....UU.UU.......',
    '...BBB.BBB......','..BBBB.BBBB.....','................'
  ],
  run: [
    '....RRRRR.......','...RRRRRRRRR....','...BBBFFKFF.....','..BFBFFFKFFF....',
    '..BFBBFFFKFFF...','..BBFFFFKKKK....','....FFFFFFF.....','...RRURRR.......',
    '..FFRUUURR......','..FFRUUURFF.....','...UUUUUUU......','..UUU...UUU.....',
    '.BBB.....BBB....','BBBB......BB....','................','................'
  ],
  jump: [
    '....RRRRR..FF...','...RRRRRRRRFF...','...BBBFFKFFF....','..BFBFFFKFFF....',
    '..BFBBFFFKFFF...','..BBFFFFKKKK....','....FFFFFFF.....','..RRRURRR.......',
    '.FFRRUUURR......','..UUUUUUUU......','.UUU....UUU.....','BBB......BBB....',
    '................','................','................','................'
  ]
};

const GOOMBA_1 = [
  '......BBBB......','....BBBBBBBB....','...BBBBBBBBBB...','..BBBBBBBBBBBB..',
  '..BBKBBBBBBKBB..','.BBBWKBBBBKWBBB.','.BBBWKBBBBKWBBB.','.BBBBBBBBBBBBBB.',
  '..BBBBFFFFBBBB..','....FFFFFFFF....','...FFFFFFFFFF...','..KKKFFFFFFKKK..',
  '.KKKKKFFFFKKKKK.','.KKKK......KKKK.','................','................'
];
const GOOMBA_2 = [
  '......BBBB......','....BBBBBBBB....','...BBBBBBBBBB...','..BBBBBBBBBBBB..',
  '..BBKBBBBBBKBB..','.BBBWKBBBBKWBBB.','.BBBWKBBBBKWBBB.','.BBBBBBBBBBBBBB.',
  '..BBBBFFFFBBBB..','....FFFFFFFF....','...FFFFFFFFFF...','...KKKFFFFKKK...',
  '...KKKK..KKKK...','....KK....KK....','................','................'
];
const GOOMBA_FLAT = [
  '................','................','................','................',
  '................','................','................','................',
  '................','..BBBBBBBBBBBB..','.BBBBKBBBBKBBBB.','BBBBBBBBBBBBBBBB',
  '..FFFFFFFFFFFF..','..KKKK....KKKK..','................','................'
];

const KOOPA = [
  '..........GGG...','.........GWWGG..','........GWKWG...','........GWWGG...',
  '...GGGG..GGG....'..padEnd(16,'.'),'..GGGGGG.GG.....','.GGLLGGGGGG.....','.GGLLGGGGGG.....',
  '.GGGGGGGGGG.....','..YYYYYYYY......','...YY..YY.......','..YYY..YYY......',
  '..OO....OO......','................','................','................'
];
const SHELL = [
  '................','................','................','................',
  '....GGGGGGGG....','..GGLLGGGGLLGG..','.GGGLLGGGGLLGGG.','.GGGGGGGGGGGGGG.',
  '.GGGGGGGGGGGGGG.','..YYYYYYYYYYYY..','...KKKKKKKKKK...','................',
  '................','................','................','................'
];
const BEETLE = [
  '................','................','................','....CCCCCCCC....',
  '..CCcCCCCCCcCC..','.CCCcCCCCCCcCCC.','.CCCCCCCCCCCCCC.','.CCWWCCCCCCWWCC.',
  '.CCWKCCCCCCKWCC.','..CCCCCCCCCCCC..','..OOO......OOO..','..OO........OO..',
  '................','................','................','................'
];
const PIRANHA = [
  '..RRR......RRR..','.RRRRR....RRRRR.','RRWRRRR..RRRRWRR','RRRRRWW..WWRRRRR',
  'RRRRRWW..WWRRRRR','.RRRRRRRRRRRRRR.','..RRRRRRRRRRRR..','...GGGWWWWGGG...',
  '....GGGGGGGG....','.....GGGGGG.....','...GG.GGGG.GG...','..GGGGGGGGGGGG..',
  '...GGG.GG.GGG...','......GGGG......','......GGGG......','......GGGG......'
];
const MUSHROOM = [
  '....RRRRRRRR....','..RRRRWWWRRRRR..','.RRRWWWWWWRRRRR.','.RRWWWWWWWRRRWR.',
  'RRRWWWWWWRRRWWWR','RRRRRRRRRRRRWWWR','RRRRRRRRRRRRRRRR','.KKKKKKKKKKKKKK.',
  '...FFFFFFFFFF...','...FFKFFFFKFF...','...FFKFFFFKFF...','...FFFFFFFFFF...',
  '....FFFFFFFF....','.....FFFFFF.....','................','................'
];
const FLOWER = [
  '....OOOOOOOO....','..OOYYYYYYYYOO..','.OOYYWWWWWWYYOO.','.OOYWWKWWKWWYOO.',
  '.OOYYWWWWWWYYOO.','..OOYYYYYYYYOO..','....OOOOOOOO....','......GGGG......',
  '..GG..GGGG..GG..','.GGGG.GGGG.GGGG.','.GGGGGGGGGGGGGG.','..GGGGGGGGGGGG..',
  '....GGGGGGGG....','......GGGG......','......GGGG......','................'
];
const STAR = [
  '.......YY.......','......YYYY......','......YYYY......','.....YYYYYY.....',
  '.YYYYYYYYYYYYYY.','..YYYYKYYKYYYY..','...YYYKYYKYYY...','....YYYYYYYY....',
  '....YYYYYYYY....','...YYYYYYYYYY...','...YYYY..YYYY...','..YYY......YYY..',
  '..YY........YY..','................','................','................'
];
const COIN = [
  '.....YYYYYY.....','....YYSSSSYY....','...YYSWWWWSSY...','...YYSWOOSSSY...',
  '...YYSWOOSSSY...','...YYSWOOSSSY...','...YYSWOOSSSY...','...YYSWOOSSSY...',
  '...YYSWOOSSSY...','...YYSWOOSSSY...','....YYSSSSYY....','.....YYYYYY.....',
  '................','................','................','................'
];

function makeTile(drawFn) {
  const c = document.createElement('canvas');
  c.width = TILE; c.height = TILE;
  drawFn(c.getContext('2d'));
  return c;
}

export function buildSprites() {
  const S = {};

  // Герой: small, big (растянутый по Y), fire (бело-красная палитра)
  const firePal = { 'R': '#ffffff', 'U': '#e52521' };
  for (const [pose, mat] of Object.entries(HERO_SMALL)) {
    S[`hero_s_${pose}_R`] = bake(mat, false);
    S[`hero_s_${pose}_L`] = bake(mat, true);
    S[`hero_f_${pose}_R`] = bake(mat, false, firePal);
    S[`hero_f_${pose}_L`] = bake(mat, true, firePal);
  }

  // Враги и бонусы
  S.goomba1 = bake(GOOMBA_1);
  S.goomba2 = bake(GOOMBA_2);
  S.goombaFlat = bake(GOOMBA_FLAT);
  S.koopa_R = bake(KOOPA, false); S.koopa_L = bake(KOOPA, true);
  S.shell = bake(SHELL);
  S.beetle_R = bake(BEETLE, false); S.beetle_L = bake(BEETLE, true);
  S.piranha = bake(PIRANHA);
  S.mushroom = bake(MUSHROOM);
  S.flower = bake(FLOWER);
  S.star = bake(STAR);
  S.coin = bake(COIN);

  // Тайлы земли и кирпичей для 3 биомов (0: overworld, 1: underground, 2: castle)
  const groundColors = [
    ['#c84c0c', '#882800', '#fcbcb0'],
    ['#1c56d6', '#0e286e', '#78b0ff'],
    ['#666666', '#333333', '#aaaaaa']
  ];
  groundColors.forEach(([main, dark, hi], i) => {
    S[`ground_${i}`] = makeTile(x => {
      x.fillStyle = main; x.fillRect(0, 0, 16, 16);
      x.fillStyle = hi; x.fillRect(0, 0, 16, 1); x.fillRect(0, 0, 1, 16);
      x.fillStyle = dark; x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16);
      x.fillRect(0, 8, 16, 1); x.fillRect(8, 0, 1, 8); x.fillRect(4, 8, 1, 8);
    });
    S[`brick_${i}`] = makeTile(x => {
      x.fillStyle = main; x.fillRect(0, 0, 16, 16);
      x.fillStyle = dark;
      x.fillRect(0, 7, 16, 1); x.fillRect(0, 15, 16, 1);
      x.fillRect(7, 0, 1, 8); x.fillRect(15, 8, 1, 8);
      x.fillStyle = hi; x.fillRect(1, 1, 5, 1); x.fillRect(9, 1, 5, 1);
    });
  });

  // ?-блок и пустой блок
  S.qblock = makeTile(x => {
    x.fillStyle = '#f89800'; x.fillRect(0, 0, 16, 16);
    x.fillStyle = '#ffe848'; x.fillRect(1, 1, 14, 14);
    x.fillStyle = '#9c4a00';
    x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16);
    x.fillRect(2, 2, 1, 1); x.fillRect(13, 2, 1, 1); x.fillRect(2, 13, 1, 1); x.fillRect(13, 13, 1, 1);
    x.fillStyle = '#9c4a00';
    x.fillRect(5, 3, 6, 2); x.fillRect(9, 5, 2, 3); x.fillRect(7, 7, 3, 2); x.fillRect(7, 11, 2, 2);
  });
  S.used = makeTile(x => {
    x.fillStyle = '#8b5a2b'; x.fillRect(0, 0, 16, 16);
    x.fillStyle = '#4a2c11'; x.strokeRect(0.5, 0.5, 15, 15);
  });
  S.hard = makeTile(x => {
    x.fillStyle = '#b86820'; x.fillRect(0, 0, 16, 16);
    x.fillStyle = '#f8c890'; x.fillRect(0, 0, 16, 2); x.fillRect(0, 0, 2, 16);
    x.fillStyle = '#5c2c00'; x.fillRect(0, 14, 16, 2); x.fillRect(14, 0, 2, 16);
  });
  S.lava = makeTile(x => {
    x.fillStyle = '#d82800'; x.fillRect(0, 0, 16, 16);
    x.fillStyle = '#ff9800'; x.fillRect(0, 0, 16, 4);
    x.fillStyle = '#ffe848'; x.fillRect(2, 1, 4, 2); x.fillRect(10, 1, 4, 2);
  });

  return S;
}
