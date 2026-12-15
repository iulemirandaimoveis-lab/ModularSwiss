"""Parse Alto Bellevue content stream into per-layer geometry and texts."""
import re, json, sys, pickle

src = sys.argv[1]
t = open(src).read()

tok_re = re.compile(r'<[0-9a-fA-F]*>|/[^\s/\[\]<>()]+|[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?|[A-Za-z\'"*]+|\[|\]')
toks = tok_re.findall(t)

def mul(a, b):  # a then b  (PDF: [a] x [b])
    return [a[0]*b[0]+a[1]*b[2], a[0]*b[1]+a[1]*b[3],
            a[2]*b[0]+a[3]*b[2], a[2]*b[1]+a[3]*b[3],
            a[4]*b[0]+a[5]*b[2]+b[4], a[4]*b[1]+a[5]*b[3]+b[5]]

def ap(m, x, y):
    return (m[0]*x+m[2]*y+m[4], m[1]*x+m[3]*y+m[5])

I = [1, 0, 0, 1, 0, 0]
ctm = I[:]
stack = []
ocstack = []
cur_oc = None
operands = []
path = []  # list of subpaths, each list of points
sub = None
out = {'paths': [], 'texts': []}
tm = None
# skip the first two cm (page transforms) – we want internal units: handle by resetting after them
cm_count = 0

def flatten(p0, p1, p2, p3, n=8):
    pts = []
    for i in range(1, n+1):
        s = i/n; u = 1-s
        pts.append((u**3*p0[0]+3*u*u*s*p1[0]+3*u*s*s*p2[0]+s**3*p3[0],
                    u**3*p0[1]+3*u*u*s*p1[1]+3*u*s*s*p2[1]+s**3*p3[1]))
    return pts

for tk in toks:
    if tk[0] in '-+.0123456789' or tk[0] in '</[]':
        operands.append(tk); continue
    op = tk
    a = operands; operands = []
    if op == 'BDC':
        ocstack.append(a[-1][1:] if a else None); cur_oc = ocstack[-1]
    elif op == 'EMC':
        if ocstack: ocstack.pop()
        cur_oc = ocstack[-1] if ocstack else None
    elif op == 'q':
        stack.append(ctm[:])
    elif op == 'Q':
        ctm = stack.pop() if stack else I[:]
    elif op == 'cm':
        cm_count += 1
        v = [float(x) for x in a[-6:]]
        if cm_count <= 2:
            continue  # ignore page-level transforms
        ctm = mul(v, ctm)
    elif op == 'm':
        x, y = float(a[-2]), float(a[-1])
        sub = [ap(ctm, x, y)]; path.append(sub)
    elif op == 'l':
        x, y = float(a[-2]), float(a[-1])
        if sub is not None: sub.append(ap(ctm, x, y))
    elif op == 'c':
        v = [float(x) for x in a[-6:]]
        if sub:
            p0 = sub[-1]
            sub.extend(flatten(p0, ap(ctm, v[0], v[1]), ap(ctm, v[2], v[3]), ap(ctm, v[4], v[5])))
    elif op == 're':
        x, y, w, h = [float(v) for v in a[-4:]]
        sub = [ap(ctm, x, y), ap(ctm, x+w, y), ap(ctm, x+w, y+h), ap(ctm, x, y+h), ap(ctm, x, y)]
        path.append(sub)
    elif op == 'h':
        if sub: sub.append(sub[0])
    elif op in ('S', 's', 'f', 'F', 'f*', 'B', 'B*', 'b', 'b*', 'n'):
        if op != 'n':
            out['paths'].append({'oc': cur_oc, 'op': op, 'subs': [s for s in path if len(s) > 1]})
        path = []; sub = None
    elif op == 'Tm':
        tm = [float(x) for x in a[-6:]]
    elif op == 'Tj':
        hx = a[-1][1:-1]
        s = ''.join(chr(int(hx[i:i+4], 16)+29) for i in range(0, len(hx), 4))
        pos = ap(ctm, tm[4], tm[5]) if tm else None
        out['texts'].append({'oc': cur_oc, 's': s, 'pos': pos, 'tm': tm})

pickle.dump(out, open(sys.argv[2], 'wb'))
from collections import Counter
print(Counter((p['oc'], p['op']) for p in out['paths']))
print(len(out['texts']))
for oc in ['oc5', 'oc9', 'oc13', 'oc4', 'oc7', 'oc11']:
    print(oc, [x['s'] for x in out['texts'] if x['oc'] == oc][:40])
print([x['s'] for x in out['texts'] if x['oc'] == 'oc16'][:30])
print([x['s'] for x in out['texts'] if x['oc'] == 'oc17'][:10])
