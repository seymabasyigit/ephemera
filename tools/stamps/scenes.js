// The 24 stamps, drawn as SVG. Picture area is 340 x 420.
// Every shape gets a slightly rough edge and a sprayed grain shade (see `shape`).
const K = { ink:"#302E2B", plum:"#5A343C", wine:"#8A5C61", rose:"#BC908D", blush:"#D6B4B0", pale:"#EDE6D8", clay:"#C2A873", brown:"#8D775C", bark:"#60564D", sage:"#B9C0A7", mint:"#D3D6BB", green:"#8D9168", moss:"#5E8580", forest:"#4C5030", sky:"#A8B7C5", peri:"#8598A8", blue:"#64809A", navy:"#46586A", night:"#2F3A45", fog:"#D6DBDA", butter:"#E0CE91", red:"#8B3A46", orange:"#CB9A55", white:"#F5F0E4" };
let defs = "", seen = new Set();
const DIR = { b:[0,0,0,1], t:[0,1,0,0], r:[0,0,1,0], l:[1,0,0,0], br:[0,0,1,1], bl:[1,0,0,1], tl:[1,1,0,0], tr:[0,1,1,0] };
function grad(c, dir, a) {
  const id = `g${c.slice(1)}${dir}${Math.round(a*100)}`;
  if (!seen.has(id)) { seen.add(id);
    if (dir === "o") defs += `<radialGradient id="${id}"><stop offset=".35" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity="${a}"/></radialGradient>`;
    else { const [x1,y1,x2,y2] = DIR[dir]; defs += `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset=".1" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity="${a}"/></linearGradient>`; } }
  return `url(#${id})`;
}
// shade: "colour", "colour dir" or "colour dir amount"
function shape(el, fill, shade) {
  let s = `<${el} fill="${fill}"/>`;
  if (shade) { const [c, d="b", a=".8"] = shade.split(" "); s += `<${el} fill="${grad(K[c] ?? c, d, +a)}" filter="url(#st)"/>`; }
  return `<g filter="url(#ro)">${s}</g>`;
}
const f = (c) => K[c] ?? c;
const R = (x,y,w,h,c,s,rx=0) => shape(`rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"`, f(c), s);
const C = (x,y,r,c,s) => shape(`circle cx="${x}" cy="${y}" r="${r}"`, f(c), s);
const O = (x,y,a,b,c,s,rot=0) => shape(`ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" transform="rotate(${rot} ${x} ${y})"`, f(c), s);
const P = (d,c,s) => shape(`path d="${d}"`, f(c), s);
const L = (d,c,w=3,o=1) => `<path d="${d}" fill="none" stroke="${f(c)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" filter="url(#ro)"/>`;
const G = (t,...x) => `<g transform="${t}">${x.join("")}</g>`;
const rep = (n, fn) => Array.from({ length:n }, (_, i) => fn(i)).join("");
const bg = (c,s) => shape(`rect x="-10" y="-10" width="360" height="440"`, f(c), s);
const heart = (x,y,k,c,s,rot=0) => G(`translate(${x} ${y}) rotate(${rot}) scale(${k})`, P("M0 34C-46 4-44-34-20-36C-8-37-1-28 0-20C1-28 8-37 20-36C44-34 46 4 0 34Z", c, s));
const bird = (x,y,k,c="ink") => L(`M${x-9*k} ${y-3*k}Q${x-4*k} ${y-8*k} ${x} ${y}Q${x+4*k} ${y-8*k} ${x+9*k} ${y-3*k}`, c, 2.4);
const cloud = (x,y,k,c="white",s="sky b .5") => G(`translate(${x} ${y}) scale(${k})`, P("M-50 14C-66 12-62-8-44-8C-40-28-12-30-6-14C6-26 30-20 30-4C52-8 58 14 42 14Z", c, s));
const water = (y,c,s,line) => R(-10,y,360,440-y,c,s) + rep(9, i => L(`M${(i*67)%300+10} ${y+18+i*((400-y)/9)}q12 -6 24 0t24 0`, line, 2.4, .7));

