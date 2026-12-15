"""Build public/data/alto-bellevue-lotes.json from the parsed PDF geometry."""
import pickle, math, json, re, sys
from shapely.geometry import Point, LineString, Polygon
from shapely.ops import split

S = 0.04234763834283305  # m por unidade interna (calibrado contra as áreas cotadas)
g = pickle.load(open('ab/geo.pkl', 'rb'))
d5 = pickle.load(open('ab/poly5.pkl', 'rb'))
d60 = pickle.load(open('ab/poly60.pkl', 'rb'))
K = S * S

# ---- lotes únicos, polígono e quadra
qp = d5['qpolys']; qtexts = d5['qtexts']
lab = {}
for t in qtexts:
    for i, q in enumerate(qp):
        if q.contains(Point(t['pos'])): lab.setdefault(i, []).append(t)

def quadra(pt):
    P = Point(pt)
    hit = [i for i, q in enumerate(qp) if q.contains(P) and i in lab]
    if not hit:
        hit = [min(lab, key=lambda i: qp[i].distance(P))]
    ts = lab[hit[0]]
    return min(ts, key=lambda t: math.dist(t['pos'], pt))['s']

seen = set(); lots = []
for (m, f5), (m60, f60) in zip(zip(d5['markers'], d5['res']), zip(d60['markers'], d60['res'])):
    key = (round(m['pt'][0]), round(m['pt'][1]))
    if key in seen: continue
    seen.add(key)
    f, traced = f5, 1
    if f5.area * K > 1000:
        f, traced = f60, 0
    lots.append({'n': m['n'], 'pt': m['pt'], 'f': f, 'traced': traced, 'q': quadra(m['pt'])})

def label_area0(pt):
    # cota de área mais próxima do marcador
    a = min(d5['areas'], key=lambda a: math.dist(a['pos'], pt))
    return float(re.sub(r'[^\d,]', '', a['s']).replace(',', '.'))

# quadras que se fundiram no preenchimento (B/C): separa por componentes de lotes confrontantes
from shapely.ops import unary_union as _uu
multi = {i for i, ts in lab.items() if len(ts) > 1}
for i in multi:
    grp = [l for l in lots if any(qp[i].contains(Point(l['pt'])) for _ in [0])]
    comp = _uu([l['f'].buffer(1) for l in grp])
    comps = list(comp.geoms) if hasattr(comp, 'geoms') else [comp]
    for c in comps:
        t = min(lab[i], key=lambda t: c.distance(Point(t['pos'])))
        for l in grp:
            if c.contains(Point(l['pt'])): l['q'] = t['s']
    print('quadra fundida', [t['s'] for t in lab[i]], 'componentes', len(comps))

# faces compartilhadas (divisa ausente no CAD): divide pela mediatriz dos marcadores
from collections import defaultdict
share = defaultdict(list)
for l in lots: share[id(l['f'])].append(l)
for grp in share.values():
    if len(grp) == 1: continue
    assert len(grp) == 2, [x['n'] for x in grp]
    a, b = grp
    dx, dy = b['pt'][0] - a['pt'][0], b['pt'][1] - a['pt'][1]
    n = math.hypot(dx, dy); ux, uy = dx / n, dy / n
    px, py = -uy * 5000, ux * 5000
    # divide no ponto que reproduz a proporção das áreas cotadas de cada lote
    la = {id(l): label_area0(l['pt']) for l in grp}
    target = la[id(a)] / (la[id(a)] + la[id(b)])
    lo, hi = 0.0, n
    for _ in range(50):
        t = (lo + hi) / 2
        mx, my = a['pt'][0] + ux * t, a['pt'][1] + uy * t
        cut = LineString([(mx - px, my - py), (mx + px, my + py)])
        parts = list(split(a['f'], cut).geoms)
        pa = next((p for p in parts if p.contains(Point(a['pt']))), None)
        if pa is None: break
        if pa.area / a['f'].area < target: lo = t
        else: hi = t
    for l in grp:
        l['f'] = next(p for p in parts if p.contains(Point(l['pt'])))
        l['traced'] = 0

