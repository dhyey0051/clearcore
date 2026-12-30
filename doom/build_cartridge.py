#!/usr/bin/env python3
"""Generate original Clearcore encounter maps/textures inside the music-free MiniWAD asset set."""
import io, math, struct as S, zipfile, pathlib, collections
ROOT=pathlib.Path(__file__).resolve().parent
P=lambda f,*v:S.pack('<'+f,*v)
def name(s):return s.encode('ascii').ljust(8,b'\0')
def parse_wad(data):
    sig,n,o=S.unpack_from('<4sII',data)
    assert sig in (b'PWAD',b'IWAD')
    return [(nm.rstrip(b'\0').decode('ascii'), data[p:p+l]) for p,l,nm in S.iter_unpack('<II8s',data[o:o+16*n])]
def pack_wad(lumps):
    out=bytearray(12); index=[]
    for nm,dat in lumps:
        index.append(P('II8s', len(out),len(dat),name(nm)))
        out.extend(dat)
    o=len(out);out.extend(b''.join(index));out[:12]=P('4sII',b'IWAD',len(index),o);return bytes(out)
def create_map(mapname,widths,halfwidths,lights,level):
    # Convex rectangular sectors linked by independently modeled portal edges.
    cuts=[0]
    for w in widths:cuts.append(cuts[-1]+w)
    polys=[]; textures=['CCWALL1','CCWALL2','CCPIPE','CCWALL2','CCWALL1','CCWALL2','CCPIPE']
    for i,h in enumerate(halfwidths):
        x0,x1=cuts[i:i+2]
        lefts=sorted(set([-h,h]+([-halfwidths[i-1],halfwidths[i-1]] if i and halfwidths[i-1]<h else [])))
        rights=sorted(set([-h,h]+([-halfwidths[i+1],halfwidths[i+1]] if i+1<len(halfwidths) and halfwidths[i+1]<h else [])),reverse=True)
        poly=[(x0,y) for y in lefts]+[(x1,y) for y in rights]
        polys.append(poly)
    vertices=[];vmap={}
    def vert(v):
        if v not in vmap:vmap[v]=len(vertices);vertices.append(v)
        return vmap[v]
    sides=[]; lines=[]; lookup={}; segs=[];ss=[]
    def side(i,wall):
        # Same floor height means no upper/lower surfaces are needed on portals.
        sides.append((0,0,'CCWALL1','CCWALL2',wall,i));return len(sides)-1
    for i,poly in enumerate(polys):
        start=len(segs)
        for a,b in zip(poly,poly[1:]+poly[:1]):
            va,vb=vert(a),vert(b)
            special=11 if i==len(polys)-1 and a[0]==cuts[-1] and b[0]==cuts[-1] else 0
            texture='SW1EXIT' if special else textures[i%len(textures)]
            if (vb,va) in lookup:
                j=lookup[(vb,va)];line=lines[j]
                assert line[6]==65535
                line[2]=4;side_index=side(i,'-');line[6]=side_index
                # Remove middle texture from both sides to create the doorway.
                orig=sides[line[5]];sides[line[5]]=(*orig[:4],'-',orig[5]);direction=1
            else:
                j=len(lines);lookup[(va,vb)]=j;lines.append([va,vb,1,special,0,side(i,texture),65535]);direction=0
            angle=round(math.atan2(b[1]-a[1], b[0]-a[0])*65536/(2*math.pi))%65536
            segs.append((va,vb,angle,j,direction,0))
        ss.append((len(segs)-start,start))
    nodes=[]
    def bbox(lo,hi):return (max(halfwidths[lo:hi+1]),-max(halfwidths[lo:hi+1]),cuts[lo],cuts[hi+1])
    def tree(lo,hi):
        if lo==hi:return 0x8000|lo
        mid=(lo+hi)//2
        c0=tree(mid+1,hi); c1=tree(lo,mid)
        node=(cuts[mid+1],0,0,256,*bbox(mid+1,hi),*bbox(lo,mid),c0,c1)
        nodes.append(node);return len(nodes)-1
    tree(0,len(widths)-1)
    # Include all lines per block: conservative but exact collision checks in engine.
    xmin,ymin=cuts[0]-128,-max(halfwidths)-128
    cols=math.ceil((cuts[-1]-xmin+128)/128);rows=math.ceil((max(halfwidths)-ymin+128)/128)
    off=4+cols*rows
    block=P('hhHH',xmin,ymin,cols,rows)+P('H',off)*(cols*rows)+P('H',0)+b''.join(P('H',i) for i in range(len(lines)))+P('h',-1)
    # One start, numerous pickups and original positions; no original game levels reused.
    things=[(48,0,0,1,7),(80,-48,0,2007,7),(96,48,0,2001,7)]
    mons=[3004,3001,3002]
    for i in range(0,len(widths),2):
        if i==0:
            things += [(cuts[i+1]-64,72,180,3004,7),(cuts[i+1]-72,-72,180,3004,7)]
        else:
            for j in range(min(level+1,4)):
                x=cuts[i]+widths[i]-70-(j//2)*54
                y=(1 if j%2 else -1)*(60+((j//2)*35))
                things.append((x,y,180,mons[(i+j+level)%len(mons)],7))
            things += [(cuts[i]+48,-72,0,2014,7),(cuts[i]+48,72,0,2007,7),(cuts[i]+104,0,0,2011,7)]
    sectors=[(0,128 if i%2==0 else 88,name('FLAT19' if i%2==0 else 'FLOOR0_1'),name('CEIL4_1'),min(255,l),0,0) for i,l in enumerate(lights)]
    # Upper texture on adjacent sides rendered when ceiling step meets narrower hall.
    ls=[P('HHHHHHH',*x) for x in lines]
    return [
      (mapname,b''),('THINGS',b''.join(P('hhhhh',*v) for v in things)),('LINEDEFS',b''.join(ls)),
      ('SIDEDEFS',b''.join(P('hh8s8s8sh',x,y,name(u),name(l),name(m),sector) for x,y,u,l,m,sector in sides)),
      ('VERTEXES',b''.join(P('hh',*v) for v in vertices)),('SEGS',b''.join(P('HHHHHH',*v) for v in segs)),
      ('SSECTORS',b''.join(P('HH',*v) for v in ss)),('NODES',b''.join(P('hhhhhhhhhhhhHH',*v) for v in nodes)),
      ('SECTORS',b''.join(P('hh8s8shhh',*v) for v in sectors)),('REJECT',bytes((len(sectors)**2+7)//8)),('BLOCKMAP',block)
    ]
def build():
    raw=zipfile.ZipFile(ROOT/'miniwad.zip').read('miniwad.wad')
    lumps=parse_wad(raw)
    original=dict(lumps);palette=[tuple(original['PLAYPAL'][i:i+3]) for i in range(0,768,3)]
    def pi(rgb):return min(range(256),key=lambda i:sum((a-b)**2 for a,b in zip(rgb,palette[i])))
    colors={k:pi(rgb) for k,rgb in {'teal':(42,87,83),'edge':(88,148,125),'deep':(16,34,40),'mid':(42,56,64),'light':(172,184,142),'amber':(221,153,67),'red':(122,54,52),'seam':(25,29,36),'steel':(95,105,109)}.items()}
    def patch(kind):
        w,h=64,128; columns=[]
        for x in range(w):
            column=[]
            for y in range(h):
                r=colors['mid']
                if kind==0:
                    r=colors['teal']
                    if x in (0,1,31,32,62,63) or y%32<2:r=colors['deep']
                    elif y%32==2 or x%32==2:r=colors['edge']
                    elif x%32 in (5,26) and y%32 in (5,26):r=colors['steel']
                    elif y%32 in (7,24) and 6<x%32<26:r=colors['deep']
                elif kind==1:
                    r=colors['deep']
                    if y%64 in (0,1,62,63) or x in (0,1,62,63):r=colors['steel']
                    elif y%64 in (12,50) or (x%16 in (2,3) and 12<y%64<50):r=colors['edge']
                    elif y%64 in (15,47) and 10<x<54:r=colors['teal']
                    elif 26<=y%64<=30 and x%16 in (5,6,7):r=colors['amber']
                else:
                    r=colors['mid']
                    if x%16<=2 or y%24<=2:r=colors['deep']
                    elif x%16 in (3,4):r=colors['steel']
                    elif y%24 in (4,5,6):r=colors['amber']
                column.append(r)
            columns.append(bytes((0,h,0))+bytes(column)+bytes((0,255)))
        offset=8+4*w;offs=[]
        for b in columns:offs.append(offset);offset+=len(b)
        return P('hhhh',w,h,0,0)+b''.join(P('I',x) for x in offs)+b''.join(columns)
    extra=[('CCPANEL1',patch(0)),('CCPANEL2',patch(1)),('CCPANEL3',patch(2))]
    pn=original['PNAMES'];n=S.unpack_from('<I',pn)[0];pn=bytearray(pn);pn[:4]=P('I',n+len(extra));pn.extend(b''.join(name(x) for x,_ in extra))
    tex=original['TEXTURE1'];t=S.unpack_from('<I',tex)[0];offsets=S.unpack_from('<'+str(t)+'I',tex,4); rebase=4*len(extra)
    texold=tex[4+4*t:]; texnew=bytearray(P('I',t+len(extra)))
    texnew.extend(b''.join(P('I',o+rebase) for o in offsets))
    # maptexture_t header: name, masked, width, height, columndirectory, patchcount
    ntex=[P('8sIhhIh',name(nm),0,64,128,0,1)+P('hhhhh',0,0,n+j,1,0) for j,nm in enumerate(('CCWALL1','CCWALL2','CCPIPE'))]
    nstart=len(tex)+rebase
    for tnew in ntex:texnew.extend(P('I',nstart));nstart+=len(tnew)
    texnew.extend(texold);texnew.extend(b''.join(ntex))
    def floor(kind):
        tile=[]
        for y in range(64):
            for x in range(64):
                if x%32 in (0,1) or y%32 in (0,1):c=colors['deep']
                elif kind==0:c=colors['teal'] if (x+y)%17==0 else colors['mid']
                elif kind==1:c=colors['steel'] if (x+y)%23==0 else colors['deep']
                else:c=colors['light'] if x%16 in (4,5) and y%16 in (4,5) else colors['mid']
                tile.append(c)
        return bytes(tile)
    # All music slot placeholders are replaced with a newly generated silent MIDI track.
    silent=b'MThd'+S.pack('>IHHH',6,0,1,48)+b'MTrk'+S.pack('>I',4)+bytes((0,255,47,0))
    newmaps={1:create_map('MAP01',[320,96,368,96,400],[160,48,176,56,168],[176,208,160,190,224],1),
             2:create_map('MAP02',[352,112,400,112,448],[176,64,192,48,176],[192,224,144,200,200],2),
             3:create_map('MAP03',[320,96,340,96,384,96,448],[160,56,168,52,192,64,176],[160,224,144,208,176,208,240],3)}
    result=[];i=0
    while i<len(lumps):
        nm,data=lumps[i]
        if nm.startswith('MAP') and nm[3:].isdigit() and int(nm[3:]) in newmaps:
            result.extend(newmaps[int(nm[3:])]);i+=11;continue
        if nm=='PNAMES':data=bytes(pn)
        elif nm=='TEXTURE1':data=bytes(texnew)
        elif nm=='FLAT19':data=floor(0)
        elif nm=='FLOOR0_1':data=floor(1)
        elif nm=='CEIL4_1':data=floor(2)
        elif nm.startswith('D_'):data=silent
        result.append((nm,data));i+=1
    result.extend(extra);out=pack_wad(result)
    dest=ROOT/'dist'/'doom';dest.mkdir(parents=True,exist_ok=True); (dest/'clearcore.wad').write_bytes(out)
    (ROOT/'build-manifest.txt').write_text(f'{len(result)} lumps; {len(out)} bytes; original 3 custom levels; music slots replaced with silent MIDI frames; no id Software game data.\n')
    print('WAD ready',len(result),len(out),[len(x[1]) for x in newmaps[1]])
if __name__=='__main__':build()