const STAMPS = [
/* ---- cities ---- */
["istanbul","Istanbul","city",20, () => bg("blush","clay b .7") + C(248,112,44,"orange","red br .5") + cloud(82,74,.8,"pale","rose b .5")
  + P("M-10 282V236Q40 212 92 232T200 226T350 236V290H-10Z","rose","wine b")
  // Galata tower
  + R(44,150,46,120,"pale","brown r .8") + R(38,140,58,14,"clay","bark r") + P("M40 140L67 84L94 140Z","navy","night r") + L("M67 84V70","ink",3) + rep(4,i=>R(48+i*11,162,6,12,"plum")) + R(60,206,12,18,"plum",null,6)
  // mosque
  + R(150,214,160,62,"fog","peri b") + P("M176 214A54 54 0 0 1 284 214Z","blue","night r .8") + P("M138 224A26 26 0 0 1 190 224Z","peri","navy r .8") + P("M270 224A26 26 0 0 1 322 224Z","peri","navy r .8") + L("M230 160V144","ink",3) + C(230,142,4,"butter")
  + [132,322].map(x=>R(x-5,128,10,148,"fog","peri r")+P(`M${x-7} 130L${x} 94L${x+7} 130Z`,"navy")+R(x-8,166,16,5,"navy")).join("") + rep(5,i=>P(`M${166+i*28} 276V252A8 8 0 0 1 ${182+i*28} 252V276Z`,"navy"))
  + water(276,"blue","night b .7","fog")
  // ferry
  + P("M84 344H258L240 372H100Z","white","sky b") + R(116,322,108,22,"pale","rose b .5") + R(134,304,66,18,"white") + R(158,280,18,26,"red","plum r") + R(158,284,18,5,"white") + rep(6,i=>R(124+i*16,328,9,9,"navy")) + L("M84 345H258","red",4) + bird(200,60,1.3) + bird(170,82,1) + bird(120,122,1)],
["paris","Paris","city",12, () => bg("sky","peri t .6") + C(92,92,32,"white","butter br .6") + cloud(262,82,.9) + cloud(66,190,.6)
  + P("M-10 330Q80 300 170 326T350 318V430H-10Z","sage","moss b")
  + P("M170 44L176 130Q184 214 212 268L246 346H208Q202 306 170 304Q138 306 132 346H94L128 268Q156 214 164 130Z","plum","ink r .9")
  + P("M170 214L184 262H156Z","sky") + R(120,262,100,9,"ink") + R(146,186,48,8,"ink") + R(158,120,24,6,"ink") + L("M170 44V28","ink",3)
  + L("M132 262L160 196M208 262L180 196M160 262L176 200M180 262L164 200M110 340L146 274M230 340L194 274","blush",1.8,.6)
  + rep(6,i=>C(12+i*63,352+(i%2)*10,24+(i%3)*4,i%2?"rose":"blush","wine br .6")) + rep(6,i=>R(10+i*63,372,5,34,"bark")) ],
["newyork","New York","city",20, () => bg("orange","red t .5") + C(170,140,58,"butter","pale br .6")
  + [[0,170,46,"rose"],[52,130,38,"wine"],[96,186,44,"rose"],[214,150,42,"wine"],[262,184,36,"rose"],[302,132,46,"wine"]].map(([x,y,w,c])=>R(x,y,w,170,c,"plum b")).join("")
  + P("M148 290V146H156V112H164V84L170 48L176 84V112H184V146H192V290Z","navy","night r") + rep(24,i=>R(154+(i%3)*12,158+Math.floor(i/3)*15,6,8,i%5?"butter":"blue"))
  + rep(12,i=>R(8+(i%3)*12,186+Math.floor(i/3)*18,6,9,i%4?"butter":"rose")) + rep(12,i=>R(312+(i%2)*13,146+Math.floor(i/2)*18,6,9,i%3?"butter":"wine"))
  + water(300,"navy","night b","peri")
  // bridge
  + P("M52 208H100V344H84V256Q76 240 68 256V344H52Z","bark","ink r") + P("M240 208H288V344H272V256Q264 240 256 256V344H240Z","bark","ink r") + R(-10,300,360,10,"ink")
  + L("M-10 262Q30 240 76 212Q170 340 264 212Q310 240 350 262","pale",3) + rep(9,i=>L(`M${104+i*16.5} ${300}V${[232,250,262,270,273,270,262,250,232][i]+4}`,"pale",1.4,.8))],
["london","London","city",15, () => bg("fog","peri t .8") + cloud(70,90,1,"white") + cloud(280,140,.8,"white")
  + R(-10,262,360,70,"clay","bark b") + rep(8,i=>P(`M${4+i*44} 262L${14+i*44} 236L${24+i*44} 262Z`,"brown","bark r")) + rep(13,i=>R(6+i*27,280,9,28,"plum",null,4))
  + R(138,120,64,216,"clay","bark r .9") + R(130,110,80,12,"brown","ink r") + R(130,196,80,10,"brown","ink r") + P("M136 110L150 76H190L204 110Z","moss","forest r") + R(154,62,32,16,"butter","brown r") + P("M152 62L170 18L188 62Z","moss","forest r")
  + C(170,159,27,"white","butter o .6") + `<circle cx="170" cy="159" r="27" fill="none" stroke="${K.ink}" stroke-width="4"/>` + L("M170 159V140M170 159L183 166","ink",3.4) + rep(3,i=>R(147+i*18,218,8,104,"bark"))
  + R(-10,332,360,100,"moss","forest b")
  // bus
  + R(196,300,120,78,"red","plum br .8",10) + rep(4,i=>R(206+i*26,310,20,16,"fog","sky b")) + rep(3,i=>R(206+i*26,340,20,16,"fog","sky b")) + R(288,338,18,34,"plum") + R(196,331,120,4,"butter") + C(222,380,12,"ink")+C(222,380,5,"fog") + C(286,380,12,"ink")+C(286,380,5,"fog")],
["tokyo","Tokyo","city",80, () => bg("pale","blush b .8") + C(238,104,52,"orange","red br .6")
  + P("M-10 300L112 130Q128 118 144 130L300 300Z","blue","night b .9") + P("M92 158L112 130Q128 118 144 130L170 158L156 176L142 162L128 184L112 164L100 176Z","white","sky b .7")
  + P("M-10 304Q90 276 180 300T350 292V430H-10Z","sage","green b")
  // pagoda
  + G("translate(234 210)", rep(4,i=>R(-24-i*3,20+i*40,48+i*6,26,"pale","clay r")+P(`M${-46-i*7} ${24+i*40}Q${-26-i*5} ${16+i*40} ${-18-i*3} ${2+i*40}H${18+i*3}Q${26+i*5} ${16+i*40} ${46+i*7} ${24+i*40}Z`,"red","plum b")+R(-5,30+i*40,10,16,"plum")) + L("M0 2V-30","ink",3.5) + rep(3,i=>L(`M-6 ${-8-i*7}H6`,"ink",2.6)))
  // blossom branch
  + L("M-10 40Q60 44 104 88M40 46Q62 26 92 28M66 60Q60 84 74 104","bark",6) + [[104,88],[92,28],[74,104],[52,46],[20,42],[80,66],[62,30],[112,72],[34,64]].map(([x,y],i)=>rep(5,j=>C(x+8*Math.cos(j*1.256+i),y+8*Math.sin(j*1.256+i),6.4,i%2?"blush":"rose","red o .4"))+C(x,y,3.4,"butter")).join("") + rep(5,i=>O(30+i*42,150+(i*53)%90,5,3,"rose",null,i*40))],
["rome","Rome","city",10, () => bg("butter","clay b .7") + C(78,92,34,"white","butter br .7") + cloud(250,80,.8,"pale","clay b .5")
  + P("M-10 316Q100 296 350 310V430H-10Z","moss","forest b")
  + P("M38 322V176Q40 156 100 152L104 138H232L238 164L262 172L268 204L292 212L296 322Q170 344 38 322Z","clay","bark r .9")
  + rep(3,r=>L(`M40 ${192+r*44}Q168 ${204+r*44} ${268+r*12} ${206+r*44-6}`,"pale",4,.8))
  + rep(3,r=>rep(r===0?7:8,i=>P(`M${52+i*29} ${234+r*42-8}V${216+r*42-8}A9 10 0 0 1 ${70+i*29} ${216+r*42-8}V${234+r*42-8}Z`,"plum","ink b"))) + rep(5,i=>R(112+i*24,150,9,14,"bark"))
  // umbrella pines
  + [[24,250,1],[312,236,1.15]].map(([x,y,k])=>G(`translate(${x} ${y}) scale(${k})`, L("M0 100Q4 50 0 6M0 40L16 14M0 46L-16 16","bark",6)+P("M-46 14Q-40-22 0-24Q40-22 46 14Q20 22 0 16Q-20 22-46 14Z","green","forest b"))).join("")
  // scooter
  + G("translate(150 340)", C(-26,28,13,"ink")+C(-26,28,5,"fog")+C(34,28,13,"ink")+C(34,28,5,"fog")+P("M-44 22Q-42-8-14-6L-6 14H10L18-30H28L38 20L26 22L20 26H-12Q-16 8-34 14Z","red","plum b")+P("M-42-8H-8Q-10-16-20-15H-36Z","ink")+L("M14-32H32","ink",4))],
["amsterdam","Amsterdam","city",25, () => bg("sage","mint t .9") + cloud(80,58,.9,"white","sage b .6") + cloud(270,80,.7,"white","sage b .6")
  + [[4,150,62,"navy","step"],[68,118,60,"red","bell"],[130,142,66,"butter","tri"],[198,112,60,"plum","step"],[260,138,74,"clay","bell"]].map(([x,y,w,c,g])=>{
      const m=x+w/2, top = g==="step"?`M${x} ${y}H${x+10}V${y-16}H${x+20}V${y-32}H${x+w-20}V${y-16}H${x+w-10}V${y}Z` : g==="bell"?`M${x} ${y}Q${x+14} ${y-6} ${x+16} ${y-26}Q${m} ${y-52} ${x+w-16} ${y-26}Q${x+w-14} ${y-6} ${x+w} ${y}Z`:`M${x} ${y}L${m} ${y-38}L${x+w} ${y}Z`;
      const sh={navy:"night",red:"plum",butter:"clay",plum:"ink",clay:"bark"}[c];
      return P(top,c,`${sh} r`)+R(x,y-1,w,306-y,c,`${sh} b`)+C(m,y-12,6,"white")+rep(6,i=>R(x+10+(i%2)*(w/2-3),y+16+Math.floor(i/2)*36,w/2-16,24,"white","sky b .7"))+R(m-8,276,16,30,"forest")}).join("")
  + R(-10,304,360,16,"brown","bark b") + water(320,"blue","night b","mint")
  + P("M62 352H226Q222 384 200 386H92Q68 384 62 352Z","bark","ink b") + R(104,330,84,22,"mint","sage b") + rep(4,i=>R(111+i*19,335,12,11,"navy")) + L("M62 352H226","red",5)],
["venice","Venice","city",16, () => bg("peri","blush b .95") + C(262,96,30,"pale","butter br")
  + R(-10,170,112,150,"clay","bark b") + rep(6,i=>P(`M${8+(i%3)*31} ${222+Math.floor(i/3)*50}V${202+Math.floor(i/3)*50}A9 11 0 0 1 ${26+(i%3)*31} ${202+Math.floor(i/3)*50}V${222+Math.floor(i/3)*50}Z`,"plum")) + R(-10,162,120,10,"pale")
  + R(268,152,82,168,"blush","wine b") + rep(4,i=>P(`M${282+(i%2)*32} ${210+Math.floor(i/2)*52}V${188+Math.floor(i/2)*52}A9 11 0 0 1 ${300+(i%2)*32} ${188+Math.floor(i/2)*52}V${210+Math.floor(i/2)*52}Z`,"navy")) + R(260,144,90,10,"white")
  + R(160,96,34,190,"red","plum r") + R(154,88,46,12,"white") + R(162,64,30,26,"pale","clay r") + P("M158 64L177 20L196 64Z","sage","moss r")
  + P("M90 306Q180 208 272 306V320H246Q180 252 116 320H90Z","pale","rose b") + L("M92 296Q180 200 270 296","white",5)
  + water(312,"sage","moss b","mint")
  + P("M40 330Q52 366 110 368H232Q292 366 306 314Q314 352 292 374Q270 390 226 390H112Q48 388 40 330Z","ink","night b") + R(134,352,60,16,"red","plum b",5) + L("M302 318L316 306M304 326L320 320","butter",3)
  + C(248,268,9,"blush") + P("M236 266Q248 250 260 266Z","butter") + R(232,264,32,4,"butter") + P("M236 280H262L266 330H234Z","white","sky r") + rep(4,i=>R(237,286+i*11,27,4,"navy")) + R(238,328,10,40,"ink")+R(252,328,10,40,"ink") + L("M262 288L204 396","bark",4)],
/* ---- love ---- */
["balloons","Balloons","love",20, () => bg("sage","mint t .9") + cloud(70,330,.8,"white","sage b .5") + cloud(278,250,.7,"white","sage b .5") + L("M224 168Q236 250 206 400M120 268Q132 330 150 400","ink",2.6) + heart(222,112,1.85,"red","plum br .7",8) + heart(116,226,1.25,"red","plum br .7",-10) + P("M218 178l12 0l-6-12Z","red") + P("M118 270l12-2l-8-10Z","red") + L("M184 72Q170 88 176 108","white",6,.8) + L("M92 200Q84 210 88 222","white",4.5,.8) + bird(60,80,1.3)+bird(92,58,1)],
["letter","Love letter","love",5, () => bg("blush","rose b .8") + rep(14,i=>C(24+(i*83)%310,20+(i*61)%390,3+i%3,"pale")) + G("translate(170 236) rotate(-7)", R(-116,-76,232,156,"white","clay br .6",4)+P("M-116 80L-14-2Q0-12 14-2L116 80Z","pale","rose b .7")+L("M-116 80L-20 4M116 80L20 4","rose",2.4)+P("M-116-76H116L14 20Q0 32-14 20Z","white","rose b .8")+L("M-116-76L-14 20Q0 32 14 20L116-76","rose",2.4)+heart(0,18,.92,"red","plum br .8")+L("M-14 6Q-18 0-12-6","white",3.4,.8)) + heart(86,78,.5,"red","plum b",-16)+heart(238,60,.72,"rose","wine b",14)+heart(290,128,.36,"red",null,-6)],
["swans","Two swans","love",8, () => bg("navy","night t") + C(170,96,44,"butter","pale br .7") + rep(16,i=>C(16+(i*97)%320,14+(i*47)%170,1.6+i%2,"white")) + P("M-10 236Q60 206 140 230T350 222V300H-10Z","moss","forest b") + water(262,"blue","navy b","sky") + rep(5,i=>R(146-i*5+(i%2)*9,280+i*22,46+i*4,5,"butter",null,2))
  + ["","translate(340 0) scale(-1 1)"].map(t=>G(t,P("M50 324Q40 262 100 268Q148 272 152 318Q140 344 96 344Q58 344 50 324Z","white","sky b .9")+P("M58 312Q38 290 32 262Q66 262 98 292Z","white","peri b .7")+L("M138 318Q104 268 128 232Q140 212 156 226","white",17)+C(153,229,11,"white")+P("M160 224L171 240L156 240Z","red")+C(154,227,2.4,"ink")+L("M72 308Q94 322 122 306","sky",3))).join("")],
["key","Lock and key","love",12, () => bg("rose","wine b .8") + rep(35,i=>G(`translate(${(i%5)*76+18+(Math.floor(i/5)%2)*36} ${Math.floor(i/5)*66+16})`,P("M0-6L4 0L0 6L-4 0Z","blush"))) + `<path d="M122 158V112A48 48 0 0 1 218 112V158" fill="none" stroke="${K.fog}" stroke-width="19" filter="url(#ro)"/><path d="M127 158V114" stroke="${K.white}" stroke-width="4"/>` + heart(170,232,2.55,"butter","brown br .9") + C(170,212,15,"plum")+P("M163 218H177L183 252H157Z","plum") + L("M98 176Q92 198 102 220","white",6,.7)
  + G("translate(224 336) rotate(-28)", `<circle cx="-52" cy="0" r="22" fill="none" stroke="${K.navy}" stroke-width="12" filter="url(#ro)"/>` + R(-32,-6,112,12,"navy","night b") + R(52,4,11,22,"navy") + R(70,4,10,17,"navy"))],
["coffee","Two coffees","love",7, () => bg("clay","brown b .6") + P("M-10 270H350V430H-10Z","bark","ink b .8") + rep(5,i=>L(`M-10 ${296+i*27}Q160 ${288+i*27} 350 ${298+i*27}`,"brown",2,.7))
  + [[104,250,"sage","moss",1],[236,274,"white","rose",-1]].map(([x,y,c,s,k])=>O(x,y+66,76,15,c,s+" b")+G(`translate(${x} ${y}) scale(${k} 1)`,`<path d="M-50-14Q-86-20-82 10Q-78 34-42 34" fill="none" stroke="${f(c)}" stroke-width="11" filter="url(#ro)"/>`,P("M-54-36H54Q56 40 22 56H-22Q-56 40-54-36Z",c,s+" br .9"),O(0,-36,54,13,"plum"),O(0,-35,44,9,"brown"))).join("") + heart(236,238,.3,"pale")+heart(104,214,.3,"pale")
  + L("M88 180Q70 156 92 136Q112 116 128 132M250 204Q268 180 246 158Q226 136 206 150","pale",7,.9) + heart(168,108,.95,"red","plum br .7") ],
["rooftop","Rooftop cats","love",9, () => bg("night","navy b") + rep(26,i=>C(12+(i*71)%326,10+(i*53)%230,1.4+i%3*.7,"butter")) + C(170,162,96,"butter","clay br .6") + C(136,130,12,"clay")+C(206,120,8,"clay")+C(214,186,14,"clay")
  + P("M-10 306L120 268H232L350 300V430H-10Z","red","plum b .9") + rep(4,r=>rep(12,i=>L(`M${-10+i*32+(r%2)*16} ${312+r*28}q16 16 32 0`,"plum",3,.8))) + R(268,216,40,84,"clay","bark r")+R(262,208,52,12,"bark")
  + G("translate(132 276)",P("M-26 0Q-36-54-14-74Q-22-88-18-104L-6-94H6L18-104Q22-86 14-74Q34-52 26 0Z","ink","plum r .6")+L("M-22-6Q-56-2-54-34Q-52-46-44-44","ink",9)) + G("translate(200 276)",P("M-24 0Q-32-48-13-66Q-20-80-16-94L-5-85H5L16-94Q20-78 13-66Q30-46 24 0Z","white","sky r .9")+L("M20-6Q54-2 52-32Q50-42 42-42","white",9))
  + heart(168,142,.5,"red","plum b")],
/* ---- flowers ---- */
["tulip","Tulip","flower",4, () => bg("pale","blush b .7") + L("M170 200Q176 300 166 430","moss",10) + P("M168 400Q80 372 74 238Q134 282 170 380Z","green","forest br") + P("M168 410Q262 388 278 262Q206 298 170 390Z","sage","moss bl") + L("M160 392Q108 340 86 262M178 396Q230 350 264 284","mint",2.4,.7)
  + P("M106 116Q96 56 118 38Q150 62 160 112Z","wine","plum b") + P("M234 116Q244 56 222 38Q190 62 180 112Z","wine","plum b") + P("M170 212Q92 206 100 92Q104 62 118 44Q160 90 170 150Q180 90 222 44Q236 62 240 92Q248 206 170 212Z","red","plum b .8") + P("M170 212Q118 180 134 96Q144 58 170 32Q196 58 206 96Q222 180 170 212Z","red","butter t .55") + L("M170 60V190M152 84Q144 140 160 190M188 84Q196 140 180 190","wine",2.2,.6)],
["poppy","Poppy","flower",6, () => bg("sky","fog t .9") + P("M-10 366Q90 340 180 362T350 350V430H-10Z","sage","moss b") + L("M172 190Q150 290 178 430M86 116Q82 260 118 430M262 292Q258 350 240 430","green",7) + P("M160 330Q110 318 92 346Q120 350 130 366Q148 356 166 358Z","green","forest b")+P("M170 370Q216 336 250 352Q222 366 218 386Q192 376 174 388Z","green","forest b")
  + P("M64 90Q58 50 88 44Q116 52 108 92Q98 122 84 120Q68 116 64 90Z","green","forest r")+P("M88 44Q104 70 98 118Q110 104 108 92Q114 54 88 44Z","red")
  + O(172,110,86,58,"red","plum t .8",-6) + O(112,166,66,56,"red","wine l .9",30) + O(230,170,66,56,"red","wine r .9",-30) + O(172,206,76,50,"red","plum b .8") + O(172,160,56,46,"plum","ink o .7") + C(172,158,22,"moss","forest br") + rep(14,i=>C(172+36*Math.cos(i*.449),158+31*Math.sin(i*.449),3.8,"butter")) + rep(6,i=>L(`M172 158L${172+18*Math.cos(i*1.047)} ${158+18*Math.sin(i*1.047)}`,"sage",2.4))
  + O(262,270,32,24,"red","plum b")+O(262,264,14,9,"plum")],
["daisy","Daisy","flower",3, () => bg("butter","clay b .7") + L("M130 150Q150 300 158 430M242 262Q228 340 204 430","moss",8) + P("M150 330Q90 318 66 356Q112 370 154 356Z","green","forest b")+P("M160 390Q214 352 268 380Q222 406 164 402Z","sage","moss b")
  + [[130,138,1.35],[244,256,.86]].map(([x,y,k])=>G(`translate(${x} ${y}) scale(${k})`, rep(14,i=>O(0,-50,11.5,33,"white",i%2?"sky t .9":"rose t .6").replace(/^/,`<g transform="rotate(${i*25.7})">`)+"</g>"), C(0,0,23,"butter","red br .7"), rep(12,i=>C(13*Math.cos(i*2.4)*Math.sqrt(i/9),13*Math.sin(i*2.4)*Math.sqrt(i/9),2,"clay")))).join("") + O(280,88,11,16,"red","plum r",30)+L("M274 98L286 78","ink",2.4)+C(286,75,5.5,"ink")],
["lavender","Lavender","flower",5, () => bg("mint","sage b .8") + rep(5,s=>{const x=[82,128,172,218,262][s], t=[116,64,92,52,124][s], b=[146,158,170,182,194][s]; const px=(q)=>x+(b-x)*q*q, py=(q)=>t+(396-t)*q;
      return L(`M${x} ${t}Q${x} ${(t+396)/2} ${b} 430`,"green",5)+rep(9,i=>{const q=i*.052,yy=py(q),xx=px(q),w=5+Math.min(i,5)*1.6;return O(xx-w,yy+4,w+2,9,i%2?"blue":"peri","night b .7",35)+O(xx+w,yy+4,w+2,9,i%2?"peri":"blue","night b .7",-35)+O(xx,yy,5,10,"sky","blue b")})})
  + P("M126 330Q170 316 214 330L206 356Q170 346 134 356Z","red","plum b .8") + P("M170 340Q120 330 114 362Q140 372 168 348Z","red","plum bl")+P("M172 340Q222 330 228 362Q202 372 174 348Z","red","plum br")+C(171,342,9,"red","plum b") + L("M160 352L142 396M182 352L202 394","red",7) + G("translate(276 226)",P("M0 0Q-24-28-30-8Q-28 8 0 4Z","butter","clay l")+P("M0 0Q20-32 30-12Q30 6 0 4Z","butter","clay r")+L("M0-6V10","ink",3))],
/* ---- little things ---- */
["airballoon","Hot-air balloon","joy",30, () => bg("fog","sky t .9") + cloud(64,110,.9) + cloud(286,196,.9) + P("M-10 340L70 282L140 334L230 270L350 344V430H-10Z","sage","moss b") + P("M-10 380Q120 346 350 384V430H-10Z","green","forest b")
  + (()=>{ const o="M170 44C92 44 72 106 84 150C94 188 134 214 146 240H194C206 214 246 188 256 150C268 106 248 44 170 44Z"; defs+=`<clipPath id="hb"><path d="${o}"/></clipPath>`; return P(o,"red","plum br .8")+`<g clip-path="url(#hb)">${P("M170 40C128 60 118 150 156 242H184C222 150 212 60 170 40Z","butter","clay br")+P("M170 40C156 70 152 170 164 242H176C188 170 184 70 170 40Z","red","plum b")+P("M170 40C82 60 70 150 130 242H142C104 150 114 60 170 40Z","pale","rose b")+P("M170 40C258 60 270 150 210 242H198C236 150 226 60 170 40Z","pale","rose b")+R(60,140,220,12,"navy","night r")}</g>`; })()
  + L("M148 240L154 270M192 240L186 270","ink",2.4) + R(150,268,40,30,"brown","ink b",4)+R(147,266,46,7,"bark") + bird(60,200,1.2)+bird(88,220,.9)],
["lighthouse","Lighthouse","joy",14, () => bg("sky","blush b .9") + C(280,86,26,"white","butter br") + P("M150 104L-10 60V150Z","butter")+P("M190 104L350 64V148Z","butter") + water(290,"blue","night b .8","fog") + P("M70 330Q90 280 140 288Q200 270 240 300Q282 306 290 340Q180 372 70 330Z","bark","ink b")
  + P("M142 130H198L212 296H128Z","white","sky r .9") + P("M139.500 166H200.500L203.500 200H136.500Z","red","plum r .8")+P("M133 236H207L210 270H130Z","red","plum r .8") + R(148,90,44,34,"butter","clay r") + R(134,122,72,10,"ink") + P("M142 90L170 58L198 90Z","red","plum r") + C(170,56,5,"ink") + L("M160 90V122M180 90V122","ink",2.6) + R(162,212,14,18,"navy",null,6) + R(160,276,20,20,"plum",null,4)
  + L("M52 338q14-18 30-4M262 348q16-16 34-2M100 362q14-14 30 0","white",5) + bird(70,120,1.3)+bird(100,142,1) ],
["sailboat","Sailboat","joy",11, () => bg("mint","butter b .8") + C(90,106,34,"orange","red br .6") + cloud(250,72,.8,"white","sage b .5") + P("M-10 262L60 226L130 258L200 232L290 262H-10Z","sage","green b") + water(258,"blue","night b .8","mint")
  + L("M178 82V318","bark",6) + P("M186 92Q276 190 268 290H186Z","white","sky br") + P("M170 118Q118 210 96 290H170Z","red","plum bl .8") + P("M186 214H254L262 244H186Z","red","plum r .7") + P("M178 82L212 92L178 102Z","navy") + P("M80 306H284Q268 356 224 360H130Q92 352 80 306Z","bark","ink b") + L("M82 312H282","pale",5) + L("M40 372q18-12 36 0t36 0t36 0t36 0t36 0t36 0t36 0","white",4,.8)],
["cake","Birthday cake","joy",18, () => bg("sky","peri b .7") + rep(18,i=>G(`translate(${14+(i*89)%320} ${16+(i*67)%230}) rotate(${i*40})`,R(-6,-2,12,4,["red","butter","white","sage"][i%4]))) + O(170,352,136,20,"white","peri b") + R(156,358,28,30,"white","peri r") + O(170,392,60,9,"white","peri b")
  + R(66,250,208,98,"clay","bark r .8",6) + R(66,292,208,12,"pale") + P("M62 246Q62 234 76 234H264Q278 234 278 246V268Q266 288 254 268Q242 296 228 270Q214 286 200 268Q186 300 170 270Q156 288 142 268Q128 296 114 270Q100 286 88 268Q74 284 62 268Z","blush","rose b") + R(106,172,128,64,"brown","bark r .9",5) + P("M102 172Q102 160 114 160H226Q238 160 238 172V186Q228 200 218 188Q206 208 194 190Q182 200 170 188Q158 208 146 190Q134 200 122 188Q112 198 102 186Z","pale","rose b")
  + [130,170,210].map((x,i)=>R(x-4,122,8,40,["red","butter","sage"][i],"plum b .5")+P(`M${x} 90Q${x+13} 110 ${x} 119Q${x-13} 110 ${x} 90Z`,"butter","red b .8")).join("") + rep(6,i=>C(82+i*35,240,8,"red","plum br"))],
["vinyl","Our song","joy",33, () => bg("plum","ink b .7") + G("translate(170 214)", R(-136,-136,272,272,"butter","clay br .8",10), C(-14,4,112,"ink"), rep(6,i=>`<circle cx="-14" cy="4" r="${100-i*10}" fill="none" stroke="${K.wine}" stroke-width="1.8" opacity=".75"/>`), P("M-14 4L-104-54A108 108 0 0 1-70-90Z","rose").replace("<g ","<g opacity='.35' "), P("M-14 4L76 62A108 108 0 0 1 42 98Z","rose").replace("<g ","<g opacity='.35' "), C(-14,4,38,"red","plum br .7"), heart(-14,2,.42,"pale"), C(-14,4,3.5,"ink"), C(112,-108,14,"plum","ink br"), L("M112-108L116 10L72 54","fog",7), G("translate(70 56) rotate(45)",R(-7,-8,14,24,"fog","peri b")), C(112,112,9,"red","plum br"), C(84,118,5,"plum")) + L("M54 40V20L78 14V34","butter",4)+C(49,41,6,"butter")+C(73,35,6,"butter")+L("M270 52V30","blush",4)+C(265,53,6,"blush")],
["oranges","Oranges","joy",6, () => bg("navy","blue b .8") + P("M-10 330H350V430H-10Z","sage","moss b") + L("M196 40Q176 74 170 116","moss",7) + P("M180 66Q214 20 282 40Q256 92 188 82Z","green","forest b")+P("M176 82Q120 38 70 72Q104 112 168 98Z","sage","moss b")+L("M186 74Q226 56 270 44M170 92Q120 74 82 74","mint",2.2,.7)
  + C(166,186,82,"#D0A058","red br .75") + O(134,146,18,10,"butter",null,-36) + rep(16,i=>C(120+(i*37)%96,140+(i*29)%104,1.6,"clay")) + P("M150 108L166 118L184 106L178 122L190 130L168 128L148 132L156 120Z","moss")
  + C(248,296,62,"#D0A058","red br .6")+C(248,296,54,"pale") + rep(8,i=>G(`translate(248 296) rotate(${i*45})`,P("M0-6L-15-42Q0-54 15-42Z","#E0BE78","red t .5")))+C(248,296,4,"pale") + G("translate(96 326)",P("M-54-10Q-50 44 0 46Q50 44 54-10Q0 12-54-10Z","#D0A058","red b .7")+P("M-54-10Q0 12 54-10Q0-26-54-10Z","pale")+P("M-40-9Q0 5 40-9Q0-18-40-9Z","#E0BE78"))],
];

