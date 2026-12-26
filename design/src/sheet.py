import sys,glob
from PIL import Image
a,b,o=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
f=[x for x in sorted(glob.glob('/home/user/dama-mockups/*.png')) if a<=int(x.split('/')[-1][:2])<=b]
w=Image.new('RGB',(560*len(f),1200),'#888')
for i,x in enumerate(f):
    m=Image.open(x).convert('RGB');m.thumbnail((540,1200));w.paste(m,(i*560,0))
w.save(o)
