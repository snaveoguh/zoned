"""Generate a Z5 maintenance worker in bind space. Run from the repo root, Python + numpy."""
import json,struct,random
import numpy as np
from math import pi,cos,sin
random.seed(573)
rnd=random.random
nodes=[]
bones={}
materials=[dict(name=n) for n in ['Canvas','Face','Hands']]
vertices=[[],[],[]]
indices=[[],[],[]]
group=0

def joint(name,x,y,z,parent=None):
    bones[name]=len(nodes)
    p=np.array([x,y,z])
    if parent:
        node=nodes[bones[parent]]
        node['children'].append(len(nodes))
        p=p-node['bind']
    nodes.append(dict(name=name,translation=p.tolist(),children=[],bind=np.array([x,y,z])))

joint('Pelvis',0,.925,0)
joint('Spine',0,1,0,'Pelvis')
joint('Skull',0,1.564,.024,'Spine')
for s,l in [(-1,'L'),(1,'R')]:
    joint(l+'Hip',s*.1,.925,0,'Pelvis')
    joint(l+'Knee',s*.1,.495,.01,l+'Hip')
    joint(l+'Ankle',s*.1,.074,-.005,l+'Knee')
    joint(l+'Shoulder',s*.207,1.438,0,'Spine')
    joint(l+'Elbow',s*.207,1.137,0,l+'Shoulder')
    joint(l+'Wrist',s*.207,.857,0,l+'Elbow')

def sweep(rings,col,j,n=18,crumple=0,power=1):
    # x, y, z, radii, optional joint name, colour multiplier
    m=len(vertices[group])
    b=bones[j]
    rgb=np.array([int(col[i:i+2],16)/255 for i in (0,2,4)])**2.2
    for k,r in enumerate(rings):
        x,y,z,w,d=r[:5]
        for i in range(n):
            a=i*2*pi/n
            f=sin(k*2.2+3*a+sin(a*5))*crumple
            e=1+f+crumple*(rnd()-.5)
            c,t=cos(a),sin(a)
            c=np.sign(c)*abs(c)**power
            t=np.sign(t)*abs(t)**power
            val=rgb*(.84+.26*rnd()+f*1.8)*(r[6] if len(r)>6 else 1)
            vertices[group].append(([x+c*w*e,y+f*.1,z+t*d*e],val,bones[r[5]] if len(r)>5 else b))
            if k:
                u=m+(k-1)*n+i
                v=m+(k-1)*n+(i+1)%n
                indices[group].extend([(u,u+n,v),(u+n,v+n,v)])
    last=m+(len(rings)-1)*n
    for i in range(1,n-1):
        indices[group].extend([(m,m+i,m+i+1),(last,last+i+1,last+i)])

def oval(x,y,z,w,h,d,col,b,n=12,rows=7):
    rings=[]
    for i in range(rows+1):
        a=(i/rows-.5)*pi
        rings.append((x,y+h*sin(a),z,w*cos(a),d*cos(a)))
    sweep(rings,col,b,n)
def pad(x,y,z,w,h,d,col,b='Spine',n=10):
    sweep([(x,y+h*t,z,w*k,d*k) for t,k in [(-1,.82),(-.83,1),(.84,1),(1,.8)]],col,b,n,power=.44)

jacket='405051'
boot='302d29'
cloth='323b45'
leather='4a3629'
trim='242727'
rust='c66929'
tape='c2b791'
skin='aa7252'
hair='231e19'
# Ribbed hem, ballooning shoulders, water-darkened creases.
sweep([(0,.838,0,.172,.128),(0,.905,-.012,.186,.135),(0,1,0,.14,.102)],cloth,'Pelvis',24,.035)
sweep([(0,y,z,w,d,'Spine',v) for y,w,d,z,v in [
(.905,.181,.135,0,.44),(.953,.185,.139,0,.75),(.966,.18,.14,0,.48),(.99,.197,.146,0,1),
(1.033,.182,.126,0,.67),(1.07,.19,.143,0,1),(1.09,.176,.132,0,.6),(1.12,.172,.133,0,.8),
(1.17,.172,.136,0,1),(1.207,.18,.135,0,.75),(1.29,.196,.151,0,1),(1.35,.21,.159,.004,1),
(1.398,.213,.153,0,1),(1.43,.23,.133,0,.95),(1.46,.218,.119,0,1),(1.5,.141,.096,.008,.63),
(1.522,.09,.086,.012,.5)]],jacket,'Spine',32,.047)
# Cross-body webbing joined to gusseted emergency bag.
for front in [-1,1]:
    sweep([(-.135+i*.035,1.05+i*.041,front*(.134+.025*sin(i*.27)),.034,.014) for i in range(11)],trim,'Spine',10,.018,.33)
