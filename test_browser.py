import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
base=os.environ.get('YARN_URL','http://127.0.0.1:8174')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':1440,'height':950},permissions=['clipboard-read','clipboard-write'],reduced_motion='reduce')
    page=ctx.new_page()
    errors=[]
    rejected=[]
    writes=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:rejected.append((r.status,r.url)) if r.status>=400 else None)
    page.on('request',lambda r:writes.append((r.method,r.url)) if r.method!='GET' else None)
    res=page.goto(base,wait_until='networkidle')
    assert res.ok
    expect(page.locator('h1')).to_contain_text('Separate orders.')
    expect(page.locator('#tonnes')).to_have_text('23')
    expect(page.locator('#saving')).to_contain_text('₹1,38,000')
    page.locator('#qty1').fill('15')
    expect(page.locator('#tonnes')).to_have_text('28')
    page.locator('#bulk').fill('270')
    expect(page.locator('#saving')).to_contain_text('higher')
    page.locator('#fibre').select_option('100% viscose')
    expect(page.locator('#match-title')).to_contain_text('Keep this requirement separate')
    page.locator('#cat').select_option('filament')
    expect(page.locator('#count-label')).to_contain_text('Linear density')
    expect(page.locator('#match-title')).to_contain_text('Matches the sample profile')
    for role, extra in [('buyer',{'Textile sector':'Weaving','Approximate procurement volume (tonnes)':'5','Interest in collective purchasing':'Interested','Yarn requirements':'30 Ne cotton'}),('mill',{'Yarn categories manufactured':'Cotton yarn','Approximate monthly capacity (tonnes)':'30','Interest in participating':'Interested'})]:
        page.locator(f'[data-open={role}]').click()
        expect(page.locator('#interest')).to_be_visible()
        page.get_by_role('button',name='Preview draft').click()
        assert not page.locator('#interest-form').evaluate('(f)=>f.checkValidity()')
        pairs={'Name':'Sample Person','Company':'Sample Co','Business email':'test@example.invalid','Phone number':'+91 98765 43210','City / location':'Bathinda'}|extra
        for field,value in pairs.items():
            elm=page.get_by_label(field,exact=True)
            if elm.evaluate('(e)=>e.tagName')=='SELECT': elm.select_option(value)
            else: elm.fill(value)
        page.get_by_role('button',name='Preview draft').click()
        expect(page.locator('#draft')).to_be_visible()
        expect(page.locator('#draft-text')).to_contain_text('Sample Co')
        with page.expect_download() as event: page.get_by_role('button',name='Download draft').click()
        download=event.value
        assert download.suggested_filename==f'yarnbridge-{role}-draft.txt'
        assert 'Not sent or submitted' in Path(download.path()).read_text()
        page.keyboard.press('Escape')
        expect(page.locator('#interest')).not_to_be_visible()
    page.locator('summary').first.click()
    expect(page.locator('details[open]')).to_have_count(1)
    page.locator('#share').click()
    expect(page.locator('#share-status')).to_have_text('Site link copied.')
    assert page.evaluate('navigator.clipboard.readText()').rstrip('/')==base.rstrip('/')
    assert page.request.get(base+'/social.png').ok
    assert not writes and not rejected and not errors,(writes,rejected,errors)
    page.evaluate('window.scrollTo(0,0)')
    page.screenshot(path='/tmp/yarnbridge-desktop.png')
    for width in [320,390,768,1024]:
        phone=browser.new_page(viewport={'width':width,'height':844},reduced_motion='reduce')
        phone.goto(base); assert phone.evaluate('document.documentElement.scrollWidth === innerWidth'),width
        if width<=800:
            phone.locator('.menu').click()
            expect(phone.locator('#menu')).to_be_visible()
            phone.locator('#menu').get_by_text('Calculator').click()
            expect(phone.locator('#menu')).not_to_be_visible()
            assert phone.evaluate('location.hash')=='#calculator'
        if width==390:
            phone.evaluate('window.scrollTo(0,0)')
            phone.screenshot(path='/tmp/yarnbridge-mobile.png')
        phone.close()
    print('PASS: calculator, spec compatibility, buyer + mill validation/download, FAQ, clipboard, all assets, no form network writes, mobile navigation and no horizontal overflow at 320–1440 px')
