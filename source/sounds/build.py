"""Packs free recorded sounds (all CC0 / public domain) into sounds.js. Source: github.com/Robj1925/free-sfx-library, cloned to LIB.
Loops get a soft join so they never click, and everything is brought to a similar loudness."""
import subprocess,numpy as np,base64,os,glob,json
LIB='/home/claude/robj1925/free-sfx-library/sounds/';OUT='/home/claude/pvp/';A=LIB+'lavender-cc0-sounds/';SR=32000;used=[]
def ld(p,a=0,d=None):
    used.append(p);x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'f4').copy();x-=x.mean();x=x[int(a*SR):];return x[:int(d*SR)] if d else x
def filt(x,lo=0,hi=1e9):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);F*=1/np.sqrt(1+(lo/np.maximum(f,1))**6)/np.sqrt(1+(f/hi)**6);return np.fft.irfft(F,len(x))
def mp3(x,kb=56):
    p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',f'{kb}k','-map_metadata','-1','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=x.astype('f4').tobytes(),capture_output=True,check=True);return base64.b64encode(p.stdout).decode()
S={};LEN={}
def loop(k,x,rms=.11,fade=1.2):
    n=int(fade*SR);t=np.linspace(0,1,n);y=x[n:].copy();y[-n:]=x[-n:]*np.cos(t*np.pi/2)+x[:n]*np.sin(t*np.pi/2)
    y*=rms/np.sqrt((y*y).mean());y=np.tanh(y*1.1)/1.1;LEN[k]=len(y)/SR;p=int(.25*SR);S[k]=mp3(np.concatenate([y[-p:],y,y[:p]]),48)
def shot(k,x,level=.28,out=.06):
    e=np.sqrt(np.convolve(x*x,np.ones(960)/960,'same'));i=np.argmax(e>e.max()*.08);x=x[max(0,i-160):].copy();n=min(len(x),int(out*SR));x[-n:]*=np.linspace(1,0,n)**1.5;x[:64]*=np.linspace(0,1,64)
    m=np.sqrt(np.convolve(x*x,np.ones(2560)/2560,'same').max());x*=level/m;S[k]=mp3(np.tanh(x*1.05)/1.05)
def many(k,l,**o):
    for i,x in enumerate(l):shot(k+str(i),x,**o)
W=A+'40-cc0-water-splash-slime-sfx/';C1=A+'80-CC0-creature-SFX/';C2=A+'80-CC0-creature-sfx-2/';M=A+'Micro Pack - CaptSubtle - Melon/';O=A+'Micro Pack - Organic Wooshes/';B=A+'75-cc0-breaking-falling-hit-sfx/bfh1_';R=LIB+'redeclipse-ambience/';BB=A+'BB_2HTC Samples Vol 4/'
g=lambda p:glob.glob(BB+p)[0]
# one bed for each layer, then the follower and the rush of water
loop('L0',ld(W+'loop_bubbles_02.ogg'),.10);loop('L1',ld(R+'eerie_ambience.ogg',6,13));loop('L2',ld(R+'ominous.ogg',8,14),.12);loop('L3',ld(g('Pads/*Spooky Times.wav'),0,16));loop('L4',ld(R+'water_drops.ogg'),.05)
loop('L5',ld(R+'alien_world.ogg',2,13),.12);loop('L6',ld(g('Pads/*Floating in Space.wav')),.10);loop('Lc',ld(g('Pads/*Growly.wav')),.16);loop('Lr',filt(ld(W+'loop_water_02.ogg'),90,1500),.14)
# heart: a soft kick with a dull knock on top, so a phone speaker can play it too
k=ld(A+'BB_2HTC Samples Vol 4/Drums/2023-04-26 In Search of Distraction - Muted Kick.wav');h=filt(ld(B+'hit_02.ogg'),0,420)[:int(.42*SR)];n=max(len(k),len(h));x=np.zeros(n);x[:len(k)]+=k/abs(k).max();x[:len(h)]+=.8*h/abs(h).max();shot('thud0',x,.34,.12)
many('squish',[ld(W+f'slime_{i:02d}.ogg') for i in(4,9,15,16)]+[ld(C2+f'slime_{i:02d}.ogg') for i in(2,3,8)]+[ld(A+f'25-CC0-mud-sfx/mud_{i:02d}.ogg') for i in(4,5)],level=.22)
G=M+'Unimaginably Uncomfortable Gooshy Sounds ';many('goo',[ld(G+'3.wav',3.02,.75),ld(G+'3.wav',6.2,.7),ld(G+'3.wav',7.03,.8),ld(G+'4.wav',.13,.62),ld(G+'4.wav',3.1,.7),ld(M+'Uncomfortable Gooshy Sounds 2.wav',3.62,.9)],level=.26,out=.16)
many('spit',[ld(W+'bubble_03.ogg'),ld(W+'splash_02.ogg'),ld(C1+'spit_02.ogg'),ld(C1+'burble_02.ogg')],level=.17)
many('pick',[ld(W+'bubble_01.ogg')],level=.2)
many('roar',[ld(C2+'monster_20.ogg'),ld(C2+'roar_06.ogg'),ld(C2+'roar_05.ogg'),ld(C1+'monster_07.ogg')],level=.34,out=.15)
many('cry',[ld(C1+'scream_01.ogg'),ld(C1+'scream_02.ogg')],level=.2,out=.2)
many('swish',[filt(ld(O+n+'.wav'),0,2600) for n in('Swish 1','Swish 2','Swish 6','Classic Swish 2')],level=.2)
many('crack',[ld(B+'wood_breaking_03.ogg'),ld(B+'wood_breaking_04.ogg'),ld(B+'wood_falling_02.ogg'),ld(B+'breaking_03.ogg')],level=.2)
many('break',[ld(M+'Hammer Strike.wav'),ld(M+'Rip and Tear 2.wav',.75)],level=.32,out=.2)
shot('piano0',ld(glob.glob(A+'BB_2HTC Samples Vol 4 Addendum/Pads/*Rhodes Tone.wav')[0]),.25,.25)
N={}
for k in S:
    if k[0]!='L':b=k.rstrip('0123456789');N[b]=N.get(b,0)+1
open(OUT+'sounds.js','w').write('/* Free recorded sounds, all CC0. Credits in source/sounds/CREDITS.md */\nwindow.SNDS='+json.dumps({'data':S,'len':LEN,'n':N},separators=(',',':'))+';dispatchEvent(new Event("sounds"));\n')
packs={'40-cc0-water':'rubberduck, OpenGameArt','25-CC0-mud':'rubberduck, OpenGameArt','75-cc0':'rubberduck, OpenGameArt','80-CC0':'rubberduck, OpenGameArt','redeclipse':'garsipal, Red Eclipse','BB_':'Ben Burnes, abstractionmusic.com','Micro Pack':'Ben Burnes, abstractionmusic.com'}
t='# Sound credits\n\nEvery sound in the game is a free recording or sample released under CC0 1.0 (public domain). No credit is required, but thank you to these people.\n\nCollected from [free sfx library](https://github.com/Robj1925/free-sfx-library), which checked each licence. `build.py` trims, blends and evens out the volume.\n\n| Sound | By |\n|---|---|\n'
for p in dict.fromkeys(used):
    q=p.replace(LIB,'').replace('lavender-cc0-sounds/','');t+=f"| {q} | {next(v for a,v in packs.items() if q.startswith(a))} |\n"
open(OUT+'sounds/CREDITS.md','w').write(t);print(len(S),'sounds',os.path.getsize(OUT+'sounds.js')//1024,'KB',N,{k:round(v,1) for k,v in LEN.items()})
