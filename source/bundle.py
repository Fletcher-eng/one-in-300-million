import base64,glob,os,json
H=os.path.dirname(os.path.abspath(__file__));js=''.join(open(f'{H}/{f}').read() for f in('engine.js','people.js','acts.js','indoor.js','outdoor.js','props.js','director.js'))
G={}
for f in sorted(glob.glob(H+'/out/*.glb')):
    n=os.path.basename(f)[:-4]
    if n in('goose','bread'):continue
    G[n]=base64.b64encode(open(f,'rb').read()).decode()
out='/* Sculpted life scenes: models made in Blender, plus the loader and scene code */\n'+open(H+'/gltf.js').read()+'\n'+open(H+'/skel.js').read()+'\nwindow.GLB='+json.dumps(G)+';\n'
for f in('engine.js','people.js','acts.js','indoor.js','outdoor.js','props.js','director.js'):out+=open(f'{H}/{f}').read()+'\n'
open('/home/claude/game/life.js','w').write(out);print(len(out)//1024,'KB',len(G),'models')
