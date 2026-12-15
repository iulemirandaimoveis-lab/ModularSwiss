import pickle, sys, math, json, re
from shapely.geometry import LineString, Point, Polygon, MultiLineString
from shapely.ops import unary_union, polygonize
from shapely.strtree import STRtree

g = pickle.load(open(sys.argv[1], 'rb'))
paths, texts = g['paths'], g['texts']

def lines(ocs, ops=('S',)):
    out = []
    for p in paths:
        if p['oc'] in ocs and p['op'] in ops:
            for s in p['subs']:
                if len(s) > 1:
                    out.append(LineString(s))
    return out

import os
EXT=float(os.environ.get('EXT','0'))
def extend(l):
    c=list(l.coords)
    def ex(a,b):
        dx,dy=a[0]-b[0],a[1]-b[1]; n=math.hypot(dx,dy) or 1
        return (a[0]+dx/n*EXT,a[1]+dy/n*EXT)
    if len(c)>=2 and c[0]!=c[-1]:
        c[0]=ex(c[0],c[1]); c[-1]=ex(c[-1],c[-2])
    return LineString(c)
L = [extend(l) for l in lines({'oc4', 'oc8', 'oc21'}) + lines({'oc2'}, ('S',))]
print('segments', len(L))
noded = unary_union(MultiLineString([list(l.coords) for l in L]))
faces = list(polygonize(noded))
print('faces', len(faces))

# lot markers: circle centers on oc16
circles = []
for p in paths:
    if p['oc'] == 'oc16' and p['op'] == 'S':
        pts = p['subs'][0]
        cx = sum(x for x, _ in pts) / len(pts); cy = sum(y for _, y in pts) / len(pts)
        r = max(math.dist((cx, cy), q) for q in pts)
        circles.append((cx, cy, r))
nums = [x for x in texts if x['oc'] == 'oc16']
areas = [x for x in texts if x['oc'] == 'oc17']
qtexts = [x for x in texts if x['oc'] == 'oc5' and re.fullmatch(r'[A-P]', x['s'])]
print('circles', len(circles), 'nums', len(nums), 'areas', len(areas), 'quadras', len(qtexts))

# match number text to nearest circle
markers = []
for n in nums:
    tx, ty = n['pos']
    c = min(circles, key=lambda c: math.dist((tx, ty), c[:2]))
    markers.append({'n': int(n['s']), 'pt': c[:2], 'd': math.dist((tx, ty), c[:2])})
print('max text-circle dist', max(m['d'] for m in markers))

tree = STRtree(faces)
res = []
miss = 0
for m in markers:
    P = Point(m['pt'])
    cand = [faces[i] for i in tree.query(P) if faces[i].contains(P)]
    if not cand:
        miss += 1; res.append(None); continue
    res.append(min(cand, key=lambda f: f.area))
print('missing', miss)
import collections
dup = collections.Counter(id(f) for f in res if f is not None)
print('faces with >1 marker', sum(1 for v in dup.values() if v > 1))

# quadra polygons: union of oc2 filled triangles
tri = []
for p in paths:
    if p['oc'] == 'oc2' and p['op'] in ('b', 'f', 'b*', 'f*'):
        for s in p['subs']:
            if len(s) >= 4:
                pg = Polygon(s)
                if pg.is_valid and pg.area > 0: tri.append(pg)
qu = unary_union([t.buffer(0.5) for t in tri])
qpolys = list(qu.geoms) if hasattr(qu, 'geoms') else [qu]
print('quadra blobs', len(qpolys), sorted(int(q.area) for q in qpolys)[-20:])
pickle.dump({'markers': markers, 'res': res, 'qpolys': qpolys, 'qtexts': qtexts, 'areas': areas, 'faces': faces}, open(sys.argv[2], 'wb'))
