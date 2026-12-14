const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname,'..');
const expectedEvents = require('../src/data/events.json').length;
const server = spawn(process.execPath,['tools/serve.cjs'],{cwd:root,stdio:'ignore'});
(async()=>{
  await new Promise(r=>setTimeout(r,700));
  const browser=await chromium.launch({headless:true});
  for(const viewport of [{width:390,height:844,name:'mobile'},{width:1440,height:900,name:'desktop'}]){
    const page=await browser.newPage({viewport}); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4173/index.html');
    await page.locator('#eventsGrid').waitFor();
    if (await page.locator('#eventsGrid .event-card, #eventsArchiveGrid .event-card').count() !== expectedEvents) throw new Error('Event cards not rendered');
    const card = page.locator('#eventsGrid .event-card').first();
    if (await card.count()) {
      const description = card.locator('.event-description');
      if (await description.count()) {
        if (await description.evaluate(el => el.open)) throw new Error('Description should start collapsed');
        await card.locator('.event-description summary').click();
        if (!await description.evaluate(el => el.open)) throw new Error('Description did not expand');
        await card.locator('.event-description summary').click();
        if (await description.evaluate(el => el.open)) throw new Error('Description did not collapse');
      }
    }
    const archive = page.locator('#eventsArchive');
    if (await archive.count() && !await archive.evaluate(el => el.hidden)) {
      await archive.evaluate(el => { el.open = true; });
    }
    const posters = page.locator('#eventsGrid .event-card img.event-poster, #eventsArchiveGrid .event-card img.event-poster');
    if (await posters.count() !== expectedEvents) throw new Error('Missing event posters');
    for (const poster of await posters.all()) {
      await poster.scrollIntoViewIfNeeded();
      await poster.evaluate(img => img.decode());
    }
    if (await archive.count()) await archive.evaluate(el => { el.open = false; });
    const residents = page.locator('#residents .resident-card img');
    if (await residents.count() !== 8) throw new Error('Resident gallery is incomplete');
    await residents.last().scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const photo = document.querySelector('#residents .resident-card:last-child img');
      return photo.complete && photo.naturalWidth > 0;
    });
    if (await page.locator('#music, audio').count()) throw new Error('Music section is still present');
    if (await page.evaluate(() => performance.getEntriesByType('resource').some(
      entry => /\/audio\/|music[-_]data/.test(entry.name)
    ))) throw new Error('Music resources still load');
    await page.screenshot({path:path.join(root,`hhbar-${viewport.name}.png`),fullPage:true});
    if (await page.locator('body').evaluate(el => el.scrollWidth > el.clientWidth)) throw new Error(`Horizontal overflow on ${viewport.name}`);
    await page.goto('http://127.0.0.1:4173/menu.html');
    if (await page.locator('.menu-sheet').count() !== 7) throw new Error('Menu pages are incomplete');
    for (const preview of await page.locator('.menu-sheet img').all()) {
      await preview.scrollIntoViewIfNeeded();
      await preview.evaluate(image => image.decode());
    }
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error('Menu has horizontal overflow');
    await page.route('**/widget.js?*', route => route.fulfill({
      contentType: 'application/javascript',
      body: `document.addEventListener('click',event=>{if(event.target.closest('.restoplace-click-open')){window.__restoplaceOpens=(window.__restoplaceOpens||0)+1;window.__restoplaceItem=new URLSearchParams(location.search).get('open_item');window.__restoplaceCount=new URLSearchParams(location.search).get('count');}});`
    }));
    await page.goto('http://127.0.0.1:4173/booking.html'); await page.locator('#guestCount').selectOption('10');
    const tableIds = await page.evaluate(() => window.HHRestoplace?.config.tableIds);
    if(tableIds?.['1'] !== '830804' || tableIds?.['20'] !== '830823' || tableIds?.VIP !== '830890') throw new Error('RestoPlace table mapping failed');
    if(await page.locator('.table[data-capacity="2"]:visible').count()) throw new Error('Table filter failed');
    await page.locator('#tableOptions').getByRole('button', { name: /Столик 16/ }).click();
    if(await page.evaluate(() => window.__restoplaceOpens || 0)) throw new Error('Widget opened before photo preview');
    if(!await page.locator('#tablePreviewModal').evaluate(el => el.classList.contains('active'))) throw new Error('Table photo preview did not open');
    if(await page.locator('#tablePreviewTitle').innerText() !== 'Столик 16') throw new Error('Wrong table photo title');
    await page.locator('#tablePreviewImage').evaluate(image => new Promise((resolve,reject) => { if(image.complete) return image.naturalWidth ? resolve() : reject(new Error('Table photo failed')); image.onload=resolve; image.onerror=()=>reject(new Error('Table photo failed')); }));
    if(!await page.locator('#tablePreviewImage').getAttribute('src').then(src => src.endsWith('table-16.jpg'))) throw new Error('Wrong table photo');
    await page.screenshot({path:path.join(root,`hhbar-table-preview-${viewport.name}.png`)});
    await page.locator('#tablePreviewModal [data-restoplace-booking]').click();
    await page.waitForFunction(() => window.__restoplaceOpens === 1);
    if(await page.locator('#tablePreviewModal').evaluate(el => el.classList.contains('active'))) throw new Error('Photo preview blocks RestoPlace');
    if(await page.evaluate(() => window.__restoplaceItem) !== '830819') throw new Error('Specific RestoPlace table was not forwarded');
    if(await page.evaluate(() => window.__restoplaceCount) !== '10') throw new Error('RestoPlace guest count was not forwarded');
    await page.locator('#guestCount').selectOption('3');
    await page.locator('.table[data-table="14"]').focus();
    await page.keyboard.press('Enter');
    if(!await page.locator('#tablePreviewModal').evaluate(el => el.classList.contains('active'))) throw new Error('Keyboard did not open photo preview');
    await page.keyboard.press('Escape');
    if(await page.locator('#tablePreviewModal').evaluate(el => el.classList.contains('active'))) throw new Error('Escape did not close photo preview');
    if(!await page.locator('.table[data-table="14"]').evaluate(el => el === document.activeElement)) throw new Error('Focus did not return to table');
    await page.locator('.table[data-table="14"]').click();
    await page.locator('#tablePreviewModal [data-restoplace-booking]').click();
    await page.waitForFunction(() => window.__restoplaceOpens === 2);
    if(await page.evaluate(() => window.__restoplaceItem) !== '830817') throw new Error('Table 14 was not forwarded to live RestoPlace availability');
    if(await page.evaluate(() => location.search) !== '') throw new Error('Temporary booking query was not restored');
    if(!await page.locator('.table[data-table="14"]').evaluate(el => el.classList.contains('selected'))) throw new Error('Selected table state failed');
    await page.locator('.table[data-table="15"]').click();
    await page.waitForFunction(() => document.querySelector('#tablePreviewImage')?.alt === 'Зал HHBAR');
    if(!await page.locator('#tablePreviewText').innerText().then(text => text.includes('Фото именно этого столика пока нет'))) throw new Error('Missing photo fallback is unclear');
    await page.locator('#tablePreviewModal [data-restoplace-booking]').click();
    await page.waitForFunction(() => window.__restoplaceOpens === 3);
    if(await page.evaluate(() => window.__restoplaceItem) !== '830818') throw new Error('Table 15 did not retain its booking ID after photo fallback');
    if(await page.locator('body').evaluate(el => el.scrollWidth > el.clientWidth)) throw new Error(`Booking overflow on ${viewport.name}`);
    await page.screenshot({path:path.join(root,`hhbar-booking-${viewport.name}.png`),fullPage:true});
    if(errors.length) throw new Error(errors.join('; '));
  }
  const localPage=await browser.newPage({viewport:{width:1440,height:900}}); const localErrors=[]; localPage.on('pageerror',e=>localErrors.push(e.message));
  await localPage.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'domcontentloaded'});
  await localPage.locator('#eventsGrid').waitFor();
  const localEvents = localPage.locator('#eventsGrid .event-card, #eventsArchiveGrid .event-card');
  if (await localEvents.count() !== expectedEvents) throw new Error('Local-file events failed');
  const eventSrc = await localEvents.filter({ hasText: '8 лет HHBAR' }).locator('img').getAttribute('src');
  if (!eventSrc.startsWith('file:')) throw new Error('Local event poster URL is invalid');
  if (await localPage.locator('#residents img[loading="lazy"]').count() !== 8) throw new Error('Local resident gallery is incomplete');
  if(localErrors.length) throw new Error(`Local-file errors: ${localErrors.join('; ')}`);
  await browser.close(); server.kill(); console.log('Browser checks passed; screenshots created.');
})().catch(error=>{server.kill();console.error(error);process.exit(1);});