pad(-.032,1.17,-.171,.157,.115,.056,'555340')
pad(-.032,1.213,-.219,.155,.063,.02,'69654b')
pad(-.028,1.157,-.239,.149,.005,.006,leather)
pad(-.026,1.235,-.243,.125,.012,.003,rust)
pad(-.026,1.229,-.247,.123,.003,.002,tape)
for s in (-1,1):
    pad(-.032+s*.096,1.125,-.238,.017,.06,.006,trim)
    pad(-.032+s*.096,1.137,-.245,.02,.012,.006,'8a8170')
    pad(-.032+s*.096,1.137,-.251,.013,.006,.002,trim)
    pad(s*.128,1.104,.102,.041,.067,.022,jacket)
    pad(s*.128,1.148,.12,.044,.018,.01,'515c58')
pad(0,1.211,.15,.008,.263,.012,trim)
pad(.032,1.386,.175,.048,.041,.023,trim)
oval(.031,1.393,.201,.022,.022,.007,'10161b','Spine')
for s,l in [(-1,'L'),(1,'R')]:
    x=s*.1
    hip,knee,ankle=l+'Hip',l+'Knee',l+'Ankle'
    sweep([(x,y,z,w,d) for y,w,d,z in [
        (.453,.075,.084,.014),(.49,.077,.085,.018),(.524,.079,.082,.009),(.55,.08,.088,0),(.585,.079,.092,0),
        (.615,.089,.092,0),(.683,.087,.105,0),(.77,.094,.117,0),(.82,.092,.124,0),(.935,.082,.115,0)]],cloth,hip,18,.071)
    pad(x+s*.081,.68,0,.025,.083,.083,'404648',hip)
    pad(x+s*.099,.736,0,.014,.031,.087,'565854',hip)
    sweep([(x,y,z,w,d) for y,w,d,z in [
        (.133,.068,.075,0),(.155,.078,.084,0),(.176,.071,.08,0),(.19,.08,.083,0),(.217,.069,.07,0),
        (.254,.075,.074,-.01),(.285,.079,.079,-.014),(.375,.079,.086,-.01),(.43,.069,.068,0),(.49,.074,.082,.014),(.515,.069,.077,.025)]],cloth,knee,18,.086)
    pad(x,.472,.082,.058,.06,.015,'333937',knee)
    pad(x,.025,.063,.067,.022,.142,'151617',ankle)
    sweep([(x,.036,.06,.068,.141),(x,.071,.062,.07,.139),(x,.088,.053,.066,.128),(x,.12,.008,.063,.088),(x,.164,-.004,.063,.075),(x,.196,-.008,.064,.076)],boot,ankle,18,.019,.7)
    for i in range(4):pad(x,.098+i*.011,.139-i*.017,.037,.004,.009,'726453',ankle,6)
    sh,el,wr=l+'Shoulder',l+'Elbow',l+'Wrist'
    x=.207*s
    sweep([(x,y,0,w,w*1.12) for y,w in [(1.096,.049),(1.136,.073),(1.169,.07),(1.185,.076),(1.23,.073),(1.29,.08),(1.35,.081),(1.401,.084),(1.448,.076),(1.478,.056),(1.498,.017)]],jacket,sh,20,.072)
    for y,w,h,c in [(1.322,.084,.044,rust),(1.346,.085,.01,tape),(1.313,.086,.004,trim)]:
        sweep([(x,y,0,w,w*1.14),(x,y+h,0,w,w*1.14)],c,sh,18,.024)
    sweep([(x,y,z,w,w*1.1) for y,w,z in [(.863,.041,0),(.921,.048,0),(.928,.061,0),(.949,.055,0),(.965,.064,0),(1,.063,0),(1.033,.066,0),(1.06,.063,0),(1.083,.074,0),(1.105,.067,0),(1.14,.071,0),(1.175,.05,0)]],jacket,el,18,.065)
    sweep([(x,.85,0,.041,.044),(x,.901,0,.045,.048)],trim,el,16)
    pad(x,1.055,-.062,.046,.07,.013,'383937',el)
    group=2
    # Hands point down in bind pose; palms face inward.
    sweep([(x,.759,.004,.018,.04),(x,.782,.005,.024,.047),(x,.816,.007,.025,.046),(x,.845,0,.023,.035),(x,.892,0,.03,.036)],skin,wr)
    oval(x-s*.013,.804,.029,.024,.037,.021,'ae7757',wr)
    for i in range(4):
        z=.035-i*.022
        h=[.082,.09,.084,.065][i]
        sweep([(x-s*dx,.775-u*h,z+u*(1.5-i)*.002,r,r*1.03) for u,dx,r in [(1,.022,.004),(.945,.019,.008),(.79,.013,.009),(.73,.011,.008),(.51,.005,.01),(.43,.004,.009),(.1,.003,.011),(0,.002,.011)]],skin,wr,10)
        oval(x-s*.006,.775-h*.859,z,.003,.008,.005,'d39976',wr,7,4)
    sweep([(x-s*.041,.757,.058,.006,.007),(x-s*.038,.765,.058,.012,.012),(x-s*.029,.788,.057,.013,.014),(x-s*.016,.819,.036,.019,.023)],skin,wr)
    group=0
