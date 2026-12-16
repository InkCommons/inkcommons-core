import { build } from 'esbuild';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const entry = `
import { editDrawing, emptyDrawing, toInkml } from './dist/editor-host.js';
const values=new Map([['pwo.draw.pressure','0'],['pwo.pdf.signature',JSON.stringify({png:'iVBORw0KGgo=',width:1,height:1})]]), calls=[];
const storage={getItem(key){calls.push(['get',key]);return values.get(key)??null},setItem(key,value){calls.push(['set',key,value]);values.set(key,value)},removeItem(key){calls.push(['remove',key]);values.delete(key)}};
window.inkStorage={calls,values,open:(useStorage)=>{window.result=editDrawing(document.getElementById('editor'),toInkml(emptyDrawing(1200,800)),{tool:'free',sketch:true,full:true,ink:'full',storage:useStorage?storage:undefined});}};
`;
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd(),loader:'ts'},bundle:true,format:'iife',platform:'browser',write:false});
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:1280,height:850}}); const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setContent('<div id="editor"></div>');
 await page.evaluate(()=>{window.browserStorageReads=0;Object.defineProperty(window,'localStorage',{configurable:true,get(){window.browserStorageReads++;throw new Error('unexpected browser storage')}})});
 await page.addStyleTag({path:'dist/styles.css'}); await page.addScriptTag({content:bundle.outputFiles[0].text});
 await page.evaluate(()=>window.inkStorage.open(true));
 const dialog=page.locator('dialog.draw-dialog'); await dialog.waitFor();
 const pressure=dialog.getByRole('button',{name:'Pressure',exact:true}); assert.equal(await pressure.getAttribute('aria-pressed'),'false');
 await pressure.click(); assert.equal(await pressure.getAttribute('aria-pressed'),'true');
 assert.ok(await page.evaluate(()=>window.inkStorage.calls.some(call=>call[0]==='set'&&call[1]==='pwo.draw.pressure'&&call[2]==='1')));
 await dialog.getByRole('button',{name:/more tools/i}).click();
 await dialog.getByRole('button',{name:/sign/i}).first().click();
 const signature=page.locator('dialog.signature-dialog');await signature.waitFor();
 assert.ok(await page.evaluate(()=>window.inkStorage.calls.some(call=>call[0]==='get'&&call[1]==='pwo.pdf.signature')));
 await signature.getByRole('button',{name:'Forget it'}).click();
 assert.ok(await page.evaluate(()=>window.inkStorage.calls.some(call=>call[0]==='remove'&&call[1]==='pwo.pdf.signature')));
 await signature.getByRole('button',{name:'Cancel'}).click();
 await dialog.getByRole('button',{name:'Cancel',exact:true}).click(); await page.evaluate(()=>window.result);
 await page.evaluate(()=>window.inkStorage.open(false)); await dialog.waitFor();
 assert.equal(await dialog.getByRole('button',{name:'Pressure',exact:true}).getAttribute('aria-pressed'),'true');
 await dialog.getByRole('button',{name:'Cancel',exact:true}).click(); await page.evaluate(()=>window.result);
 assert.equal(await page.evaluate(()=>window.browserStorageReads),0);assert.deepEqual(errors,[]);
 console.log('Host storage for pressure and remembered signature; no browser storage fallback: OK');
} finally { await browser.close(); }
