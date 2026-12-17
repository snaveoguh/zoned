"""Backwards five-panel, cut denim brim and sun-bleached coils."""

def five_panel():
    from math import sin, cos, pi, sqrt
    from random import Random
    from mathutils import Vector
    rng = Random(51)
    ink = "181319"
    ochre = "f2a549"
    chalk = "ffd28b"
    orange = "ff6017"

    def batch():
        verts, faces, rgb = [], [], []

        def grid(m, n, surface, back=False):
            start = len(verts)
            for j in range(n+1):
                for i in range(m+1):
                    p, col = surface(i/m, j/n)
                    verts.append(tuple(p))
                    rgb.append(col)
                    if i and j:
                        r = start + j*(m+1) + i
                        f = (r-m-2, r-m-1, r, r-1)
                        faces.append(f[::-1] if back else f)

        def stroke(points, width, color, sides=4):
            # Follow the curve with a parallel-transported polygonal nib.
            ps = list(map(Vector, points))
            rings = []
            last = None
            for j, p in enumerate(ps):
                tangent = (ps[min(j+1,len(ps)-1)]-ps[max(0,j-1)]).normalized()
                if last is None:
                    last = tangent.orthogonal().normalized()
                b = tangent.cross(last).normalized()
                u = b.cross(tangent)
                rings.append((u,b))
                last = u
            def place(f, t):
                i = round(t*(len(ps)-1))
                u,b = rings[i]
                r = width(t) if callable(width) else width
                c = color(t) if callable(color) else color
                return ps[i] + r*(u*cos(2*pi*f)+b*sin(2*pi*f)), c
            grid(sides,len(ps)-1,place)

        def flush(name):
            mesh(name, verts, faces, rgb, 'Skull')

        return grid, stroke, flush

    grid, stroke, flush = batch()

    def rim(a,y=1.716,r=1):
        return Vector((.101*r*sin(a), y+.004*sin(a)-.003*cos(a),.122*r*cos(a)-.004))
    profile = [(1.712, .951),(1.715,1.01),(1.722,1.015),
               (1.754,1.006),(1.779,.925),(1.803,.66),(1.814,.37),(1.818,.012)]
    def crown(a,k):
        y,r=profile[k]
        r += sin(a*6+.2*k)*.012 + sin(a*12+k*.77)*.005 if k<6 else 0
        return rim(a,y,r)
    shades = [ink, "30303a", "1f202c", "36333a", "24242d", "302f36", "47414a", "433a3d"]
    grid(40,7,lambda u,v:(crown(u*2*pi,round(v*7)),shades[round(v*7)]))
    for a in [-2.3,-.74,.74,2.3]:
        path = [crown(a,k)+Vector((.0006*sin(a),.0005,-.0001+.0006*cos(a))) for k in range(1,8)]
        stroke(path,.0014,ink)
        stroke([p+Vector((.0018*cos(a),.0003,-.0018*sin(a))) for p in path],.00072,'867263')
    for a in [-1.66,-1.39,1.66,1.39]:
        p = rim(a,1.752,1.015)
        stroke([p+Vector((0,.0034*sin(i*pi/4),.0034*cos(i*pi/4))) for i in range(9)],.001,'b58857')
        stroke([p,p+Vector((.001*sin(a),0,0))],.0029,ink,7)

    # Cutout and bright perforated adjustment tab facing forward.
    grid(16,1,lambda u,t:(rim((u-.5)*1.02,1.719+t*(.008+.025*sqrt(max(0,1-(u*2-1)**2))),1.047),ink))
    grid(20,1,lambda u,v:(rim((u-.5)*1.37,1.714+.019*v,1.059),orange if v else 'c93d12'))
    stroke([rim((i/20-.5)*1.37,1.733,1.061) for i in range(21)],.00081,ochre)
    for i in range(7):
        a=-.46+i*.125
        p=rim(a,1.723,1.063)
        stroke([p,p+Vector((.001*sin(a),0,.001*cos(a)))],.00315,ink,7)
    for a in [.415,.529]:
        stroke([rim(a,y,1.071) for y in (1.712,1.736)],.0023,ochre)
    for y in [1.712,1.736]:
        stroke([rim(a,y,1.071) for a in (.415,.529)],.002,ochre)
    flush('Five panel · crown and adjuster')

    grid, stroke, flush = batch()
    def bill(u,t):
        x=2*u-1
        return Vector((.098*x*(1-.12*t**4),
                       1.727-.019*x*x-.011*t+.004*x,
                       -.031-.162*t+.036*t*x**4))
    grid(18,4,lambda u,v:(bill(u,v), '4a4041' if v==1 else '25232a'))
    grid(18,4,lambda u,v:(bill(u,v)-Vector((0,.005,0)),ink), True)
    edge = [bill(0,i/4) for i in range(4)]+[bill(i/18,1) for i in range(19)]+[bill(1,1-i/4) for i in range(1,5)]
    stroke([p-Vector((0,.002,0)) for p in edge],.0033,ink)
    for k in range(2):
        stroke([bill(i/18,.935-.075*k)+Vector((0,.0007,0)) for i in range(19)],.00068,'aa8563' if not k else '6b5951')
    # Small hand-painted, sun-faded double wave on the rear panel.
    for k in range(2):
        stroke([rim(pi+.36*(i/12-.5),1.739+.008*k+.004*sin(i*.52),1.033) for i in range(13)],
               lambda t:.0006+.0019*sin(t*pi), 'f4c99e')
    flush('Five panel · salt wave brim')

    grid, stroke, flush = batch()
    # Tightly clipped sides below the cap, loose coils breaking the silhouette.
    def fleece(a,t):
        lower = 1.653+.046*cos(a)+.006*sin(a*12)
        r=.942+.034*sin(17*a)*sin(t*pi)-.12*(1-t)*max(0,-cos(a))
        return rim(a,lower+(1.732-lower)*t,r)
    grid(48,4,lambda u,v:(fleece(u*2*pi,v),ink if v>.3 else '362425'))
    for i in range(49):
        a = (i+rng.random()*.5)*2*pi/49
        base = fleece(a,0)
        base.y=max(base.y,1.669-.062*max(0,-cos(a)))
        h=min(.045,1.717-base.y)
        strand=[]
        bleach=i%3==0 or rng.random()<.2
        for j in range(10):
            t=j/9
            phi = 8*t+i
            offset=.009*sin(phi)+.008*t
            p=base+Vector((.008*cos(a)*cos(phi)+offset*sin(a),
                           h*(1-t)+.005*sin(phi)-.009*t,
                           -.008*sin(a)*cos(phi)+offset*cos(a)))
            if i==4: p.y-=.018*t
            strand.append(p)
        stroke(strand,lambda t:.011*(1-.35*t-.6*t**7),
               lambda t:ink if t<.56 or not bleach else ('a96b3e' if t<.75 else chalk),5)
        if bleach:
            stroke([p+Vector((.008*sin(a),.001,.008*cos(a))) for p in strand[3:]],
                   lambda t:.0019*(1-.93*t),ochre)
    flush('Salt curls · bleached ends')

five_panel()
