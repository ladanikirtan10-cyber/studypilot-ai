"""Builds public/models/brain.bin and brain-lite.bin from the MNI ICBM152 atlas.

    python -m venv .venv
    .venv/bin/pip install nilearn scikit-image trimesh fast-simplification
    .venv/bin/python scripts/brain/build_mesh.py [output folder]

The atlas ships inside nilearn, so nothing else is downloaded. Its license notice
is in public/models/LICENSE.txt and has to stay with the output. The byte layout
is documented in src/components/three/brainGeometry.ts.
"""

import sys
from pathlib import Path

import fast_simplification as fs
import nibabel as nib
import nilearn
import numpy as np
import trimesh
from scipy import ndimage as ndi
from skimage import measure

OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parents[2] / 'public' / 'models'
ATLAS = Path(nilearn.__file__).parent / 'datasets' / 'data'


def load(tissue):
    return nib.load(ATLAS / f'mni_icbm152_{tissue}_tal_nlin_sym_09a_converted.nii.gz')


gm, wm = load('gm'), load('wm')
A = gm.affine
G, W = (i.get_fdata() / i.get_fdata().max() for i in (gm, wm))
P = np.clip(G + W, 0, 1).astype('f4')

# hull of brain -> depth from outer surface
m=P>.5
r=14; pad=20
Pp=np.pad(P,pad); mp=Pp>.5
dout=ndi.distance_transform_edt(~mp); dil=dout<=r
hull=ndi.distance_transform_edt(dil)>r   # closing with ball r
hull=ndi.binary_fill_holes(hull|mp)
depth=ndi.distance_transform_edt(hull)
Wp=np.pad(W,pad).astype('f4')
ii,jj,kk=np.meshgrid(*[np.arange(n) for n in Pp.shape],indexing='ij')
x=ii-pad+A[0,3]; y=jj-pad+A[1,3]; zz=kk-pad+A[2,3]
top=-5+.36*(y+50)-.26*np.maximum(np.abs(x)-18,0)
cb=ndi.gaussian_filter(((zz<top)&(y<-36)&(np.abs(x)<62)).astype('f4'),1.5)
stem=ndi.gaussian_filter(((np.abs(x)<20)&(y>-48)&(y<-8)&(zz<-12)).astype('f4'),1.5)
base=ndi.gaussian_filter(Pp,.5); wb=ndi.gaussian_filter(Wp,.9)
ctx=.60*base+.62*wb
ctx=ctx+1.7*(ctx-ndi.gaussian_filter(ctx,4.0))
F0=base+1.2*(base-ndi.gaussian_filter(base,3))
th=np.arctan2(zz+34,-(y+40))            # fan of folia around the cerebellar hilum
fol=np.cos(th*40+.05*np.abs(x))
Fcb=ndi.gaussian_filter(np.pad(G+W,pad).astype('f4'),1.0)*1.05-.40*np.clip(-fol+.15,0,1)
F=ctx*(1-cb)*(1-stem)+cb*Fcb+stem*(1-cb)*F0*.8
F=ndi.gaussian_filter(F,.7)
# solid interior: fill ventricles etc.
w=np.clip((depth-15)/4,0,1); F=F*(1-w)+w*1.2
v,f,n,_=measure.marching_cubes(F,.60)
mesh=trimesh.Trimesh(v,f,process=True)
cs=mesh.split(only_watertight=False); mesh=max(cs,key=lambda c:len(c.faces))
trimesh.smoothing.filter_taubin(mesh,iterations=8)
for name,target in (('brain',96000),('brain-lite',32000)):
    v2,f2=fs.simplify(mesh.vertices.astype('f4'),mesh.faces.astype('i4'),target_count=target,agg=7)
    mm=trimesh.Trimesh(v2,f2,process=True); trimesh.smoothing.filter_taubin(mm,iterations=3)
    if mm.volume<0: mm.invert()
    V=mm.vertices.copy(); N=mm.vertex_normals
    dep=ndi.map_coordinates(depth,V.T,order=1)
    dens=ndi.gaussian_filter(Pp,3.5); ao=ndi.map_coordinates(dens,(V+N*2.0).T,order=1)  # local occlusion
    cav=np.clip(.55*np.clip(dep/11,0,1)+.75*np.clip((ao-.38)/.42,0,1),0,1)
    print(name,len(V),'vertices',len(mm.faces),'faces')
    # RAS(mm) -> three: x=-anterior (front faces left), y=up, z = left side toward viewer
    R=(V-pad)@A[:3,:3].T+A[:3,3]
    X=np.stack([-R[:,1],R[:,2],-R[:,0]],1); Nn=np.stack([-N[:,1],N[:,2],-N[:,0]],1)
    # handedness: det
    M=np.array([[0,-1,0],[0,0,1],[-1,0,0]]);det=np.linalg.det(M)
    F2=mm.faces if det>0 else mm.faces[:,::-1]
    c=(X.max(0)+X.min(0))/2; X=X-c; s=np.abs(X).max(); X/=s
    order=np.argsort(F2.min(1));F2=F2[order]
    # reindex for locality
    uq,first=np.unique(F2.reshape(-1),return_index=True); o=uq[np.argsort(first)]; inv=np.empty(len(X),int); inv[o]=np.arange(len(o)); F2=inv[F2];X=X[o];Nn=Nn[o];cav=cav[o]
    assert len(X)<65536
    with open(OUT/f'{name}.bin','wb') as h:
        h.write(np.array([len(X),len(F2)*3],'<u4').tobytes())
        h.write(np.round(X*32767).astype('<i2').tobytes())
        if len(X)%2: h.write(b'\0\0')
        nn=np.zeros((len(X),4),'i1'); nn[:,:3]=np.round(Nn*127); nn[:,3]=np.round(cav*127); h.write(nn.tobytes())
        h.write(F2.astype('<u2').tobytes())