const FILTERS = `<filter id="ro" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.2" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="st" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="2" seed="9" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.9 0 0 0 -.42" result="a"/><feComposite in="SourceGraphic" in2="a" operator="arithmetic" k1="0" k2="0" k3="0" k4="0" result="z"/><feComponentTransfer in="SourceAlpha" result="sa"><feFuncA type="linear" slope="1"/></feComponentTransfer><feComposite in="sa" in2="a" operator="arithmetic" k2="1" k3="1" k4="-1" result="t"/><feComponentTransfer in="t" result="m"><feFuncA type="linear" slope="9" intercept="0"/></feComponentTransfer><feFlood flood-color="#000" result="fl"/><feComponentTransfer in="SourceGraphic" result="solid"><feFuncA type="linear" slope="60"/></feComponentTransfer><feComposite in="solid" in2="m" operator="in"/></filter>
  <filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .2 0 0 0 0 .14 0 0 0 0 .12 .9 0 0 0 -.4"/></filter>
  <filter id="fleck" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".34" numOctaves="3" seed="12"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 .98 0 0 0 0 .94 5 0 0 0 -3.2"/></filter>`;

window.renderStamp = (i) => {
  const [id, name, , value, draw] = STAMPS[i];
  defs = ""; seen = new Set();
  const art = draw();
  const W = 400, H = 500, r = 7.2, dark = ["night","navy","plum"];
  const n1 = 20, n2 = 25; let holes = "";
  for (let k = 0; k <= n1; k++) holes += `<circle cx="${(k*W)/n1}" cy="0" r="${r}"/><circle cx="${(k*W)/n1}" cy="${H}" r="${r}"/>`;
  for (let k = 1; k < n2; k++) holes += `<circle cx="0" cy="${(k*H)/n2}" r="${r}"/><circle cx="${W}" cy="${(k*H)/n2}" r="${r}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
  ${FILTERS}
  <mask id="perf"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${holes}</g></mask>
  <clipPath id="pic"><rect x="30" y="30" width="340" height="394"/></clipPath>${defs}</defs>
  <g mask="url(#perf)"><rect width="${W}" height="${H}" fill="${K.white}"/>
  <g clip-path="url(#pic)"><g transform="translate(30 24) scale(1 .985)">${art}</g><rect x="30" y="30" width="340" height="394" filter="url(#fleck)" opacity=".5"/></g>
  <text x="31" y="463" font-family="DM Serif Display" font-size="${name.length>12?28:32}" fill="${K.ink}">${name}</text><text x="369" y="463" text-anchor="end" font-family="DM Serif Display" font-size="32" fill="${K.red}">${value}</text>
  <rect width="${W}" height="${H}" filter="url(#paper)" opacity=".22"/></g></svg>`;
};
window.STAMP_LIST = STAMPS.map(([id, name, group]) => ({ id, name, group }));

