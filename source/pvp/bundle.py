"""game.html + modules -> dist/. python3 bundle.py [wss server url]"""
import re,sys,os,shutil
H='/home/claude/pvp';D=H+'/dist';os.makedirs(D,exist_ok=True);url=sys.argv[1] if len(sys.argv)>1 else ''
js=''
for f in('rules.js','track.js','room.js','net.js','bots.js','ghost.js','race.js','ui.js'):
    p=f'{H}/{f}'
    if not os.path.exists(p):print('missing',f);continue
    s=open(p).read();s=re.sub(r'^import .*$','',s,flags=re.M);s=re.sub(r'^export (?=(const|let|class|function|async))','',s,flags=re.M);js+=f'\n/* ===== {f} ===== */\n'+s
css=open(H+'/ui.css').read() if os.path.exists(H+'/ui.css') else ''
tail="\nif(typeof initUI==='function')initUI({Game,connect,offline,startRace});\n"
wrap="/* Race others: online and bot races for One in 300 Million */\n(()=>{\nconst PVP_SERVER="+repr(url)+";\nconst css=document.createElement('style');css.textContent="+__import__('json').dumps(css)+";document.head.append(css);\nconst begin=()=>{const Game=window.Game;"+js+tail+"};\nif(window.Game)begin();else addEventListener('gameready',begin,{once:true})})();\n"
open(D+'/pvp.js','w').write(wrap);shutil.copy(H+'/game.html',D+'/index.html');shutil.copy(H+'/life.js',D+'/life.js');shutil.copy(H+'/sounds.js',D+'/sounds.js');shutil.copy(H+'/fonts.js',D+'/fonts.js');shutil.copy(H+'/three.min.js',D+'/three.min.js');print('pvp.js',len(wrap)//1024,'KB')
