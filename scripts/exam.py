"""数学试卷工作流。prepare 只负责版面，build 只打包已经核对过的分析。"""
import argparse, base64, json, shutil, subprocess, tempfile, re, math
from pathlib import Path
import sys
sys.dont_write_bytecode=True
from runtime_env import converter, doctor, packages
ROOT=Path(__file__).resolve().parents[1]
def read(path):
    return json.loads(Path(path).read_text('utf-8-sig'))
def dump(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2),'utf-8')
def find_boxes(folder,terms):
    """文字版 PDF 的坐标候选，不能替代核对原页。"""
    pages=read(Path(folder)/'coordinates.json')
    for item in terms:
        term=''.join(item.split())
        if not term:continue
        matches=[]
        for p,page in enumerate(pages,1):
            letters=[(ch,c[1:]) for c in page['chars'] for ch in c[0] if not ch.isspace()]
            text=''.join(ch for ch,_ in letters)
            for m in re.finditer(re.escape(term),text):
                boxes=[b for _,b in letters[m.start():m.end()]]
                l,t,r,b=zip(*boxes)
                matches.append([p,min(l),min(t),round(max(r)-min(l),2),round(max(b)-min(t),2)])
        print(item,json.dumps(matches,ensure_ascii=False))
def word(src,work):
    copy=work/('input'+src.suffix)
    shutil.copyfile(src,copy)
    out=work/'input.pdf'
    name, binary = converter()
    if not name:
        raise SystemExit("Word 需要 LibreOffice，Windows 也可使用桌面 Word。可先导出 PDF。")
    if name == "LibreOffice":
        cmd=[binary, "-env:UserInstallation="+(work/"profile").as_uri(), "--headless",
             "--convert-to", "pdf", "--outdir", str(work), str(copy)]
    else:
        cmd=[binary, "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
             str(ROOT/"scripts/word.ps1"), "-InputFile", str(copy), "-OutputFile", str(out)]
    try:
        subprocess.run(cmd,check=True,timeout=150)
    except (OSError, subprocess.SubprocessError) as exc:
        raise SystemExit(f"{name} 转换失败，请检查本地权限或先导出 PDF。{exc}") from exc
    if not out.is_file(): raise RuntimeError("无法转换 Word，请检查本机 Word 或使用导出的 PDF。")
    return out

def prepare(files,dest):
    pdf = any(Path(f).suffix.lower() in ('.doc','.docx','.pdf') for f in files)
    missing = list(packages(pdf))
    if missing:
        raise SystemExit("请在当前 Python 环境安装 " + ", ".join(missing) + "，参见 README.md")
    from PIL import Image,ImageOps
    dest=Path(dest)
    if dest.exists() and any(dest.iterdir()): raise ValueError("请用空目录，避免覆盖旧分析。")
    dest.mkdir(parents=True,exist_ok=True)
    pages=[]; hints=[]
    def add(img,source,n,chars=None):
        img=ImageOps.exif_transpose(img)
        img.thumbnail((2400,4600), Image.Resampling.LANCZOS)
        if img.mode not in ('L','RGB'):
            flat=Image.new('RGB',img.size,'white')
            rgba=img.convert('RGBA')
            flat.paste(rgba,mask=rgba.getchannel('A'))
            img=flat
        key='page-%02d'%(len(pages)+1)
        img.save(dest/(key+'.jpg'),quality=94,subsampling=0,optimize=True)
        h=round(img.height*660/img.width,2)
        pages.append(dict(file=key+'.jpg',height=h,source=source.name,page=n))
        hints.append(dict(file=key+'.jpg',width=660,height=h,chars=chars or []))
        img.resize((1320,round(h*2)),Image.Resampling.LANCZOS).save(dest/(key+'-view.jpg'),quality=91)
    for file in files:
        src=Path(file).resolve(strict=True)
        ext=src.suffix.lower()
        with tempfile.TemporaryDirectory() as tmp:
            work=Path(tmp)
            if ext in ('.doc','.docx','.pdf'):
                import pdfplumber
                pdf=src if ext=='.pdf' else word(src,work)
                with pdfplumber.open(pdf) as book:
                    for i,page in enumerate(book.pages,1):
                        chars=[]
                        try:
                            k=660/page.width
                            for obj in page.chars:
                                chars.append([obj['text']]+[round(obj[a]*k,2) for a in ('x0','top','x1','bottom')])
                        except Exception as err:
                            print("文字层不可用，改用页面图像",err)
                            chars=[]
                        if shutil.which("pdftoppm"):
                            subprocess.run(['pdftoppm','-f',str(i),'-l',str(i),'-scale-to-x','1650','-scale-to-y','-1','-singlefile','-png',str(pdf),str(work/'page')],check=True,timeout=120)
                            with Image.open(work/'page.png') as img: add(img,src,i,chars)
                        else:
                            add(page.to_image(width=1650,antialias=True).original,src,i,chars)
                        page.close()
            elif ext in ('.jpg','.jpeg','.png','.webp','.bmp','.tiff','.tif'):
                with Image.open(src) as img:
                    for i in range(getattr(img,'n_frames',1)):
                        img.seek(i)
                        add(img,src,i+1)
            else: raise ValueError("文件类型不支持："+src.name)
    if not pages: raise ValueError("没有可用页面")
    dump(dest/'pages.json',pages)
    dump(dest/'coordinates.json',hints)
    dump(dest/'analysis.json',dict(title='数学试卷',grade='年级待确认',questions=[]))
    print('已准备',len(pages),'页。请核对原题后填写',dest/'analysis.json')

