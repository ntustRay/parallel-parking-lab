import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const root=path.resolve('_site'),output=path.join(root,'screenshots');
const {version}=JSON.parse(await fs.readFile('package.json','utf8'));
await fs.mkdir(output,{recursive:true});
// The static build copies the published gallery. Never include its old
// measurements and screenshots in the artifact for a failed capture.
for (const file of ['manifest.json','runtime-review.json','index.html',
                    '02-driver.webp','cabin-left.webp','cabin-right.webp','cabin-rear.webp',
                    'setup.webp','mobile-reverse.webp','chase.webp'])
  await fs.rm(path.join(output, file), {force:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
try{
  const width=1440,height=960,errors=[];
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1}),converter=await browser.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('http://127.0.0.1:4173/**',async route=>{
    const url=new URL(route.request().url()),file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+path.sep))return route.fulfill({status:403,body:'Forbidden'});
    try{await route.fulfill({body:await fs.readFile(file),contentType:({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream'});}
    catch(error){if(error.code!=='ENOENT')throw error;await route.fulfill({status:404,body:'Not found'});}
  });
  await page.goto('http://127.0.0.1:4173/');
  await page.locator('#setup[open]').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  // Exercise the same static build at phone and tablet widths. Keep the
  // screenshots in the optional CI artifact, out of the downloadable game.
  const studio = page.locator('#studio');
  await studio.evaluate(img => img.decode());
  for (const [w,h] of [[360,740],[390,844],[844,390],[1280,720],[width,height]]) {
    await page.setViewportSize({width:w,height:h});
    const layout = await page.locator('#setup').evaluate(dialog => {
      const scroll = dialog.querySelector('.setup-scroll');
      const button = dialog.querySelector('#start').getBoundingClientRect();
      return scroll.scrollWidth <= scroll.clientWidth + 1 &&
        button.bottom <= innerHeight && button.top >= 0 &&
        button.left >= 0 && button.right <= innerWidth &&
        document.elementFromPoint(button.x+8, button.y+8)?.closest('button')?.id === 'start';
    });
    if (!layout) throw Error('Setup overflow or inaccessible start button at '+w+'x'+h);
    await page.screenshot({path:path.join(output,'setup-'+w+'.png')});
  }
  await page.locator('[data-vehicle="pickup"]').click();
  if(!await page.locator('#start').isDisabled()) throw Error('Locked car can start');
  await page.screenshot({path:path.join(output,'locked.png')});
  await page.locator('#return-car').click();
  await page.locator('#start').click();
  const captures=[];
  for(const [name,title,yaw] of [['02-driver','第一人稱・儀表與前擋',0],['cabin-left','左側・車窗與路面',-90],['cabin-right','右側・副駕座與門板',90],['cabin-rear','回頭・後座與後窗',145]]){
    await page.keyboard.press('k');
    await page.waitForFunction(()=>document.querySelector('#look-label').textContent==='正前方');
    if(yaw){
      // Start above the mirror overlays and the draggable steering wheel.
      const x=yaw<0?1000:300;
      await page.mouse.move(x,300);await page.mouse.down();
      await page.mouse.move(x+yaw*Math.PI/180/4.5*width,300);
      await page.waitForFunction(expected=>{
        const label=document.querySelector('#look-label').textContent;
        return label.startsWith(expected<0?'左側':'右側')&&Math.abs(Number(label.match(/\d+/)?.[0])-Math.abs(expected))<3;
      },yaw,{timeout:5000});
    }
    await page.waitForTimeout(500);
    const png=await page.screenshot(),file=name+'.webp';
    const base64=await converter.evaluate(async ({data,checkBottom})=>{
      const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
      const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;canvas.getContext('2d').drawImage(image,0,0);
      // A clipped WebGL canvas leaves a flat strip under the wheel.
      if (checkBottom) {
        const pixels = canvas.getContext('2d').getImageData(460, 926, 520, 1).data;
        const values = pixels.filter((_, i) => i % 4 === 1);
        if (Math.max(...values) - Math.min(...values) < 12)
          throw Error('Missing dashboard at the bottom of the viewport');
      }
      return canvas.toDataURL('image/webp',.86).split(',')[1];
    },{data:png.toString('base64'),checkBottom:yaw===0});
    await fs.writeFile(path.join(output,file),Buffer.from(base64,'base64'));
    const lookLabel=await page.locator('#look-label').textContent();
    captures.push({file,title,yaw,lookLabel,viewport:{width,height}});console.log('Cabin snapshot:',file,lookLabel);
    if(yaw)await page.mouse.up();
  }
  await page.keyboard.press('k');
  for (const [key, view] of [['4','chase'],['2','orbit'],['3','top'],['1','driver']]) {
    await page.keyboard.press(key);
    await page.locator('#view-'+view+'.selected').waitFor({state:'attached'});
    await page.waitForTimeout(300);
    await page.screenshot({path:path.join(output,view+'.png')});
  }
  await page.locator('#travel').click();
  await page.screenshot({path:path.join(output,'map.png')});
  await page.locator('#map-close').click();
  await page.locator('#hud-toggle').click();
  await page.screenshot({path:path.join(output,'coach.png')});
  await page.locator('#hud-toggle').click();
  await page.locator('#shortcut-toggle').click();
  await page.screenshot({path:path.join(output,'help.png')});
  await page.locator('#shortcuts-close').click();
  await page.locator('#finish').click();
  await page.screenshot({path:path.join(output,'result.png')});
  await page.locator('#again').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#gear-reverse').click();
  await page.locator('#gear-reverse.selected').waitFor();
  await page.screenshot({path:path.join(output,'mobile-reverse.png')});
  await page.locator('#hud-toggle').click();
  await page.screenshot({path:path.join(output,'mobile-coach.png')});
  await page.setViewportSize({width:844,height:390});
  await page.screenshot({path:path.join(output,'landscape-coach.png')});
  if(errors.length)throw new Error(errors.join("; "));
  const manifest={version,commit:process.env.GITHUB_SHA||null,capturedAt:new Date().toISOString(),complete:true,captures};
  await fs.writeFile(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  await fs.writeFile(path.join(output,'index.html'),`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>慢慢停・車內畫面</title><style>body{max-width:1100px;margin:32px auto;padding:0 20px;font:16px/1.6 system-ui;background:#14212a;color:#eef5f6}a{color:#a9ddd3}img{display:block;max-width:100%;height:auto;border-radius:8px}figure{margin:32px 0}</style><h1>慢慢停・v${version} 車內畫面</h1><p><a href="../">開始練習</a> · <a href="manifest.json">擷取紀錄</a></p>${captures.map(item=>`<figure><figcaption>${item.title}</figcaption><a href="${item.file}"><img src="${item.file}" alt="${item.title}" loading="lazy"></a></figure>`).join('')}</html>`);
}finally{await browser.close();}
