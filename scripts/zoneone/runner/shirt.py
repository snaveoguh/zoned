"""Salt-stained cropped cotton, cut in bind space. Y up, +Z forward."""
def jersey():
    from math import sin, cos, pi
    ink, black, cloth, ridge, faded = '17151c','27232a','383238','483f40','61524b'

    def panel(name,n,m,sample,bone,closed=False,reverse=False):
        v,c,b,f=[],[],[],[]
        w=n if closed else n+1
        for j in range(m):
            for i in range(w):
                r=sample(i,j)
                v.append(r[0])
                c.append(r[1])
                b.append(r[2] if len(r)>2 else bone)
                if j:
                    if i==n: continue
                    a=(j-1)*w+i
                    d=(j-1)*w+(i+1)%w
                    q=(a,d,d+w,a+w)
                    if reverse: q=q[::-1]
                    f.extend([(q[0],q[1],q[2]),(q[2],q[3],q[0])])
        mesh(name,v,f,c,b)

    def ring(name,profile,bone):
        def sample(i,j):
            y,w,d,col=profile[j]
            a=pi*i/12
            return (w*cos(a),y,d*sin(a)),col
        panel(name,24,len(profile),sample,bone,True)

    ring('Waist',[(1.193,.116,.082,'70372a'),(1.07,.115,.083,'88472e'),
         (1.026,.114,.084,'ad623e'),(.986,.119,.084,'b56d40'),
         (.963,.123,.085,'9c502b'),(.906,.12,.082,'7c4027')],'Spine')

    # Deliberately skewed diagonal folds around the waist and shoulder.
    profile=[
        (1.494,.055,.060,0,black),(1.49,.082,.074,.004,cloth),
        (1.486,.12,.078,-.006,ridge),(1.455,.201,.08,-.007,ridge),
        (1.412,.209,.1,.001,cloth),(1.352,.187,.108,.017,cloth),
        (1.278,.162,.097,-.018,cloth),(1.218,.153,.093,.031,black),
        (1.201,.163,.102,.028,ridge),(1.18,.155,.101,.023,cloth),
        (1.135,.143,.092,-.036,black),(1.121,.154,.103,-.034,ridge),
        (1.084,.151,.105,-.035,cloth),(1.046,.159,.115,-.032,cloth),
        (1.036,.161,.116,-.032,ridge),(1.031,.161,.116,-.032,ink),
        (1.034,.144,.096,-.032,black),(1.063,.095,.065,-.032,ink)]
    def jersey_sample(i,j):
        a=pi*i/16
        y,w,d,tilt,tint=profile[j]
        c,s=cos(a),sin(a)
        fold=sin(5*a+.42*j)+.6*cos(9*a-.2*j)
        r=1+.038*fold
        h=y+tilt*c+.005*sin(5*a+j*.17)
        h-=max(s,0)*.021*max(0,1-j/5)
        if j>11: h-=.055*max(0,-s)*min(1,(j-11)/2)
        if j>2 and j<14:
            if fold<-.93: tint=black
            if fold>1.22: tint=faded
        return (w*c*r*.93,h,d*s*r),tint
    panel('Salt cotton',32,len(profile),jersey_sample,'Spine',True)
    def collar(i,j):
        a=pi*i/12
        r,h,tint=[(.064,1.515,ink),(.068,1.512,ridge),(.070,1.494,black),
                  (.072,1.489,faded),(.08,1.482,ink)][j]
        return (cos(a)*r*1.12,h-max(sin(a),0)*.031,sin(a)*r),tint
    panel('Rib collar',24,5,collar,'Spine',True)

    for sign,side in [(-1,'L'),(1,'R')]:
        shoulder=side+'Shoulder'
        # A long and a short torn pennant sharing a broad back yoke.
        for k in range(2):
            def pennant(i,j):
                t=j/15
                u=i/7
                end=[.05,.092,.106,.00,.115,.138,.081,.041][i]
                h=1.075-t*(.393-.026*sign-.094*k)-end*t**7
                x=.008+.096*k+u*(.096 if k==0 else .041)
                x+=t*(.04+.022*k)+.011*sin(7*t+sign)
                x+=.039*t*t*(.35-u)
                z=-.119+.052*k+.022*u-.077*t-.023*sin(t*5)
                z+=.014*sin(7*u+t*5+sign)*(.3+t)
                if k: z-=.064*t
                tint=[ink,black,cloth,ridge,cloth,black,cloth,ink][i]
                if (i+j*2)%17==0: tint=faded
                return (x*sign,h,z),tint
            panel('Fishtail '+side+str(k),7,16,pennant,'Spine',reverse=sign<0)

        # Sleeve shells include a dark inward return and a raw, uneven edge.
        rows=[(1.47,.175,.026,.037,cloth),(1.451,.19,.051,.068,ridge),
              (1.418,.196,.07,.083,cloth),(1.375,.205,.072,.086,ridge),
              (1.322,.209,.071,.086,cloth),(1.258,.213,.074,.088,cloth),
              (1.222,.214,.073,.084,black),(1.214,.215,.082,.088,ridge),
              (1.173,.212,.079,.083,cloth),(1.164,.213,.081,.085,black),
              (1.122,.211,.083,.091,cloth),(1.113,.211,.08,.09,ink),
              (1.115,.211,.068,.079,black),(1.136,.211,.041,.043,ink)]
        def sleeve(i,j):
            a=pi*i/12
            y,x,w,d,tint=rows[j]
            fold=sin(6*a+j*.4+sign)+.55*cos(9*a-j)
            if j>=6:
                if fold<-1: tint=ink
                if fold>1.1: tint=ridge
            t=max(0,min(1,(j-6)*.25))
            h=y-.025*max(0,cos(a))*max(0,1-j/6)+.012*cos(3*a+.36*j)*t
            h+=.018*sin(a+.6)*t
            if 10<=j<=12:
                h-=max(0,-sin(a)*.8+cos(a)*.44)*(.026+.092*(i%3==0)+.038*(i%5==0))
            return (sign*(x+w*cos(a)*(1+.06*fold)),h,d*sin(a)*(1+.072*fold)),tint
        panel('Torn sleeve '+side,24,len(rows),sleeve,shoulder,True,sign<0)
        # A pair of hand-printed tide marks, wrapping the outer arm.
        for k in range(2):
            def emblem(i,j):
                t=i/28
                a=-1.65+3.2*t
                h=1.344-.032*k+.015*sin(8*t-.65)+.018*(t-.5)
                h+=j*.016*(.3+.7*sin(pi*t))
                f=sin(6*a+1.61+sign)+.55*cos(9*a-4)
                r=1.075+.038*f
                return (sign*(.208+.072*r*cos(a)),h,.087*r*sin(a)),('e3c39e' if j else 'ffebc5')
            panel('Current '+side+str(k),28,2,emblem,shoulder,reverse=sign>0)

        # Ink darts and short backstitches on the dropped shoulder.
        for base in [0,1]:
            a=1.18+base*.16
            p=[]
            for j in (2,3,4,5,6):
                y,x,w,d,col=rows[j]
                p.append((sign*(x+w*cos(a)),y,-(d+.003)*sin(a)))
            line('Back seam '+side,p,.0013,ink if base==0 else faded,shoulder)

jersey()
