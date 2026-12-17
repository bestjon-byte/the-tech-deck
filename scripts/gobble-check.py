# 🤪 Gobbledygook phrase checker
#
# Checks every 'Real phrase|Gobbledygook' line in src/games/words/gobblePhrases.js:
#   • does the gobbledygook SOUND like the answer? (CMU pronouncing dictionary,
#     made roughly British: no "r" after vowels, so "Pole Lab Air" ≈ polar bear)
#   • is every word a REAL word? (no "Ah", "Ee", "Tah")
#   • does it avoid the answer's own words, and things that LOOK like them?
# A ✗ isn't always wrong (the dictionary is American and misses some words —
# add them to EXTRA), but read each one and fix the giveaways.
#
# Setup once:   python3 -m venv /tmp/gv && /tmp/gv/bin/pip install cmudict
# Run:          /tmp/gv/bin/python scripts/gobble-check.py
import sys, re, itertools, cmudict
D = cmudict.dict()
EXTRA = {k: v.split() for k, v in {
 'fuchsia':'F Y UW SH AH','inking':'IH NG K IH NG','fortnite':'F AO R T N AY T','kart':'K AA R T',"pokémon":'P OW K EY M AA N',
 'gruffalo':'G R AH F AH L OW','roblox':'R AA B L AA K S','incredibles':'IH N K R EH D AH B AH L Z','hakuna':'HH AH K UW N AH',
 'matata':'M AH T AA T AH',"livin'":'L IH V IH N','incy':'IH N S IY','wincy':'W IH N S IY','meerkat':'M IH R K AE T',
 'crumpets':'K R AH M P IH T S','pasty':'P AE S T IY','budgerigar':'B AH JH ER IY G AA R','yaws':'Y AO Z','sinew':'S IH N Y UW',
 'wrings':'R IH NG Z','mump':'M AH M P','weal':'W IY L','roo':'R UW','murrain':'M AH R IH N','owt':'AW T','oast':'OW S T',
 'bling':'B L IH NG','chomper':'CH AA M P ER','aweigh':'AH W EY','muss':'M AH S','fiche':'F IY SH','tung':'T AH NG',
 'pita':'P IY T AH','neeson':'N IY S AH N','gromit':'G R AA M IH T','wean':'W IY N','yon':'Y AA N','gupta':'G UH P T AH','libre':'L IY B R AH','livin':'L IH V IH N',
 'eastenders':'IY S T EH N D ER Z','gaiter':'G EY T ER','nein':'N AY N','missal':'M IH S AH L','dekker':'D EH K ER',
}.items()}
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
FILLER = {'ah','uh','ee','tah','ar','er','um','eh','oh','oo','ov','pov','dah','duh','huh','bah','gah','nah','ho'}
def prons(w):
    w = w.lower().strip(".,!?'\"")
    if w in EXTRA: return [EXTRA[w]]
    if w in D: return [[p.rstrip('012') if p[:-1] not in ('ER',) else ('ER' if p.endswith('1') else 'AH') for p in pr] for pr in D[w][:2]]
    if w.endswith("'s") and w[:-2] in D: return [[p.rstrip('012') for p in pr] + ['Z'] for pr in D[w[:-2]][:1]]
    return None
def brit(ph):
    out = []
    for i, p in enumerate(ph):
        nxt = ph[i+1] if i+1 < len(ph) else None
        if p == 'R' and (nxt is None or nxt not in VOW) and out and out[-1] in VOW | {'ER'}: continue  # non-rhotic
        if p == 'ER': p = 'AH'
        if p == 'AO': p = 'AA'
        out.append(p)
    return out
PAIRS = [set(x.split()) for x in ['P B','T D','K G','F V','S Z','SH ZH','CH JH','TH DH','M N NG','AA AO AH','IH IY','UH UW','EH AE','L R']]
def sub(a, b):
    if a == b: return 0
    if any(a in s and b in s for s in PAIRS): return 0.35
    if (a in VOW) and (b in VOW): return 0.6
    return 1
def dist(a, b):
    n, m = len(a), len(b)
    d = [[0]*(m+1) for _ in range(n+1)]
    for i in range(n+1): d[i][0] = i*0.8
    for j in range(m+1): d[0][j] = j*0.8
    for i in range(1, n+1):
        for j in range(1, m+1):
            d[i][j] = min(d[i-1][j]+0.8, d[i][j-1]+0.8, d[i-1][j-1]+sub(a[i-1], b[j-1]))
    return d[n][m]
def stream(words):
    opts = []
    for w in words:
        p = prons(w)
        if p is None: return None, w
        opts.append(p)
    return [brit(sum(c, [])) for c in itertools.islice(itertools.product(*opts), 64)], None
def words(s): return [w for w in re.split(r"[\s\-]+", s.replace(',', '')) if w]
def letters(s): return re.sub('[^a-z]', '', s.lower())
def tri(s): return {s[i:i+3] for i in range(len(s)-2)}
bad = 0
rows = []
import os
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'src', 'games', 'words', 'gobblePhrases.js')
for line in open(SRC):
    line = line.strip()
    if not line or '|' not in line or line.startswith(('#', '/', 'const', 'export', 'c.', '.')): continue
    real, gob = [x.strip() for x in line.split('|')[:2]]
    rw, gw = words(real), words(gob)
    probs = []
    rs, miss = stream(rw)
    if miss: probs.append(f'no pron: {miss}')
    gs, miss2 = stream(gw)
    if miss2: probs.append(f'not a word: {miss2}')
    score = None
    if rs and gs:
        score = min(dist(a, b) / max(len(a), 1) for a in rs for b in gs)
        if score > 0.42: probs.append(f'sounds off {score:.2f}')
    rset = {letters(w) for w in rw if len(letters(w)) >= 3}
    for w in gw:
        lw = letters(w)
        if lw in rset: probs.append(f'answer word: {w}')
        elif len(lw) >= 4 and any(lw[:4] == r[:4] for r in rset): probs.append(f'looks like answer: {w}')
        if lw in FILLER: probs.append(f'filler: {w}')
    sim = len(tri(letters(real)) & tri(letters(gob))) / max(1, len(tri(letters(real)) | tri(letters(gob))))
    if sim > 0.35: probs.append(f'spelling too close {sim:.2f}')
    if probs: bad += 1
    rows.append((real, gob, score, sim, probs))
for real, gob, score, sim, probs in rows:
    flag = '  ✗ ' + '; '.join(probs) if probs else ''
    print(f"{'' if score is None else f'{score:.2f}'} {sim:.2f}  {real} | {gob}{flag}")
print(f'\n{len(rows)} lines, {bad} flagged', file=sys.stderr)
