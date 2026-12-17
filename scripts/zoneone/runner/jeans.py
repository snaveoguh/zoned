"""Cut on the bias. Vertex colours carry the ink, wear and reverse of each tuck."""

def denim():
    from math import pi, sin, cos

    # Height, half width, half depth, centre, pitch across leg, depth skew,
    # dye. Each group of three tight rows rolls the cloth over a dark edge.
    cuts = [
        (.103,.059,.064,.099,.002,-.002,'282839'),
        (.112,.069,.071,.099,.002,-.002,'938b79'),
        (.124,.071,.073,.099,.002,-.002,'696974'),
        (.128,.068,.074,.099,.002,-.002,'393847'),
        (.136,.081,.086,.101,.003,-.003,'353344'),
        (.152,.095,.103,.103,.006,-.002,'999282'),
        (.178,.092,.097,.103,.014,.004,'76767a'),
        (.190,.080,.091,.102,.016,.005,'434053'),
        (.193,.092,.104,.109,.016,.005,'282633'),
        (.209,.100,.108,.113,.015,.002,'85838a'),
        (.254,.105,.110,.114,-.014,-.014,'777986'),
        (.278,.097,.093,.114,-.025,-.017,'454359'),
        (.281,.103,.107,.114,-.025,-.017,'302d42'),
        (.294,.116,.116,.118,-.025,-.017,'969492'),
        (.336,.105,.108,.116,-.015,.002,'717586'),
        (.404,.100,.105,.112,.042,.012,'505467'),
        (.420,.084,.094,.105,.049,.015,'38384d'),
        (.426,.103,.110,.111,.049,.015,'888997'),
        (.474,.098,.106,.109,.019,.016,'777b88'),
        (.519,.092,.092,.106,-.015,.012,'444257'),
        (.525,.108,.115,.112,-.015,.012,'878993'),
        (.557,.108,.111,.114,-.034,.015,'777781'),
        (.631,.098,.104,.106,-.065,.006,'515467'),
        (.642,.094,.102,.104,-.066,.006,'343649'),
        (.649,.104,.115,.106,-.066,.006,'8a8b94'),
        (.719,.103,.115,.099,-.032,-.008,'70727f'),
        (.755,.100,.117,.094,-.019,-.010,'616475'),
        (.803,.101,.120,.088,-.008,-.008,'4f5265'),
        (.852,.096,.121,.086,.000,-.006,'696d7d'),
        (.892,.090,.112,.084,.000,-.004,'5b5e72'),
        (.915,.082,.104,.080,.000,-.002,'4a4b60'),
        (.924,.082,.104,.080,.000,-.002,'252538'),
        (.929,.084,.106,.080,.000,-.002,'86827e'),
        (.956,.080,.101,.080,.000,-.002,'565567'),
        (.962,.081,.102,.080,.000,-.002,'898578'),
        (.970,.080,.101,.080,.000,-.002,'373342'),
        (.972,.058,.075,.064,.000,-.002,'222031'),
    ]
    def shade(c, v):
        return ''.join('%02x'%min(255, int(int(c[j:j+2],16)*v)) for j in (0,2,4))

    # Outseam is column 8. The inside half closes into the crotch seam.
    for side,leg in [(-1,'L'),(1,'R')]:
        verts,faces,dyes,bones=[],[],[],[]
        N=24
        def append(p,c,b):
            verts.append(p)
            dyes.append(c)
            bones.append(b)
            return len(verts)-1
        def face(a,b,c):
            faces.append((a,b,c) if side>0 else (a,c,b))
        for row,(y,w,d,cx,sy,dy,color) in enumerate(cuts):
            rise=max(0,min(1,(y-.743)/.1))
            r=side*(.135*sin(13*y)+.14*cos(25*y))*(1-rise)
            for i in range(N):
                a=(i-8)*2*pi/N+pi/2+r
                x,z=sin(a),cos(a)
                phase=side*1.5+y*14
                pleat=sin(a*5+phase)+.6*cos(a*8-y*22)+.6*sin(3*a+17*y)
                k=(.019 if y<.13 else .066)*(1-rise)
                radius=1+pleat*k
                sx=cx+x*w*radius
                sz=z*d*radius
                lean=.9 if side>0 else -.72
                # Folds fan from one seam and die away at the other.
                crease=cos(a*2+side*1.9+8*y)
                sway=(1-rise)*max(0,min(1,(y-.122)/.14))
                cx_shift=.013*sin(17*y+side)*sway
                sx+=cx_shift
                sz+=.014*sway*sin(y*16+side)
                shear=.046*sway*(sin(a+side*1.28)*sin(11*y)+.4*crease)
                py=y+shear+lean*sy*x+dy*z+.004*pleat*(1-rise)
                if i<=16:
                    u=i*pi/16
                    tx=(w+cx)*sin(u)
                    tz=(d+.008)*cos(u)
                else:
                    tx=0
                    tz=(d+.008)*(i-20)/4
                sx=sx*(1-rise)+rise*tx
                sz=sz*(1-rise)+rise*tz
                if y<.744: sx=max(.002,sx)
                if y<.442: sz-=.004
                elif y<.80: sz+=.008
                fade=max(0,min(1,(py-.45)/.096))
                belt=max(0,min(1,(py-.775)/.117))
                if i>16: belt=max(belt,rise)
                weights={leg+'Knee':1-fade, leg+'Hip':fade*(1-belt), 'Pelvis':belt*fade}
                weights={b:s for b,s in weights.items() if s>0}
                ink=.97+pleat*.099 if not rise else .97+.05*sin(4*a+side)
                if .14<y<.78:
                    # Broken slashes of shadow and contrasting seam wear.
                    ink*=.89+.23*crease
                    factor=max(.0,min(1,.57+.53*sin(a*2+6*y+side)))
                    color_here=''.join('%02x'%round(int(color[q:q+2],16)*factor+int('73747c'[q:q+2],16)*(1-factor)) for q in (0,2,4))
                else:color_here=color
                if i in (7,9):ink*=.79
                if i==8:ink*=1.11
                if i>16:ink*=.66
                append((side*sx,py,sz),shade(color_here,ink),weights)
                if row and (i<16 or rise<1 or cuts[row-1][0]<.843):
                    a=(row-1)*N+i
                    b=(row-1)*N+(i+1)%N
                    face(a,b,b+N)
                    face(a,b+N,a+N)
        def raised(row,i,amount):
            a=row*N+i
            x,y,z=verts[a]
            return (x+side*amount*sin(i*pi/16),y,z+amount*cos(i*pi/16))
        # Graphic strips stay on the same skin weights as the panel below.
        def tape(name,ids,amount,col,wide):
            begin=len(verts)
            for j,(row,i) in enumerate(ids):
                p=raised(row,i,amount)
                q=raised(row,i+1,amount)
                b=bones[row*N+i]
                append(p,col,b)
                append(tuple(a+(z-a)*wide for a,z in zip(p,q)),col,b)
                if j:
                    a=begin+2*j-2
                    face(a,a+1,a+3)
                    face(a,a+3,a+2)
        tape('outer',[(j,8) for j in range(3,33)],.0015,'332f3f',.114)
        tape('salt',[(j,9) for j in range(13,29)],.0015,'aba18a',.055)
        for i in (3,9,14):
            tape('loop',[(j,i) for j in range(30,36)],.003,'373644',.59)
        # Large back patch pocket, turned facing and contrast topstitch.
        start=len(verts)
        for row in range(27,31):
            for i in range(10,16):
                x,y,z=raised(row,i,.004)
                if row==27:y+=.012*abs(12.5-i)-.012
                append((x,y,z),['323243','535668','606477','313247'][row-27],bones[row*N+i])
                if i>10 and row>27:
                    a=len(verts)-8
                    face(a,a+1,a+7)
                    face(a,a+7,a+6)
        for i in (10,14):
            tape('topstitch',[(j,i) for j in range(28,31)],.0053,'afa384',.064)
        mesh('Saltwash '+leg,verts,faces,dyes,bones)
    oval('Fly stud',(0,.945,.114),(.008,.008,.003),'dba766','Pelvis')
    hip='RHip'
    line('Signal cord',[(.147,.926,.055),(.174,.899,.086),(.206,.852,.092),
                       (.201,.785,.087),(.22,.689,.077),(.216,.65,.062)],
         .0045,'ff671b',hip)
    line('Orange knot',[(.178,.896,.083),(.193,.908,.097),(.211,.862,.095)],
         .0036,'ff7622',hip)
    line('Cord shoe',[(.216,.655,.063),(.214,.636,.054)],.005,'28222b',hip)
denim()
