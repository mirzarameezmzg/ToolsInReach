#!/usr/bin/env python3
"""Process a single allowlisted job. No shell invocation or network access in tool logic."""
import sys,json,pathlib,os,subprocess,zipfile,base64,math,re,signal
ROOT=pathlib.Path(__file__).resolve().parent

def need(x,msg):
    if not x: raise ValueError(msg)
def integer(x,lo,hi):
    y=float(x); need(math.isfinite(y) and y.is_integer() and lo<=y<=hi,f'Enter integer {lo}–{hi}');return int(y)
def num(x,lo,hi):
    y=float(x);need(math.isfinite(y) and lo<=y<=hi,f'Enter number {lo}–{hi}');return y

def validate_office(path):
    with path.open('rb') as stream:
        magic = stream.read(8)
    if path.suffix in {'.doc', '.xls', '.ppt'}:
        need(magic == bytes.fromhex('d0cf11e0a1b11ae1'), 'Incorrect document format')
        return
    need(zipfile.is_zipfile(path), 'Incorrect document format')
    with zipfile.ZipFile(path) as archive:
        members = archive.infolist()
        need(len(members) <= 4096, 'Document contains too many entries')
        need(sum(member.file_size for member in members) <= 128 * 1024**2,
             'Expanded document exceeds 128 MiB')
        names = set()
        for member in members:
            entry = pathlib.PurePosixPath(member.filename)
            need(not entry.is_absolute() and '..' not in entry.parts and '\\' not in member.filename,
                 'Invalid document entry')
            need(not (member.flag_bits & 1) and member.filename not in names, 'Invalid document entry')
            names.add(member.filename)
        ooxml = {'.docx': 'word/document.xml', '.xlsx': 'xl/workbook.xml',
                 '.pptx': 'ppt/presentation.xml'}
        if path.suffix in ooxml:
            need({'[Content_Types].xml', ooxml[path.suffix]} <= names, 'Incorrect document format')
        else:
            odf = {'.odt': b'text', '.ods': b'spreadsheet', '.odp': b'presentation'}
            need({'mimetype', 'content.xml'} <= names, 'Incorrect document format')
            with archive.open('mimetype') as mime:
                need(mime.read(256) == b'application/vnd.oasis.opendocument.' + odf[path.suffix],
                     'Incorrect document format')