# ---- verificação contra as áreas cotadas
areas = d5['areas']
def label_area(f):
    ins = [a for a in areas if f.contains(Point(a['pos']))]
    if len(ins) != 1: return None
    return float(re.sub(r'[^\d,]', '', ins[0]['s']).replace(',', '.'))
dev = []
for l in lots:
    la = label_area(l['f'])
    l['label'] = la
    if la and abs(la / (l['f'].area * K) - 1) > 0.03:
        dev.append((l['q'], l['n'], la, round(l['f'].area * K, 1))); l['traced'] = 0
print('lotes', len(lots), 'com área cotada', sum(1 for l in lots if l['label']), 'desvio>3%', dev)

# ---- transformação para a vista da prancha (norte da prancha, origem sup. esq., metros)
allpts = [c for l in lots for c in l['f'].exterior.coords]
xs = [p[0] for p in allpts]; ys = [p[1] for p in allpts]
M = 40 / S  # margem de 40 m
Xmax, Ymax = max(xs) + M, max(ys) + M
Xmin, Ymin = min(xs) - M, min(ys) - M
def T(p):
    return (round((Ymax - p[1]) * S, 1), round((Xmax - p[0]) * S, 1))
W = round((Ymax - Ymin) * S, 1); H = round((Xmax - Xmin) * S, 1)

out_lots = []
for l in sorted(lots, key=lambda l: (l['q'], l['n'])):
    f = l['f'].simplify(0.05 / S)
    pts = [T(p) for p in list(f.exterior.coords)[:-1]]
    rect = f.minimum_rotated_rectangle
    rc = list(rect.exterior.coords)
    s1, s2 = math.dist(rc[0], rc[1]) * S, math.dist(rc[1], rc[2]) * S
    w, dd = sorted((s1, s2))
    area = l['label'] if (l['label'] and l['traced']) else round(l['f'].area * K, 1)
    out_lots.append([l['q'], l['n'], round(area, 2), round(w, 1), round(dd, 1), l['traced'], [v for p in pts for v in p]])

quadras = []
for t in sorted(qtexts, key=lambda t: t['s']):
    x, y = T(t['pos']); quadras.append([t['s'], x, y])

FIX = {'IPåS': 'IPÊS', 'LéRIOS': 'LÍRIOS', 'ACæCIAS': 'ACÁCIAS', 'BROM\x82LIAS': 'BROMÉLIAS', 'ORQUéDEAS': 'ORQUÍDEAS', 'ANTñRIOS': 'ANTÚRIOS'}
def fix(s):
    for a, b in FIX.items(): s = s.replace(a, b)
    return s.title().replace(' Dos ', ' dos ').replace(' Das ', ' das ').replace(' Do ', ' do ')
streets = []
for t in g['texts']:
    if t['oc'] != 'oc9': continue
    a, b = t['tm'][0], t['tm'][1]
    ang = math.degrees(math.atan2(-a, -b))
    while ang > 90: ang -= 180
    while ang <= -90: ang += 180
    x, y = T(t['pos'])
    streets.append([fix(t['s']), x, y, round(ang, 1)])

data = {
    'meta': {
        'name': 'Alto Bellevue',
        'source': 'Planta de parcelamento (sem topografia), prancha 07 — Gláucio Brandão Arquitetos / FK Garanhuns Empreendimentos Imobiliários SPE (AutoCAD 2025), escala 1:1000',
        'units': 'm', 'width': W, 'height': H,
        'note': 'Polígonos extraídos das camadas vetoriais do PDF; áreas conferidas com as cotas da planta (±3%). Lotes com divisa estimada estão marcados. Validar com a planta aprovada/registrada antes da venda.',
    },
    'quadras': quadras, 'streets': streets, 'lots': out_lots,
}
json.dump(data, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
print('W,H', W, H, 'streets', len(streets), 'traced0', [(l[0], l[1]) for l in out_lots if not l[5]])
import statistics
print('area med', statistics.median(l[2] for l in out_lots), 'w med', statistics.median(l[3] for l in out_lots), 'd med', statistics.median(l[4] for l in out_lots))
print('w<10', sum(1 for l in out_lots if l[3] < 10), 'w>=12', sum(1 for l in out_lots if l[3] >= 12))