/* ---------- success illustration: the ticket is on its way ---------- */
const daisy = (x,y,k,r=0) => G(`translate(${x} ${y}) rotate(${r}) scale(${k})`, L("M0 0Q-6 50 2 110","green",6), rep(11,i=>`<g transform="rotate(${i*32.7})">`+O(0,-22,6.5,15,"white","sky b .7")+"</g>"), C(0,0,10,"butter","orange br .7"));
const poppy = (x,y,k,r=0) => G(`translate(${x} ${y}) rotate(${r}) scale(${k})`, L("M0 6Q8 60-2 116","moss",6), O(0,-12,30,20,"red","plum t .7"), O(-17,2,20,18,"red","plum l .7"), O(17,2,20,18,"red","plum r .7"), O(0,8,24,16,"red","plum b .7"), C(0,-2,9,"ink"), rep(7,i=>C(12*Math.cos(i*.9),-2+11*Math.sin(i*.9),1.8,"butter")));
const lavender = (x,y,k,r=0) => G(`translate(${x} ${y}) rotate(${r}) scale(${k})`, L("M0-60Q4 20 0 110","green",5), rep(7,i=>O(-7,-62+i*13,8,6,i%2?"blue":"peri","night b .6",35)+O(7,-62+i*13,8,6,i%2?"peri":"blue","night b .6",-35)));
const post = () => G("translate(0 0)",
  P("M-9 0H15L17 230H-11Z","bark","ink r .9"),
  // box: barrel, front, open door
  P("M-92-118Q-92-196-20-196H132Q190-190 190-118V6H-92Z","red","plum b .9"), P("M-92-118Q-92-196-32-196T28-118V6H-92Z","wine","plum br .8").replace("<g ","<g opacity='.55' "),
  P("M-82-114Q-82-184-32-184T18-114V-4H-82Z","ink","plum t .5"),
  G("translate(-34-52) rotate(-9)", R(-46,-30,92,60,"white","clay br .5"), L("M-46-30L0 6L46-30","rose",2.6)),
  P("M-92 6H28L6 34H-118Z","red","plum b .7"), L("M40-172H150","blush",5,.55),
  R(120,-150,8,62,"butter","orange r .7"), P("M124-150H170V-116H124Z","butter","orange r .8"));