def process(job):
    p = pathlib.Path(job['dir']).resolve()
    catalog = {tool['id']: tool for tool in json.loads((ROOT / 'catalog.json').read_text())}
    t = catalog.get(job['id'])
    need(t and t['engine'] == 'server', 'Invalid operation')
    op = t['op']
    v, files = job['values'], job['files']
    need(isinstance(v, dict) and isinstance(files, list), 'Invalid job inputs')
    for value in v.values():
        need(isinstance(value, str) and len(value.encode()) <= 200000, 'Invalid input')
    a, b, c, d, s = (v.get(name, '') for name in ('a', 'b', 'c', 'd', 'text'))
    file_field = next((field for field in t['fields'] if field['type'] == 'file'), None)
    if file_field:
        need(1 <= len(files) <= (20 if file_field['multiple'] else 1), 'Invalid file count')
    else:
        need(not files, 'Unexpected upload')
    fs = []
    total = 0
    for name in files:
        need(isinstance(name, str) and re.fullmatch(r'input-\d+\.[a-z0-9]{1,8}', name), 'Invalid upload name')
        path = p / name
        need(not path.is_symlink() and path.is_file(), 'Invalid upload')
        size = path.stat().st_size
        need(0 < size <= 25 * 1024**2, 'Invalid upload size')
        total += size
        fs.append(path)
    need(total <= 50 * 1024**2, 'Uploads exceed 50 MiB')
    def target(ext):return p/('result.'+ext)
    def text(x):
        q=target('txt');q.write_text(str(x),encoding='utf-8');return q
    def archive(items):
        q=target('zip');need(items,'No output files found')
        with zipfile.ZipFile(q,'w',zipfile.ZIP_DEFLATED) as z:
            for x in items:z.write(x,x.name)
        return q
    def cmd(args,timeout=120):
        env = {'PATH': os.environ.get('PATH', os.defpath),
               'HOME': str(p), 'TMPDIR': str(p), 'LANG': 'C.UTF-8'}
        try:
            with subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                  env=env, start_new_session=True) as child:
                try:
                    stdout, _ = child.communicate(timeout=timeout)
                finally:
                    if child.returncode is None:
                        try:
                            os.killpg(child.pid, signal.SIGKILL)
                        except ProcessLookupError:
                            pass
                        child.wait()
                need(child.returncode == 0, f'{args[0]} could not process this file')
                return stdout
        except FileNotFoundError:
            raise ValueError(f'Missing engine: {args[0]}') from None
        except subprocess.TimeoutExpired:
            raise ValueError('Processing exceeded time limit') from None
    if t['category']=='Image':
        from PIL import Image,ImageOps,ImageFilter,ImageEnhance,ImageDraw,ImageFont,ExifTags
        Image.MAX_IMAGE_PIXELS=30_000_000
        need(fs,'Select image'); im=Image.open(fs[0]);need(im.width*im.height<=30_000_000,'Image too large');im.load();
        if op=='image-info':return text(json.dumps(dict(format=im.format,width=im.width,height=im.height,mode=im.mode,frames=getattr(im,'n_frames',1)),indent=2))
        if op=='exif':return text(json.dumps({ExifTags.TAGS.get(k,k):str(x) for k,x in im.getexif().items()},indent=2))
        if op=='image-base64':return text(base64.b64encode(fs[0].read_bytes()).decode())
        if op=='image-ocr':return text(cmd(['tesseract',str(fs[0]),'stdout','-l','eng']).decode(errors='replace'))
        if op=='palette':
            x=im.convert('RGB');x.thumbnail((256,256));x=x.quantize(colors=8);pal=x.getpalette();return text('\n'.join('#%02x%02x%02x'%tuple(pal[i*3:i*3+3])+f' ({count} pixels)' for count,i in sorted(x.getcolors(),reverse=True)))
        im=ImageOps.exif_transpose(im).convert('RGBA');ext='png'
        def flatten(x):
            q=Image.new('RGB',x.size,'white');q.paste(x,mask=x.getchannel('A'));return q
        if op=='image-convert':ext=t['format']
        elif op=='grayscale':im=ImageOps.grayscale(im)
        elif op=='invert':im=ImageOps.invert(im.convert('RGB'))
        elif op=='sepia':im=ImageOps.colorize(ImageOps.grayscale(im),'#301e13','#fff1ce')
        elif op=='autocontrast':im=ImageOps.autocontrast(im.convert('RGB'))
        elif op=='equalize':im=ImageOps.equalize(im.convert('RGB'))
        elif op=='mirror':im=ImageOps.mirror(im)
        elif op=='flip':im=ImageOps.flip(im)
        elif op in ('rotate90','rotate180','rotate270'):im=im.rotate(-int(op[6:]),expand=True)
        elif op in ('edge','emboss','sharpen','smooth','contour','detail'):
            im=im.convert('RGB').filter({'edge':ImageFilter.FIND_EDGES,'emboss':ImageFilter.EMBOSS,'sharpen':ImageFilter.SHARPEN,'smooth':ImageFilter.SMOOTH,'contour':ImageFilter.CONTOUR,'detail':ImageFilter.DETAIL}[op])
        elif op=='strip-metadata':im=Image.frombytes(im.mode,im.size,im.tobytes())
        elif op=='thumbnail':im.thumbnail((256,256))
        elif op=='favicon':im=ImageOps.contain(im,(32,32));ext='ico';q=Image.new('RGBA',(32,32));q.paste(im,((32-im.width)//2,(32-im.height)//2));im=q
        elif op=='image-resize':
            w,h=integer(a,1,10000),integer(b,1,10000);need(w*h<=30_000_000,'Output too large');im=im.resize((w,h),Image.Resampling.LANCZOS)
        elif op=='image-crop':
            x,y,w,h=integer(a,0,im.width-1),integer(b,0,im.height-1),integer(c,1,im.width),integer(d,1,im.height);need(x+w<=im.width and y+h<=im.height,'Crop outside image');im=im.crop((x,y,x+w,y+h))
        elif op=='image-compress':return save_jpg(flatten(im),target('jpg'),integer(a,1,95))
        elif op in ('brightness','contrast','saturation'):im={'brightness':ImageEnhance.Brightness,'contrast':ImageEnhance.Contrast,'saturation':ImageEnhance.Color}[op](im).enhance(num(a,0,10))
        elif op=='blur':im=im.filter(ImageFilter.GaussianBlur(num(a,0,100)))
        elif op=='rotate-custom':im=im.rotate(-num(a,-360,360),expand=True)
        elif op=='image-watermark':
            draw=ImageDraw.Draw(im); font=ImageFont.load_default(size=max(12,min(100,im.width//25)));draw.text((10,max(0,im.height-3*max(12,min(100,im.width//25)))),a[:200],font=font,fill='white',stroke_width=2,stroke_fill='black')
        else:raise ValueError('Unsupported image operation')
        if ext in ('jpg','pdf','ppm','bmp'):im=flatten(im) if im.mode=='RGBA' else im.convert('RGB')
        q=target(ext);im.save(q);return q
    if t['category']=='PDF':
        if op in ('word-pdf','excel-pdf','ppt-pdf'):
            need(len(fs)==1,'Select one office document'); allowed={'word-pdf':{'.doc','.docx','.odt'},'excel-pdf':{'.xls','.xlsx','.ods'},'ppt-pdf':{'.ppt','.pptx','.odp'}};need(fs[0].suffix.lower() in allowed[op],'Incorrect document format');validate_office(fs[0]);out=p/'office';out.mkdir();cmd(['libreoffice','-env:UserInstallation='+ (p/'lo-profile').as_uri(),'--headless','--convert-to','pdf','--outdir',str(out),str(fs[0])]);q=out/(fs[0].stem+'.pdf');need(q.exists(),'No PDF output');q.rename(target('pdf'));return target('pdf')
        import pymupdf as fitz
        def save(doc,**kw):q=target('pdf');doc.save(q,**kw);return q
        def render_page(page, scale):
            bounds = (page.rect * scale).irect
            need(0 < bounds.width * bounds.height <= 30_000_000, 'PDF page is too large to render')
            return page.get_pixmap(matrix=fitz.Matrix(scale, scale))
        def openpdf(x):
            z=fitz.open(x);need(z.is_pdf,'Select a PDF');need(not z.needs_pass,'PDF requires password');need(0<len(z)<=300,'PDF must contain 1–300 pages');return z
        if op=='text-pdf':
            from reportlab.pdfgen.canvas import Canvas
            from reportlab.lib.utils import simpleSplit
            from reportlab.pdfbase import pdfmetrics
            from reportlab.pdfbase.ttfonts import TTFont
            q=target('pdf');cv=Canvas(str(q),pagesize=(595,842));font='Helvetica';path=pathlib.Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
            if path.exists():pdfmetrics.registerFont(TTFont('DejaVu',str(path)));font='DejaVu'
            cv.setFont(font,11);y=800
            for line in s.splitlines() or ['']:
                for z in simpleSplit(line,font,11,515) or ['']:
                    if y<42:cv.showPage();cv.setFont(font,11);y=800
                    cv.drawString(40,y,z);y-=16
            cv.save();return q
        if op=='images-pdf':
            from PIL import Image,ImageOps
            z=fitz.open()
            for f in fs:
                with Image.open(f) as im:
                    need(im.width*im.height<=30_000_000,'Image too large');im=ImageOps.exif_transpose(im).convert('RGB');img=p/(f.stem+'-converted.jpg');im.save(img,'JPEG',quality=90);pg=z.new_page(width=595,height=842);pg.insert_image(pg.rect+ (20,20,-20,-20),filename=str(img),keep_proportion=True)
            return save(z)
        if op=='pdf-merge':
            z=fitz.open()
            for f in fs:
                with openpdf(f) as doc:
                    need(len(z)+len(doc)<=500,'Merged PDF exceeds 500 pages')
                    z.insert_pdf(doc)
            return save(z)
        if op=='pdf-unlock':
            z=fitz.open(fs[0]);need(z.is_pdf,'Select a PDF');need(not z.needs_pass or z.authenticate(a),'Incorrect password');need(0<len(z)<=300,'PDF must contain 1–300 pages');return save(z,encryption=fitz.PDF_ENCRYPT_NONE)
        z=openpdf(fs[0]);total=len(z)
        def select(s):
            result=[]
            for token in s.split(','):
                m=re.fullmatch(r'\s*(\d+)(?:\s*-\s*(\d+))?\s*',token);need(m,'Use page numbers and ranges');start=int(m[1]);end=int(m[2] or m[1]);need(1<=start<=end<=total,'Page outside PDF');result.extend(range(start-1,end));need(len(result)<=500,'Too many pages')
            return result
        if op in ('pdf-text','pdf-ocr'):
            if op=='pdf-text':return text('\n\n'.join(pg.get_text() for pg in z))
            need(total<=30,'OCR supports up to 30 pages');res=[]
            for i,pg in enumerate(z):
                q=p/f'ocr-{i}.png';render_page(pg, 1.5).save(q);res.append(cmd(['tesseract',str(q),'stdout','-l','eng'],30).decode(errors='replace'))
            return text('\n\n'.join(res))
        if op=='pdf-info':return text(json.dumps({'pages':total,'metadata':z.metadata,'page_sizes':[list(pg.rect) for pg in z]},indent=2))
        if op=='pdf-metadata':return text(json.dumps(z.metadata,indent=2))
        if op=='pdf-links':return text(json.dumps([{'page':i+1,'uri':link.get('uri'),'target_page':link.get('page')} for i,pg in enumerate(z) for link in pg.get_links()],indent=2))
        if op=='pdf-toc':return text(json.dumps(z.get_toc(),indent=2))
        if op=='pdf-word':
            from docx import Document
            doc=Document()
            for i,pg in enumerate(z):
                if i:doc.add_page_break()
                for line in pg.get_text().splitlines():doc.add_paragraph(line)
            q=target('docx');doc.save(q);return q
        if op=='pdf-excel':
            from openpyxl import Workbook
            wb=Workbook();wb.remove(wb.active);n=0
            for i,pg in enumerate(z):
                for table in pg.find_tables().tables:
                    n+=1;ws=wb.create_sheet(f'P{i+1} table {n}')
                    for row in table.extract():
                        ws.append([("'"+x if isinstance(x,str) and x.startswith(('=','+','-','@')) else x) for x in row])
            need(n,'No detectable tables found');q=target('xlsx');wb.save(q);return q
        if op=='pdf-split':
            items=[]
            for i in range(total):
                q=p/f'page-{i+1:03}.pdf';o=fitz.open();o.insert_pdf(z,from_page=i,to_page=i);o.save(q);o.close();items.append(q)
            return archive(items)
        if op in ('pdf-jpg','pdf-png','pdf-webp','pdf-thumb'):
            from PIL import Image
            ext={'pdf-jpg':'jpg','pdf-png':'png','pdf-webp':'webp','pdf-thumb':'png'}[op];items=[]
            for i,pg in enumerate(z):
                q=target(ext) if op=='pdf-thumb' else p/f'page-{i+1:03}.{ext}';pix=render_page(pg, .5 if op=='pdf-thumb' else 1.5);Image.frombytes('RGB',(pix.width,pix.height),pix.samples).save(q);items.append(q)
                if op=='pdf-thumb':return q
            return archive(items)
        if op=='pdf-images':
            items=[];seen=set()
            for pg in z:
                for im in pg.get_images():
                    if im[0] in seen:continue
                    seen.add(im[0]);im=z.extract_image(im[0]);q=p/f'image-{len(seen):03}.{im["ext"]}';q.write_bytes(im['image']);items.append(q)
            return archive(items)
        if op in ('pdf-a4','pdf-letter'):
            w,h=(595,842) if op=='pdf-a4' else (612,792);o=fitz.open()
            for i in range(total):pg=o.new_page(width=w,height=h);pg.show_pdf_page(pg.rect+(15,15,-15,-15),z,i)
            return save(o)
        if op in ('pdf-extract','pdf-delete','pdf-reorder','pdf-reverse','pdf-even','pdf-odd','pdf-duplicate'):
            ix=select(a) if op in ('pdf-extract','pdf-delete','pdf-reorder','pdf-duplicate') else []
            if op=='pdf-delete':ix=[i for i in range(total) if i not in set(ix)]
            elif op=='pdf-reverse':ix=list(reversed(range(total)))
            elif op=='pdf-even':ix=list(range(1,total,2))
            elif op=='pdf-odd':ix=list(range(0,total,2))
            elif op=='pdf-duplicate':ix=list(range(total))+ix
            need(ix,'No pages selected');z.select(ix)
        elif op.startswith('pdf-rotate'):
            deg=int(op.replace('pdf-rotate',''))
            for pg in z:pg.set_rotation((pg.rotation+deg)%360)
        elif op in ('pdf-watermark','pdf-number','pdf-header','pdf-footer'):
            for i,pg in enumerate(z):
                label=str(i+1) if op=='pdf-number' else a[:200];r=pg.rect;x=20;y=r.height-20 if op in ('pdf-number','pdf-footer') else 28 if op=='pdf-header' else r.height/2;pg.insert_text((x,y),label,fontsize=11 if op!='pdf-watermark' else 20,color=(.3,.3,.3),fill_opacity=.55 if op=='pdf-watermark' else 1)
        elif op=='pdf-edit-meta':z.set_metadata({**z.metadata,'title':a,'author':b,'subject':c,'keywords':d,'format':None,'encryption':None})
        elif op=='pdf-clear-meta':z.set_metadata({});z.del_xml_metadata()
        elif op=='pdf-compress':return save(z,garbage=4,deflate=True,clean=True)
        elif op=='pdf-protect':need(4<=len(a)<=100,'Use a 4–100 character password');return save(z,encryption=fitz.PDF_ENCRYPT_AES_256,user_pw=a,owner_pw=a)
        elif op=='pdf-blank':z.new_page(width=595,height=842)
        elif op=='pdf-crop':
            m=num(a,0,500)
            for pg in z:
                r=pg.cropbox;need(r.width>2*m and r.height>2*m,'Margin too large');pg.set_cropbox(r+(m,m,-m,-m))
        else:raise ValueError('Unsupported PDF operation')
        return save(z)
    if t['category']=='Video':
        formats = 'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,avi,mpeg,mpegts,flv,asf,ogg,rm,dv,mxf'
        f=fs[0];info=json.loads(cmd(['ffprobe','-v','error','-protocol_whitelist','file','-format_whitelist',formats,'-show_format','-show_streams','-of','json',str(f)],20));streams=info.get('streams',[]);need(any(x.get('codec_type')=='video' for x in streams),'Select video');audio=any(x.get('codec_type')=='audio' for x in streams);duration=float(info['format'].get('duration',0));need(0<duration<=600,'Video must be up to 10 minutes');
        need(all(0 < x.get('width', 0) * x.get('height', 0) <= 16_777_216 for x in streams if x.get('codec_type') == 'video'), 'Video dimensions out of range')
        if op=='video-info':
            info['format'].pop('filename', None)
            return text(json.dumps(info,indent=2))
        args=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-threads','2','-protocol_whitelist','file','-format_whitelist',formats,'-i',str(f)];opts=[];ext='mp4';vf=None;af=None
        if op=='video-webm':ext='webm';opts=['-c:v','libvpx-vp9','-b:v','0','-crf','32','-c:a','libopus']
        elif op in ('video-mp3','video-wav'):ext=op[6:];opts=['-vn','-c:a','libmp3lame' if ext=='mp3' else 'pcm_s16le'];need(audio,'Video has no audio')
        elif op=='video-gif':ext='gif';opts=['-t','10','-an'];vf='fps=10,scale=480:-1:flags=lanczos'
        elif op=='video-thumbnail':ext='jpg';opts=['-ss',str(num(a,0,duration)), '-frames:v','1','-an']
        elif op=='video-compress':opts=['-crf',str(integer(a,18,35))]
        elif op=='video-trim':opts=['-ss',str(num(a,0,duration)), '-t',str(num(b,.05,600))]
        elif op=='video-resize':vf=f'scale={integer(a,2,1920)}:{integer(b,2,1920)},pad=ceil(iw/2)*2:ceil(ih/2)*2'
        elif op=='video-crop':vf=f'crop={integer(c,2,1920)}:{integer(d,2,1920)}:{integer(a,0,4000)}:{integer(b,0,4000)},pad=ceil(iw/2)*2:ceil(ih/2)*2'
        elif op=='video-rotate':vf='transpose=1,pad=ceil(iw/2)*2:ceil(ih/2)*2'
        elif op=='video-mute':opts=['-an']
        elif op=='video-flip':vf='hflip'
        elif op=='video-speed':speed=num(a,.5,2);vf=f'setpts={1/speed}*PTS';af=f'atempo={speed}' if audio else None
        elif op!='video-mp4':raise ValueError('Unsupported video operation')
        if ext=='mp4':opts+=['-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart'];vf=vf or 'pad=ceil(iw/2)*2:ceil(ih/2)*2'
        if vf:opts+=['-vf',vf]
        if af:opts+=['-af',af]
        q=target(ext);cmd(args+opts+['-threads','2','-fs','104857601',str(q)],150);need(q.exists() and q.stat().st_size>0,'No output produced');return q
    raise ValueError('Unknown category')
def save_jpg(im,q,quality):im.save(q,quality=quality,optimize=True);return q
if __name__=='__main__':
    try:
        import resource
        signal.signal(signal.SIGTERM, lambda *_: sys.exit(124))
        signal.signal(signal.SIGALRM, lambda *_: sys.exit(124))
        signal.alarm(155)
        resource.setrlimit(resource.RLIMIT_FSIZE, (110 * 1024**2, 110 * 1024**2))
        resource.setrlimit(resource.RLIMIT_AS, (2 * 1024**3, 2 * 1024**3))
        job=json.loads(pathlib.Path(sys.argv[1]).read_text());q=process(job);need(q.exists() and q.stat().st_size<=100*1024*1024,'Output exceeds limit');print(json.dumps({'ok':True,'file':q.name}))
    except ValueError as e:
        print(json.dumps({'ok': False, 'error': str(e)[:300]}))
        sys.exit(1)
    except Exception as e:
        print(json.dumps({'ok': False, 'error': 'Could not process this input. Check the file format and tool requirements.'}))
        print(type(e).__name__, file=sys.stderr)
        sys.exit(1)