def check(data):
    def require(ok,msg):
        if not ok: raise ValueError(msg)
    def label(v,msg):require(isinstance(v,str) and v.strip(),msg)
    def rect(r):
        require(isinstance(r,list) and len(r)==5 and all(type(n) in (int,float) and math.isfinite(n) for n in r),f'坐标格式错误 {r}')
        p,x,y,w,h=r
        require(type(p)==int and 1<=p<=len(data['pages']) and x>=0 and y>=0 and w>0 and h>0 and x+w<=660.1 and y+h<=data['pages'][p-1]['height']+0.1,f'标注超出页面 {r}')
    label(data.get('title'),'缺少标题');label(data.get('grade'),'缺少年级')
    require(data['questions'],'尚未完成分析，请先填写 analysis.json')
    ids=set()
    for q in data['questions']:
        label(q['id'],'题号须为字符串')
        require(q['id'] not in ids,'题号重复')
        ids.add(q['id'])
        label(q['title'],'缺少题名')
        if 'hint' in q:label(q['hint'],'思路卡需要一个简短的问题')
        require(q['areas'],'请标出题目区域')
        for r in q['areas']:rect(r)
        if 'diagnosis' in q:
            d=q['diagnosis']
            require(isinstance(d,dict) and not q.get('pending') and not q.get('summary'),'诊断须绑定到可确认的具体题目')
            for field in ('line','error','tip'):label(d.get(field),'错题分析缺少 '+field)
            rect(d.get('mark'))
            page,x,y,w,h=d['mark']
            require(any(a[0]==page and a[1]<=x and a[2]<=y and a[1]+a[3]>=x+w and a[2]+a[4]>=y+h for a in q['areas']),'错误笔迹标记不在题目内')
            weak=d.get('weaknesses')
            require(isinstance(weak,dict) and weak and set(weak)<={'知识掌握','数学思维','解题习惯'},'请填写一至三个适用的薄弱点维度')
            for value in weak.values():label(value,'薄弱点不能为空')
        if q.get('pending'):
            label(q['pending'],'缺少待确认内容')
            require(not q.get('methods'),'待确认题不能输出推测答案')
            continue
        require(q.get('methods'),'缺少解法')
        for m in q['methods']:
            if 'reason' in m:label(m['reason'],'请填写选法理由')
            label(m['name'],'缺少解法名称')
            require(m['steps'],'缺少解题步骤')
            for step in m['steps']:
                label(step['title'],'步骤缺少标题');label(step['body'],'步骤缺少讲解')
                if 'diagram' in step:
                    layer=step['diagram']
                    require(isinstance(layer,dict) and (layer.get('path') or layer.get('labels')),'审题图层不能为空')
                    if 'path' in layer:
                        require(isinstance(layer['path'],str) and re.fullmatch(r'[MmLlHhVvQqCcZz0-9., +\-]+',layer['path']),'审题图路径格式错误')
                    for item in layer.get('labels',[]):
                        require(isinstance(item,list) and len(item)==3 and all(type(v) in (int,float) for v in item[:2]) and 0<=item[0]<=260 and 0<=item[1]<=128,'审题图文字位置错误')
                        label(item[2],'审题图文字不能为空')
                if 'reading' in step and step['reading'] is not False:
                    label(step['reading'],'请填写审题提示')
                if 'why' in step:label(step['why'],'请说明为什么想到这一步')
                require(step['kind'] in ('ask','given','link','idea','calc','check','warn'),'未知步骤类型')
                require(0<=step.get('area',0)<len(q['areas']) and type(step.get('area',0))==int,'步骤区域不存在')
                if 'badge' in step:
                    xy=step['badge']
                    require(len(step.get('marks',[]))==1 and isinstance(xy,list) and len(xy)==2 and all(type(v) in (int,float) and math.isfinite(v) for v in xy),'徽标坐标无效')
                for arrow in step.get('arrows',[]):
                    require(isinstance(arrow,list) and len(arrow)==7 and all(type(v) in (int,float) and math.isfinite(v) for v in arrow),'引线坐标错误')
                    require(type(arrow[0])==int and 1<=arrow[0]<=len(data['pages']),'引线页码错误')
                for r in step.get('marks',[]):
                    rect(r)
                    require(any(a[0]==r[0] and a[1]<=r[1] and a[2]<=r[2] and a[1]+a[3]>=r[1]+r[3] and a[2]+a[4]>=r[2]+r[4] for a in q['areas']),f'标记不在题目内 {r}')
                if 'bars' in step:
                    for name,v,extra in step['bars']:
                        label(name,'线段名')
                        require(v>0 and extra>=0,'线段长度无效')