const mail = () => G("rotate(-8)", R(-62,-40,124,80,"white","clay br .55",3), rep(8,i=>P(`M${-62+i*16} -40h8l-6 8h-8Z`,i%2?"red":"sky")+P(`M${-56+i*16} 32h8l-6 8h-8Z`,i%2?"sky":"red")), R(30,-26,20,25,"red","plum b .7"), L("M-46 2H-2M-46 14H-12","rose",3), L("M-4-20q6-5 12 0t12 0M-4-12q6-5 12 0t12 0","ink",1.8,.7));
window.renderSuccess = (part) => {
  defs = ""; seen = new Set();
  const W = 1000, H = 800;
  let art;
  if (part === "scene") {
    const oval = "M500 96C742 82 906 226 902 410C898 600 742 706 492 704C252 702 96 590 98 404C100 214 262 104 500 96Z";
    art = `<clipPath id="ov"><path d="${oval}"/></clipPath><g filter="url(#ro)"><g clip-path="url(#ov)">`
      + shape(`rect width="1000" height="800"`, K.sky, "pale b .95") + C(604,330,150,"butter","orange br .75") + cloud(260,238,1.5,"white","sky b .5") + cloud(780,196,1.15,"white","sky b .5") + cloud(470,176,.7,"white","sky b .5")
      + P("M60 512Q210 404 380 478T720 440T960 498V800H60Z","sage","moss b .7") + P("M60 566Q260 486 500 548T960 530V800H60Z","green","forest b .75") + P("M60 640Q300 566 560 622T960 604V800H60Z","moss","forest b .9")
      + rep(6,i=>P(`M${150+i*20+(i>2?560:0)} ${474-(i%3)*8}l12-46l12 46Z`,"moss","forest r .8")) + P("M430 800Q470 700 590 640Q640 616 612 590Q700 612 650 660Q560 716 560 800Z","blush","clay b .6")
      + bird(360,190,1.5) + bird(406,212,1.1) + `</g></g>`
      + G("translate(640 500) scale(1.12)", post())
      + daisy(420,640,1,-6)+daisy(478,672,.78,8)+poppy(372,664,1.05,4)+poppy(792,664,1.1,-5)+lavender(326,666,1,-8)+lavender(846,654,1.05,7)+daisy(742,690,.85,-3)+poppy(538,696,.72,6)+lavender(902,684,.8,14)+daisy(276,690,.72,-14);
  } else {
    // a swallow-tailed dove with the envelope in its beak, flying right
    art = G("translate(500 400) scale(1.9)",
      P("M-62 18Q-128 6-176 34Q-140 34-128 42Q-150 52-166 74Q-112 62-66 46Z","white","sky l .9"),
      P("M-10-6Q-66-86-150-104Q-112-70-108-56Q-134-62-150-58Q-104-30-86-10Q-60 12-14 18Z","fog","peri tl .9"),
      P("M-74 26Q-34-14 28-8Q52-34 82-24Q104-14 98 8Q88 30 60 36Q10 74-74 46Z","white","sky b .85"),
      P("M22 0Q14-76-34-138Q-32-104-42-92Q-52-108-66-114Q-52-58-44-34Q-32 6-2 18Z","white","sky tl .85"),
      L("M-24-76Q-12-40 2-14M-42-82Q-28-40-10-8","sky",3), C(78,-6,4,"ink"), P("M96-6L118 2L97 10Z","orange","red b .7"),
      G("translate(142 44) scale(.78)", mail()), L("M112 4L124 18","orange",3));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${FILTERS}${defs}</defs>${art}</svg>`;
};
