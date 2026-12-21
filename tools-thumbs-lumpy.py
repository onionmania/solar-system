import numpy as np, cv2, re
import os; R=os.path.dirname(os.path.abspath(__file__))+'/'  # 울퉁불퉁한 천체의 아래 목록 그림을 다시 만들어요
s=open(R+'data.js').read()
ids=re.findall(r"(?:\{ id:|moon\()'(\w+)'",s)
shapes=dict(phobos=(1.25,1.05,.88,.16),deimos=(1.25,1,.85,.12),vesta=(1.12,.9,1.05,.07),haumea=(1.45,.72,1.05,0),halley=(1.5,.8,.85,.22))
face=dict(haumea=.6)
N=96; SS=4; M=N*SS
th=cv2.imread(R+'tex/thumbs.png',cv2.IMREAD_UNCHANGED); assert th.shape[1]==N*len(ids),(th.shape,len(ids))
def build(i):
    x,y,z,rough=shapes[i]
    U,V=960,480
    uu,vv=np.meshgrid((np.arange(U)+.5)/U,(np.arange(V)+.5)/V)
    ph=uu*2*np.pi; ta=vv*np.pi
    dx=-np.cos(ph)*np.sin(ta); dy=np.cos(ta); dz=np.sin(ph)*np.sin(ta)
    k=1+rough*(np.sin(dx*2.3+1)*np.cos(dy*2.7+dz)+.5*np.sin(dz*5.1+dx*3)*np.cos(dy*4.3)-.4*np.exp(-6*((dx-.5)**2+(dy-.3)**2+(dz-.8)**2)))
    P=np.stack([dx*x*k,dy*y*k,dz*z*k],-1)
    # 보는 각도: 긴 축이 가로로 보이게 살짝만 돌림
    a,b=np.radians(-28),np.radians(14)
    Ry=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]])
    Rm=Rx@Ry; P=P@Rm.T
    # 법선
    du=np.roll(P,-1,1)-np.roll(P,1,1); dv=np.gradient(P,axis=0)
    Nn=np.cross(du,dv); Nn/=np.linalg.norm(Nn,axis=-1,keepdims=True)+1e-9
    ctr=P.mean((0,1)); Nn*=np.sign(((P-ctr)*Nn).sum(-1,keepdims=True)+1e-9)
    t=cv2.imread(R+f'tex/{i}.jpg'); t=cv2.resize(t,(1024,512),interpolation=cv2.INTER_AREA)
    tu=(uu+face.get(i,.3))%1
    col=cv2.remap(t,(tu*1023).astype(np.float32),(vv*511).astype(np.float32),cv2.INTER_LINEAR).astype(np.float32)
    L=np.clip(Nn[...,0]*-.5+Nn[...,1]*.45+Nn[...,2]*.74,0,1)*1.15+.07
    col=np.clip(col*L[...,None],0,255)
    vis=Nn[...,2]>-.05
    px=P[...,0].ravel(); py=P[...,1].ravel(); pz=P[...,2].ravel()
    ext=max(np.abs(px).max(),np.abs(py).max())
    sc=(M/2*.93)/ext
    X=(px*sc+M/2).astype(int); Y=(M/2-py*sc).astype(int)
    order=np.argsort(pz)  # 뒤에서 앞으로 그려서 앞쪽이 덮어쓰게
    img=np.zeros((M,M,4),np.float32); c=col.reshape(-1,3)
    ok=vis.ravel()[order]; o=order[ok]
    img[Y[o],X[o],:3]=c[o]; img[Y[o],X[o],3]=255
    # 구멍 메우기
    m=(img[...,3]>0).astype(np.uint8)
    mc=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    fill=((mc>0)&(m==0)).astype(np.uint8)
    blur=cv2.dilate(img[...,:3],np.ones((5,5),np.uint8))
    img[...,:3][fill>0]=blur[fill>0]; img[...,3]=mc*255
    out=cv2.resize(img,(N,N),interpolation=cv2.INTER_AREA)
    return out.astype(np.uint8)
for i in shapes:
    k=ids.index(i); th[:,k*N:k*N+N]=build(i); print(i,k)
cv2.imwrite(R+'tex/thumbs.png',th)
# 확인용
S=np.zeros((N*2,N*5,4),np.uint8)
bg=np.full((N,N*5,3),30,np.uint8)
out=np.concatenate([th[:,ids.index(i)*N:ids.index(i)*N+N] for i in shapes],1)
vis=bg.astype(np.float32)*(1-out[...,3:]/255)+out[...,:3]*(out[...,3:]/255)