def build(folder,out):
    folder=Path(folder)
    data=read(folder/'analysis.json')
    data['pages']=[]
    for page in read(folder/'pages.json'):
        name=page['file']
        if not re.fullmatch(r'page-\d+\.jpg',name):raise ValueError('底图路径异常')
        data['pages'].append(dict(height=page['height'],src='data:image/jpeg;base64,'+base64.b64encode((folder/name).read_bytes()).decode()))
    check(data)
    app=ROOT/'assets'
    html=(app/'templates/shell.html').read_text('utf8').replace('/*STYLE*/',(app/'themes/default/style.css').read_text('utf8')).replace('/*SCRIPT*/',(app/'runtime/canvas.js').read_text('utf8'))
    html=html.replace('/*INK*/',(app/'runtime/ink.js').read_text('utf8'))
    payload=json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(',',':')).replace('<',r'\u003c')
    output=Path(out)
    if output.suffix.lower()!='.html':raise ValueError('输出必须是 HTML')
    output.parent.mkdir(exist_ok=True,parents=True)
    import html as markup
    html=html.replace('/*DATA*/',payload).replace('<title>数学读题画布</title>', '<title>'+markup.escape(data['title'])+'</title>')
    with output.open('x',encoding='utf8') as stream:
        stream.write(html)
    print('已生成',output,'共',len(data['questions']),'题')
if __name__=='__main__':
    if sys.version_info < (3,11): raise SystemExit("需要 Python 3.11+")
    cli=argparse.ArgumentParser()
    cmds=cli.add_subparsers(dest='cmd',required=True)
    a=cmds.add_parser('prepare');a.add_argument('folder');a.add_argument('files',nargs='+')
    a=cmds.add_parser('build');a.add_argument('folder');a.add_argument('out')
    a=cmds.add_parser('find');a.add_argument('folder');a.add_argument('terms',nargs='+')
    cmds.add_parser('doctor')
    args=cli.parse_args()
    if args.cmd=='doctor': sys.exit(doctor())
    if args.cmd=='prepare':prepare(args.files,args.folder)
    elif args.cmd=='find':find_boxes(args.folder,args.terms)
    else:build(args.folder,args.out)
