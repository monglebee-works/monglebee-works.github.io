"""앞뒤 나란히 한 장: 지금 공개 화면 + 세 안(낮, 같은 크기)"""
from PIL import Image,ImageDraw,ImageFont
C='../캡처/'; F=ImageFont.truetype('../../../village/fonts/GowunDodum-Regular.ttf',30); W,H,g=1440,900,24; S=Image.new('RGB',(W*2+g*3,(H+64)*2+g),'#fffdf6'); d=ImageDraw.Draw(S)
for i,(f,t) in enumerate((('지금','지금 공개 마을'),('a-낮','A안 들판 마을'),('b-낮','B안 호수 마을'),('c-낮','C안 언덕 마을'))):
    x,y=g+i%2*(W+g),i//2*(H+64); d.text((x,y+14),t,fill='#33303c',font=F); S.paste(Image.open(C+f+'-컴퓨터.png').convert('RGB'),(x,y+64))
S.save(C+'앞뒤-나란히.png')
P=Image.new('RGB',(4*585+5*g,1266+64+g),'#fffdf6'); d=ImageDraw.Draw(P)
for i,(f,t) in enumerate((('지금','지금 공개 마을'),('a-낮','A안 들판 마을'),('b-낮','B안 호수 마을'),('c-낮','C안 언덕 마을'))):
    x=g+i*(585+g); d.text((x,14),t,fill='#33303c',font=F); P.paste(Image.open(C+f+'-휴대폰.png').convert('RGB').resize((585,1266)),(x,64))
P.save(C+'앞뒤-나란히-휴대폰.png')