# Separate cowl and head, hidden in bodycam.
group=1
sweep([(0,1.46,.015,.063,.066),(0,1.554,.021,.07,.073),(0,1.621,.016,.067,.075)],skin,'Skull')
sweep([(0,y,z,w,d) for y,w,d,z in [(1.563,.036,.036,.091),(1.578,.061,.061,.065),(1.6,.073,.085,.045),(1.637,.081,.099,.035),(1.684,.089,.103,.027),(1.733,.086,.104,.023),(1.779,.076,.089,.021),(1.809,.054,.061,.018),(1.821,.018,.021,.018)]],skin,'Skull',28)
sweep([(0,y,z,w,d) for y,w,d,z in [(1.594,.056,.044,-.006),(1.641,.082,.08,-.004),(1.71,.093,.102,.014),(1.753,.09,.108,.023),(1.798,.076,.089,.018),(1.823,.042,.057,.014),(1.828,.01,.015,.013)]],hair,'Skull',32,.03)
for i in range(140):
    a=rnd()*2*pi
    t=rnd()*1.5
    oval(.083*cos(a)*sin(t),1.722+.092*cos(t),.018+.099*sin(a)*sin(t),.011,.017,.012,random.choice([hair,'292320','362f27']),'Skull',6,4)
for s in [-1,1]:
    oval(.087*s,1.658,.01,.016,.035,.019,skin,'Skull')
    oval(.098*s,1.661,.011,.006,.018,.01,'824d3a','Skull')
    oval(.036*s,1.68,.119,.021,.007,.008,'957565','Skull')
    oval(.035*s,1.68,.126,.006,.006,.003,hair,'Skull')
    oval(.036*s,1.696,.121,.029,.005,.007,hair,'Skull')
oval(0,1.65,.132,.014,.037,.017,skin,'Skull')
oval(0,1.631,.141,.021,.011,.015,skin,'Skull')
oval(0,1.603,.13,.031,.005,.006,'63362a','Skull')
oval(0,1.574,.104,.048,.02,.03,'47372d','Skull')
# Dropped rain hood folds down the back.
for i in range(3):
    oval(0,1.424+i*.035,-.123,.145+i*.009,.077,.064,'343c3a' if i==0 else jacket,'Spine',24)
sweep([(0,1.475,0,.142,.126),(0,1.514,0,.133,.13),(0,1.551,.003,.117,.116)],'4b5755','Spine',26,.046)
sweep([(0,1.546,0,.12,.121),(0,1.557,0,.116,.115)],rust,'Spine',26,.024)
# GLB serialization
data=bytearray()
views=[]
access=[]
meshes=[]
def buf(arr,typ,dtype='<f4',bounds=False):
    a=np.asarray(arr,dtype=dtype)
    views.append(dict(buffer=0,byteOffset=len(data),byteLength=a.nbytes))
    data.extend(a.tobytes())
    data.extend(bytes(-len(data)%4))
    obj=dict(bufferView=len(views)-1,componentType={'<f4':5126,'<u2':5123,'u1':5121}[dtype],count=len(a),type=typ)
    if bounds:obj.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    access.append(obj)
    return len(access)-1
ib=[]
for node in nodes:
    m=np.eye(4)
    m[3,:3]=-node.pop('bind')
    ib.append(m.flatten())
    if not node['children']:del node['children']
skinDef=dict(joints=list(range(len(nodes))),inverseBindMatrices=buf(ib,'MAT4'),skeleton=0)
for i,v in enumerate(vertices):
    p,c,b=zip(*v)
    p=np.array(p)
    f=np.array(indices[i])
    norm=np.zeros_like(p)
    tri=p[f]
    normals=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    for j in range(3):np.add.at(norm,f[:,j],normals)
    norm/=np.maximum(1e-10,np.linalg.norm(norm,axis=1)[:,None])
    attr=dict(POSITION=buf(p,'VEC3',bounds=True),NORMAL=buf(norm,'VEC3'),COLOR_0=buf(c,'VEC3'),JOINTS_0=buf([[n,0,0,0] for n in b],'VEC4','u1'),WEIGHTS_0=buf([[1,0,0,0]]*len(b),'VEC4'))
    meshes.append(dict(primitives=[dict(attributes=attr,indices=buf(f.flatten(),'SCALAR','<u2'),material=i)]))
    nodes.append(dict(name=materials[i]['name'],mesh=i,skin=0))
    print(i,len(p),len(f))
doc=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0]+list(range(len(bones),len(nodes))))],nodes=nodes,meshes=meshes,materials=materials,skins=[skinDef],bufferViews=views,buffers=[dict(byteLength=len(data))],accessors=access)
chunk=json.dumps(doc,separators=(',',':')).encode()
chunk+=b' '*(-len(chunk)%4)
with open('public/zoneone/assets/player/worker.glb','wb') as f:
    f.write(struct.pack('<4sIIII',b'glTF',2,28+len(chunk)+len(data),len(chunk),0x4e4f534a)+chunk+struct.pack('<I4s',len(data),b'BIN\0')+data)
