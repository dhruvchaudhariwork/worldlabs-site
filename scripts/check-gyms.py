"""Headless page QA; never attaches to a desktop or an existing user browser."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path('.dev/gyms-qa');out.mkdir(parents=True,exist_ok=True)
errors=[];results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width,height in [(1440,1050),(1024,900),(768,1024),(375,812)]:
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1)
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto('http://localhost:3000/gyms',wait_until='networkidle')
        page.evaluate('document.fonts.ready')
        page.locator('img').evaluate_all('(images)=>images.forEach(i=>i.loading="eager")')
        page.wait_for_function('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')
        page.evaluate('Promise.all(Array.from(document.images).map(i=>i.decode().catch(()=>{})))')
        assert page.locator('h1').count()==1
        assert page.locator('.gym-card:visible').count()==10
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),f'Overflow at {width}'
        assert page.locator('img').evaluate_all('(images)=>images.every(i=>i.complete&&i.naturalWidth>0)')
        page.screenshot(path=str(out/f'gyms-{width}.png'),full_page=True)
        page.get_by_role('button',name='Cross-tool',exact=True).click()
        assert page.locator('.gym-card:visible').count()==3
        page.get_by_role('button',name='Godot',exact=True).click()
        assert page.locator('.gym-card:visible').count()==4
        page.get_by_role('button',name='All gyms 10',exact=True).click()
        page.get_by_role('searchbox').fill('occlusion')
        assert page.locator('.gym-card:visible').count()==1
        page.get_by_role('searchbox').fill('not-a-gym')
        assert page.locator('.empty').is_visible()
        page.get_by_role('searchbox').fill('')
        page.locator('#gate_foundry summary').click()
        assert page.locator('#gate_foundry details').get_attribute('open') is not None
        assert page.locator('#gate_foundry .scope').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        # Every local evidence link is readable and contains its canonical independent result.
        for link in page.locator('.brief-links a:first-child').all():
            response=page.request.get('http://localhost:3000'+link.get_attribute('href'))
            assert response.ok
            assert response.json()['canonical_episode']['independent_verified']
        results.append({'viewport':[width,height],'overflow':False,'cards':10,'filters':'pass','details':'pass','evidence_links':10})
        page.close()
    page=browser.new_page(java_script_enabled=False,viewport={'width':375,'height':812})
    page.goto('http://localhost:3000/gyms');assert page.locator('.gym-card').count()==10
    page.locator('#spanworks summary').click();assert page.locator('#spanworks .brief').is_visible()
    results.append({'javascript_disabled':'all cards and native details readable'})
    browser.close()
assert not errors,errors
(out/'results.json').write_text(json.dumps({'passed':True,'results':results,'page_errors':errors},indent=2))
print(json.dumps({'passed':True,'viewports':len(results)-1,'page_errors':errors}))
