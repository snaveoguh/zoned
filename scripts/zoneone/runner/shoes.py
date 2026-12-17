"""Hand-drafted split-soled deck shoes. Dimensions below in millimetres."""

def deck_shoe(side, joint):
    ink, gum, clay, chalk, sun = '261d26', '815634', 'b99870', 'ead5ad', 'fff0ce'

    def p(x, y, z):
        return ((100 + x) * side * .001, y * .001, z * .001)

    def seam(points, w=1, c=ink):
        line('Deck stitching', [p(*v) for v in points], .001 * w, c, joint)

    # Sections run from heel to toe. The tread rolls up at both ends.
    shape = [(-94,29,8,93),(-84,47,3,114),(-60,55,3,124),
             (-26,56,3,126),(5,50,5,124),(24,50,9,120),
             (53,55,6,107),(82,62,3,92),(111,66,3,77),
             (129,67,4,69),(146,65,5,68),(164,58,8,65),
             (181,46,13,60),(191,28,19,53),(195,13,25,48)]

    def sweep(name, sections, outline):
        verts, colors, faces = [], [], []
        n = len(outline)
        for k, (z, w, low, high) in enumerate(sections):
            for i, (x, y, tint) in enumerate(outline):
                verts.append(p(x*w, low+y*(high-low), z))
                colors.append(tint)
                if k:
                    a = (k-1)*n+i
                    b = (k-1)*n+(i+1)%n
                    faces.extend([(a,b,b+n),(a,b+n,a+n)])
        base = len(verts)-n
        for i in range(1,n-1):
            faces.extend([(0,i+1,i),(base,base+i,base+i+1)])
        if side < 0:
            faces = [f[::-1] for f in faces]
        mesh(name, verts, faces, colors, joint)

    pad = [(.89,0,ink),(1,.4,ink),(.98,1,gum),(-.98,1,gum),
           (-1,.4,ink),(-.89,0,ink)]
    # Independent forefoot and heel pads leave a gap under the arch.
    for region in (shape[:5],shape[6:]):
        sweep('Split outsole',[(z,w,y,y+10) for z,w,y,h in region],pad)
    sweep('Foam welt',[(z,w,y+8,y+29) for z,w,y,h in shape],
          [(.93,0,clay),(1,.2,chalk),(1,.71,sun),(.96,.93,clay),(.91,1,ink),
           (-.91,1,ink),(-.96,.93,clay),(-1,.71,sun),(-1,.2,chalk),(-.93,0,clay)])
    sweep('Canvas upper',[(z,w,y+23,h) for z,w,y,h in shape],
          [(.93,0,clay),(.94,.32,chalk),(.82,.72,chalk),(.56,.94,sun),(.28,1,chalk),
           (-.28,1,chalk),(-.56,.94,sun),(-.82,.72,chalk),(-.94,.32,clay),(-.93,0,clay)])
    # A black rubber toe groove runs down onto the welt.
    seam([(-13,72,130),(-14,70,146),(-15,66,164),(-15,61,181),
          (-14,53,192),(-11,45,196),(-10,31,196)],2.3)
    seam([(0,17,-95),(0,87,-95),(0,114,-85)],6,ink)
    seam([(0,52,-96),(0,86,-96),(0,116,-85)],3.7,'f77629')
    for s in (-1,1):
        seam([(s*.94*w,y+26,z) for z,w,y,h in shape],1.25)
        seam([(s*49,35,-83),(s*50,72,-60),(s*43,84,-34),
              (s*47,52,2),(s*57,35,63)],1.25,gum)
        seam([(s*55,40,80),(s*63,47,112),(s*48,62,134),
              (s*24,70,132),(0,70,130)],1.2,gum)
        for k in range(3):
            seam([(s*(54+k*2),49,64+9*k),(s*(46+k*2),66,44+9*k)],1.25,clay)
        for k in range(4):
            z = 40 + k*18
            y = 115 - k*9.4
            oval('Eyelet',p(s*25,y-6,z),(.005,.004,.005),ink,joint)
            seam([(s*25,y-5,z),(0,y+1,z+6),(-s*25,y-11,z+14)],2.2,sun)
        for z in (-62,-42,-22,83,103,123,143):
            seam([(s*41,2,z),(s*9,2,z+9)],1.85,gum)


deck_shoe(-1,'LAnkle')
deck_shoe(1,'RAnkle')
