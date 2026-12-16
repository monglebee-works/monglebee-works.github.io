"""지금 공개 마을과 새 마을(B 호수) 나란히: 컴퓨터 한 장, 휴대폰 한 장"""
from PIL import Image,ImageDraw,ImageFont
C='../캡처/'; F=ImageFont.truetype('../../../village/fonts/GowunDodum-Regular.ttf',30); W,H,g=1440,900,24
S=Image.new('RGB',(W*2+g*3,H+64+g),'#fffdf6'); d=ImageDraw.Draw(S)
for i,(f,t) in enumerate((('지금-컴퓨터','지금 공개 마을'),('마을-낮-컴퓨터','새 마을(B 호수)'))):
    x=g+i*(W+g); d.text((x,14),t,fill='#33303c',font=F); S.paste(Image.open(C+f+'.png').convert('RGB').resize((W,H),Image.LANCZOS),(x,64))
S.save(C+'마을-앞뒤-나란히.png')
P=Image.new('RGB',(2*585+3*g,1266+64+g),'#fffdf6'); d=ImageDraw.Draw(P)
for i,(f,t) in enumerate((('지금-휴대폰','지금 공개 마을'),('마을-낮-휴대폰','새 마을(B 호수)'))):
    x=g+i*(585+g); d.text((x,14),t,fill='#33303c',font=F); P.paste(Image.open(C+f+'.png').convert('RGB').resize((585,1266),Image.LANCZOS),(x,64))
P.save(C+'마을-앞뒤-나란히-휴대폰.png')
