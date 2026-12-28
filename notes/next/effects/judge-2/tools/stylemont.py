# stylemont.py STYLE: six stage sheets of one style side by side, for looking only.
import sys
from PIL import Image
st=sys.argv[1]; fx=['explosion','fire','water_splash','hit_impact','smoke_column','magic_burst']
ims=[Image.open(f'../new/build/stage/{f}-style-{st}.png') for f in fx]
w,h=ims[0].size; out=Image.new('RGB',(w*3,h*2))
for i,im in enumerate(ims): out.paste(im,((i%3)*w,(i//3)*h))
out.save(f'view/style-{st}.png')
