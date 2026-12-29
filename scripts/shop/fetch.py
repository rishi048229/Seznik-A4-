"""Reads the public product pages of seznik.in slowly, one at a time. Usage: python fetch.py <work folder>, then build.py <work folder>."""
import urllib.request,urllib.error,re,time,json,os,sys
D=sys.argv[1]; os.makedirs(D+'/pg',exist_ok=True)
def get(u):
    r=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (compatible; catalog-reader)'}); return urllib.request.urlopen(r,timeout=25).read().decode('utf-8','replace')
idx=get('https://seznik.in/sitemap.xml'); maps=[m.replace('&amp;','&') for m in re.findall(r'<loc>([^<]*sitemap_products[^<]*)</loc>',idx)]
urls=[]
for m in maps: time.sleep(2); urls+=[u for u in re.findall(r'<loc>([^<]*/products/[^<]*)</loc>',get(m))]
urls=list(dict.fromkeys(urls)); json.dump(urls,open(D+'/urls.json','w')); print(len(urls),'products',flush=True)
for i,u in enumerate(urls):
    f=f'{D}/pg/{i:02}.html'
    if os.path.exists(f): continue
    time.sleep(3)
    try: open(f,'w',encoding='utf-8').write(get(u))
    except urllib.error.HTTPError as e:
        print(i,e.code,flush=True)
        if e.code in (429,403,430): sys.exit(f'site asked to stop at {i}')
print('done')
