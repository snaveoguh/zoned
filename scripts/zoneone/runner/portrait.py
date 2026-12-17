"""Runner portrait. Cross sections in millimetres from floor in bind pose.
The brush marks are laid onto the same surface as the head, including the
bridge of the nose and the eye sockets, so they hold up in profile.
"""


def portrait():
    from math import sin, cos, pi
    from bisect import bisect_right
    from random import Random
    rand = Random(8)
    ink = '20141d'
    skull = 'Skull'
    # y, half width, temple, back, then z at the frontal landmarks.
    u = (0, .056, .11, .16, .22, .31, .405, .53, .64, .76, .89, .966, 1)
    rings = [
      (1552,  9, 75, 67, 82,82,82,82,82,82,81,81,81,80,79,77,75),
      (1557, 24, 62, 45, 94,94,94,94,93,93,92,91,89,86,81,73,62),
      (1565, 35, 45, 22, 99,99,99,99,98,97,96,94,91,85,75,61,45),
      (1578, 51, 22, -8, 99,99,98,98,97,95,91,86,80,72,59,42,22),
      (1584, 57, 17,-20, 97,97,97,97,96,94,90,84,79,69,55,36,17),
      (1593, 66, 12,-41,108,108,107,106,105,102,97,88,81,70,52,34,12),
      (1601, 70, 10,-52,108,108,108,107,105,102,99,91,85,76,54,35,10),
      (1612, 74, 10,-64,108,110,109,106,104,102,99,94,90,81,62,39,10),
      (1619, 77,  9,-70,117,116,113,112,111,104,100,97,93,84,65,41,9),
      (1624, 80,  8,-77,129,127,120,117,113,105,102,100,95,86,67,44,8),
      (1631, 82,  7,-81,133,131,124,115,109,105,104,102,99,90,71,47,7),
      (1639, 84,  6,-85,129,127,118,111,108,106,106,105,101,93,74,49,6),
      (1652, 87,  4,-91,120,117,111,105,103,103,104,103,100,92,74,50,4),
      (1666, 87,  3,-95,114,113,109,104,101,102,103,102, 98,89,71,49,3),
      (1674, 86,  3,-97,113,112,110,107,106,106,106,104,100,90,71,49,3),
      (1683, 86,  2,-99,114,114,114,113,112,110,109,106,102,94,74,51,2),
      (1692, 87,  1,-100,111,111,111,111,110,109,108,105,100,92,75,51,1),
      (1718, 89,  0,-101,102,102,102,102,102,101,100,97,91,83,69,45,0),
      (1750, 79, -2,-88, 83,83,83,83,82,81,79,74,69,62,51,35,-2),
      (1775, 54, -2,-61, 57,57,57,56,56,54,52,48,44,38,30,20,-2),
      (1789,  8, -2,-10,  6,6,6,6,6,6,5,5,4,3,2,1,-2),
    ]
    def V(x, y, z):
        return x*.001, y*.001, z*.001

    def depth(x,y):
        def sample(row):
            t=min(1,abs(x)/row[1])
            k=min(len(u)-2,bisect_right(u,t)-1)
            return row[k+4]+(row[k+5]-row[k+4])*(t-u[k])/(u[k+1]-u[k])
        k=min(len(rings)-2,max(0,bisect_right([r[0] for r in rings],y)-1))
        a,b=rings[k:k+2]
        return sample(a)+(sample(b)-sample(a))*(y-a[0])/(b[0]-a[0])

    def loft(name, rows, colors, bone):
        n = len(rows[0])
        faces = []
        for j in range(len(rows)-1):
            for i in range(n):
                a=j*n+i
                b=j*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
        faces.extend((tuple(reversed(range(n))), tuple(range(len(rows)*n-n,len(rows)*n))))
        mesh(name,[v for row in rows for v in row],faces,colors,bone)

    rows, colors=[], []
    for j,(y,w,side,back,*front) in enumerate(rings):
        row=[]
        for i in range(1-len(u),len(u)):
            t=abs(i)
            row.append(V((-1 if i<0 else 1)*u[t]*w,y,front[t]))
            tint='ad623e'
            if t>=10: tint='91452e'
            if t==12: tint='743528'
            if 12<=j<=14 and 3<=t<=9: tint=['a35635','73312a','843e2b'][j-12]
            if j in (10,11) and t in (7,8): tint='c87948'
            if j in (8,9) and t<5: tint='72372b'
            if 10<=j<=14 and t<2: tint='d4814c'
            if j in (4,5) and t<6: tint='803929'
            if j<=1: tint='703328'
            if j>=17: tint='7f3e2c'
            colors.append(tint)
        for i in range(1,16):
            a=i*pi/16
            row.append(V(w*cos(a),y,side+(back-side)*sin(a)))
            colors.append('86412b' if j>8 else '632923')
        rows.append(row)
    loft('Kito • jaw and cheek planes',rows,colors,skull)

    neck=[]; tones=[]
    for y,w,d,z,col in [(1447,73,67,1,'83402d'),(1487,57,56,0,'a55632'),
                         (1545,44,47,4,'964b30'),(1572,43,47,6,'642b22'),
                         (1614,49,52,3,'53211d')]:
        neck.append([V(sin(i*pi/10)*w,y,z+cos(i*pi/10)*d) for i in range(20)])
        tones.extend([col if i not in (4,16,8) else '753124' for i in range(20)])
    loft('Throat',neck,tones,'Spine')

    # Each stroke is an ink ribbon, with a width painted at each knot.
    def stroke(name, s, points, col=ink, lift=.8):
        pts=[]; faces=[]
        for i,(x,y,w) in enumerate(points):
            if i:
                a,b,c=points[i-1]
                steps=max(1,int(max(abs(a-x),abs(b-y))/3))
            else:
                a,b,c=x,y,w
                steps=1
            for j in range(1,steps+1):
                t=j/steps
                X=s*(a+(x-a)*t)
                Y=b+(y-b)*t
                h=max(.06,(c+(w-c)*t)*.5)
                k=len(pts)
                for H in (Y-h,Y+h):
                    pts.append(V(X,H,depth(X,H)+lift))
                if k:
                    f=(k-2,k,k+1,k-1)
                    faces.append(f if X>pts[k-2][0]*1000 else f[::-1])
        mesh(name,pts,faces,col,skull)

    for s in (-1,1):
        # Narrow hostile lids, eye whites and a hand-cut amber iris.
        stroke('Lower eyelid',s,[(12,1661,0),(23,1659,2),(37,1659,2),(57,1669,0)])
        stroke('Sclera',s,[(13,1662,0),(22,1664,7),(32,1666,11.5),(44,1668,10),(54,1670,4),(59,1672,0)],'ffdfb5',1.2)
        cx=34-2*s
        stroke('Iris',s,[(cx+j,1666+.13*j,h) for j,h in [(-7,1),(-5,9),(-2,12),(3,12),(6,9),(7,1)]],'31181b',1.75)
        stroke('Amber',s,[(cx-5,1663,0),(cx-1,1662,3),(cx+3,1663,2),(cx+5,1665,0)],'d47d2c',2.2)
        stroke('Pupil',s,[(cx-4,1667,0),(cx-2,1667,7),(cx+2,1667,7),(cx+4,1667,0)],'140e16',2.5)
        stroke('Catchlight',s,[(cx-4,1668,0),(cx-2,1668,3),(cx,1668,0)],'fff4d5',3.2)
        stroke('Kohl',s,[(10,1660,0),(18,1666,2),(28,1670,3.3),(41,1672,4.4),(52,1673,4.2),(63,1676,0)],ink,3.3)
        stroke('Outer lid',s,[(44,1663,0),(53,1668,1.8),(61,1674,0)],ink,1.8)
        stroke('Fold',s,[(15,1670,0),(27,1675,1.3),(48,1678,.9),(57,1678,0)],'492021')
        stroke('Under eye',s,[(23,1655,0),(34,1654,.9),(52,1661,0)],'552321')
        shift=4 if s<0 else 0
        stroke('Eyebrow',s,[(7,1676+shift,1),(12,1678+shift,6),(26,1681+shift,7.3),(50,1688+shift,5.8),(65,1685+shift,0)])
        for i in range(4):
            stroke('Brow strays',s,[(11+i*4,1679+shift+i,1.5),(14+i*4,1684+shift+i,.2)])
        if s<0:
            stroke('Brow scar',s,[(39,1683,1),(42,1688,11),(45,1693,0)],'cf8657',1.8)
            for i in (0,1):
                line('Brass bar', [V(-55+j*2.7,1688+j*8,depth(-55+j*2.7,1688+j*8)+2.8+i) for j in (0,1)],.0012,'ffb941' if not i else 'ffda7e',skull)
        stroke('Nostril',s,[(5,1620,.2),(11,1622,3.7),(15,1623,2.3),(19,1621,0)],'35191b',1.25)
        stroke('Wing',s,[(17,1619,0),(20,1622,1.3),(21,1626,3.2),(22,1627,.1)],'743124',1.1)
        stroke('Cheekbone',s,[(46,1646,0),(57,1651,3.8),(64,1657,.2)],'dc8551')
        for i in range(6):
            stroke('Crosshatch',s,[(44+2*i,1642+i,.1),(47+2*i,1647+i,.76)],'7c3829')
        for i in range(9):
            x=rand.uniform(27,57)
            y=rand.uniform(1638,1651)
            stroke('Freckle',s,[(x-1,y,0),(x,y,1.8),(x+1,y,0)],'713322')
        oval('Ear',V(s*87,1645,6),V(14,27,13),'ac5936',skull)
        oval('Concha',V(s*91,1647,14),V(9,19,7),'6f3027',skull)
        line('Ear helix',[V(s*x,y,z) for x,y,z in [(81,1661,14),(91,1668,17),(99,1661,14),(99,1649,13),(95,1638,16)]],.0028,'d4844e',skull)
        line('Ear fold',[V(s*x,y,21) for x,y in [(87,1643),(94,1655),(87,1651)]],.0018,'c17143',skull)
        if s>0:
            line('Hoop',[V(s*(95+7*cos(i*pi/9)),1617+11*sin(i*pi/9),12+3*cos(i*pi/9)) for i in range(19)],.00165,'f8af47',skull)
    stroke('Nose light',1,[(-6,1631,0),(-2,1632,3),(3,1632,1.4),(6,1632,0)],'f4b174')
    stroke('Upper lip',1,[(-31,1597,0),(-13,1598,4),(-5,1599,6),(1,1598,5),(7,1599,6),(18,1599,4),(35,1606,0)],'78332b')
    stroke('Lower lip',1,[(-28,1595,0),(-12,1593,7),(2,1592,9),(16,1595,7),(32,1604,0)],'c05c44')
    stroke('Smile',1,[(-32,1598,0),(-16,1597,1.2),(-3,1596,2.6),(9,1596,4),(18,1598,4.5),(30,1603,2.4),(38,1608,.1)],ink,1.45)
    stroke('Teeth',1,[(1,1596,0),(10,1596,1.9),(18,1598.5,2.5),(25,1601,.1)],'ffe0b4',2.1)
    stroke('Lip highlight',1,[(-9,1591,0),(-4,1591,1.5),(6,1591,.1)],'eb9573',1.65)
    stroke('Soul patch',1,[(-11,1581,0),(-4,1579,5),(1,1579,6),(9,1581,.1)],'482022')
    for i in range(48):
        x=rand.uniform(-23,23)
        y=1556+abs(x)*.24+rand.uniform(-.5,8)
        stroke('Stubble',1,[(x,y,0),(x+1,y+2,1.4),(x+1.7,y+rand.uniform(3,6),0)],'422022')
    for i in range(17):
        x=(i-8)*1.45
        line('Chin ink',[V(x,1559,92),V(x*.85,1553,86),V(x*.62,1544+rand.uniform(0,6)+abs(x)*.31,78)],.0012,'2a1820',skull)
portrait()
