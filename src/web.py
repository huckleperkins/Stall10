# Puts the logo in and points the page at the fonts and three.min.js that sit next to it
import sys,re,base64
h=open(sys.argv[1]).read()
h=h.replace('@@LOGO@@','data:image/webp;base64,'+base64.b64encode(open('logo.webp','rb').read()).decode())
n=h.count('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js'); assert n==1; h=h.replace('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js','three.min.js')
F=[('Barlow',500,'normal','barlow-latin-500-normal'),('Barlow',600,'normal','barlow-latin-600-normal'),('Barlow',700,'normal','barlow-latin-700-normal'),('Barlow Condensed',600,'normal','barlow-condensed-latin-600-normal'),('Barlow Condensed',800,'normal','barlow-condensed-latin-800-normal'),('Barlow Condensed',800,'italic','barlow-condensed-latin-800-italic'),('Titan One',400,'normal','titan-one-latin-400-normal'),('UnifrakturCook',700,'normal','unifrakturcook-latin-700-normal')]
css='<style>'+''.join(f'@font-face{{font-family:"{a}";font-weight:{w};font-style:{s};font-display:swap;src:url(fonts/{f}.woff2) format("woff2")}}' for a,w,s,f in F)+'</style>'
h,n=re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>',lambda m:css,h); assert n==1
U='https://huckleperkins.github.io/Stall10/'; D='A 3D ultimate frisbee game you play in the browser. Quick matches, a full career mode, tournaments and challenges. Works with a controller, a keyboard, or your thumbs on a phone.'
meta=f'<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Stall 10"><meta name="description" content="{D}"><meta property="og:title" content="Stall 10"><meta property="og:description" content="{D}"><meta property="og:type" content="website"><meta property="og:url" content="{U}"><meta property="og:image" content="{U}preview.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#1f6bff"><link rel="icon" type="image/png" href="icon.png"><link rel="apple-touch-icon" href="icon.png">'
h,n=re.subn(r'<meta name="claude:search"[^>]*>',lambda m:meta,h); assert n==1
left=[u for u in re.findall(r'(?:src|href)="(https?://[^"]+)"|url\((https?://[^)]+)\)',h) if any(u)]; print('outside links left:',left)
open(sys.argv[2],'w').write(h)
