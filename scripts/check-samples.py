"""Compare the public browser view with checked-in release records. Run with a local dev server."""
import hashlib
import json
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets' / 'gyms'
BASE = 'http://localhost:3000'
catalog = json.loads((ASSETS / 'catalog.json').read_text())
report = json.loads((ASSETS / 'verification.json').read_text())
records = {}
for item in catalog['gyms']:
    key = item['id']
    record = json.loads((ASSETS / item['evidence']).read_text())
    records[key] = record
    assert record['gym']['id'] == key
    assert record['source_sha256'] == report['source_sha256']
    assert record['release'] == catalog['release']
    assert record['cases'] == [c for c in report['cases'] if c['gym'] == key]
    assert record['negative_case'] in report['negative_cases']
    assert record['negative_case']['policy'] == 'noop' and record['negative_case']['rejected']
    episode = record['canonical_episode']
    assert episode['steps'] == len(episode['actions'])
    assert episode['independent_verified'] and episode['success']
    assert len(record['cases']) == item['reference_cases'] == 12
    assert len({(c['seed'], c['difficulty']) for c in record['cases']}) == 12
    assert all(c['policy']=='reference' and c['independent_verified'] and c['success'] for c in record['cases'])
    assert sum(all(c[k] == episode[k] for k in ['seed', 'difficulty', 'steps']) for c in record['cases']) == 1
    preview = record['preview_attribution']
    if item['preview'].endswith('.webp'):
        assert preview['not_an_engine_screenshot'] and preview['seed'] == episode['seed']
        assert hashlib.sha256((ASSETS / item['preview']).read_bytes()).hexdigest() == preview['published_image_sha256']
    else:
        assert preview['engine_screenshot'] is False

def keyboard_dialog(page):
    """Open from the document with keys alone and traverse the longest list."""
    page.goto(BASE + '/gyms')
    press = page.keyboard.press
    trigger = page.locator('#gate_foundry .open-sample')
    for _ in range(60):
        press('Tab')
        if trigger.evaluate('button => button === document.activeElement'):
            break
    expect(trigger).to_be_focused()
    press('Enter')
    expect(page.locator('#episode')).to_be_visible()
    expect(page.locator('#close-sample')).to_be_focused()

    def tab_to(selector, reverse=False):
        press('Shift+Tab' if reverse else 'Tab')
        focus = page.locator(selector)
        expect(focus).to_be_focused()
        assert focus.evaluate("""el => {
            const r = el.getBoundingClientRect(), d = el.closest('dialog');
            const top = d.querySelector('header').getBoundingClientRect().bottom;
            return (el.closest('header') || r.top >= top - 1) && r.bottom <= d.getBoundingClientRect().bottom + 1;
        }"""), selector

    order = ['#original', '#step', '#back-step', '#forward-step', '#checks summary',
             '#record', '#discuss', '#previous', '#next', '#close-sample']
    for selector in order:
        tab_to(selector)
    for selector in reversed(['#close-sample'] + order[:-1]):
        tab_to(selector, True)
    for selector in order[:5]:
        tab_to(selector)
    press('Space')
    expect(page.locator('#checks')).to_have_attribute('open', '')
    flags = page.locator('#flags li')
    assert flags.count() == 93
    seen = set()
    for _ in range(32):
        seen.update(flags.evaluate_all("""items => {
            const top = document.querySelector('.sample-bar').getBoundingClientRect().bottom;
            const bottom = document.querySelector('#sample').getBoundingClientRect().bottom;
            return items.map((item,i) => {
                const r = item.getBoundingClientRect();
                return r.top >= top && r.bottom <= bottom ? i : -1;
            }).filter(i => i >= 0);
        }"""))
        if len(seen) == 93:
            break
        press('PageDown')
        page.wait_for_timeout(320)
    assert len(seen) == 93, sorted(set(range(93))-seen)
    tab_to('#record')
    tab_to('#discuss')
    tab_to('#previous')
    tab_to('#discuss', True)
    press('Escape')
    expect(trigger).to_be_focused()
    press('Space')
    expect(page.locator('#close-sample')).to_be_focused()
    press('Enter')
    expect(trigger).to_be_focused()
    # When the filter leaves only one match the browse arrows are disabled.
    page.get_by_role('searchbox').fill('gate foundry')
    press('Tab')
    expect(trigger).to_be_focused()
    press('Enter')
    expect(page.locator('#previous')).to_be_disabled()
    tab_to('#discuss', True)
    tab_to('#close-sample')
    press('Space')
    expect(trigger).to_be_focused()


with sync_playwright() as p:
    browser = p.chromium.launch()
    errors = []
    for width, height in [(320, 600), (1366, 820)]:
        page = browser.new_page(viewport={'width':width, 'height':height}, reduced_motion='reduce')
        page.on('pageerror', lambda e: errors.append(str(e)))
        keyboard_dialog(page)
        page.close()
        print(width, 'keyboard traversal and all 93 Gate Foundry checks reachable')
    for width in [1366, 820, 375, 320]:
        page = browser.new_page(viewport={'width':width, 'height':820},
                                reduced_motion='reduce' if width <= 375 else 'no-preference')
        page.set_default_timeout(3500)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(BASE + '/gyms')
        page.evaluate('document.fonts.ready')
        assert page.locator('.open-sample').count() == len(records)
        trigger = page.locator('.open-sample').first
        trigger.focus()
        page.keyboard.press('Enter')
        for key in page.locator('.gym-card').evaluate_all('items => items.map(i=>i.id)'):
            d = records[key]
            run = d['canonical_episode']
            expect(page.locator('#episode')).to_be_visible()
            expect(page.locator('#sample-title')).to_have_text(d['gym']['title'])
            assert page.locator('#record').get_attribute('href').endswith('/'+key+'.json')
            assert page.locator('#picture').get_attribute('src').endswith('/'+next(g['preview'] for g in catalog['gyms'] if g['id']==key))
            assert page.locator('#picture').evaluate('img=>img.decode().then(()=>img.naturalWidth>0)')
            preview = d['preview_attribution']
            kind = page.locator('#'+key+' figcaption').inner_text()
            expected = {
                'relay_vault': 'Route reconstruction',
                'occluded_inspection': 'Coverage reconstruction',
                'cargo_dock': 'Trajectory diagram',
                'circuit_recovery': 'State schematic',
                'airlock_authority': 'Assembly schematic',
                'freight_lift': 'Lift schematic',
            }.get(key, 'Blender render')
            assert kind == expected
            source = preview['caption']
            if 'render' in preview:
                assert preview['gym'] == key and source == 'Native Blender render of reference artifact'
                source = f"Blender {preview['native_version']} · {preview['render']['engine']} · Seed {preview['seed']}"
            assert page.locator('#credit').inner_text().startswith(kind + ' · ' + source)
            assert page.locator('#original').get_attribute('href') == page.locator('#picture').get_attribute('src')
            assert d['scope'] == page.locator('#scope').text_content()
            assert page.locator('#identity').inner_text() == f"Scripted · Seed {run['seed']} · Difficulty {run['difficulty']}"
            assert page.locator('#'+key+' .sample-meta').inner_text() == f"{run['steps']} actions · Seed {run['seed']} · Difficulty {run['difficulty']}"
            assert page.locator('#outcome').inner_text() != 'Check the source for the recorded outcome.'
            assert str(d['negative_case']['steps']) in page.locator('#control').inner_text()
            assert parse_qs(urlsplit(page.locator('#discuss').get_attribute('href')).query)['gym'] == [d['gym']['title']]
            values = page.evaluate("""() => {
              const input = document.querySelector('#step');
              return Array.from({length:Number(input.max)}, (_, i) => {
                input.value = i+1;
                input.dispatchEvent(new Event('input'));
                return [document.querySelector('#number').textContent,
                  JSON.parse(document.querySelector('#pair').textContent),
                  document.querySelector('.steps .current').classList[0]];
              });
            }""")
            assert values == [[f"{i} / {run['steps']} · {a['stage']}", a['action'], a['stage']]
                              for i,a in enumerate(run['actions'],1)]
            page.locator('#step').focus()
            page.keyboard.press('Home')
            page.keyboard.press('ArrowRight')
            expect(page.locator('#step')).to_have_value('2')
            page.locator('#back-step').click()
            expect(page.locator('#step')).to_have_value('1')
            page.locator('#checks summary').click()
            flags = ['Pass · '+name for group in run['checks'].values() for name, passed in group.items() if passed]
            assert page.locator('#flags li').all_text_contents() == flags
            assert page.locator('#sample').evaluate('el=>el.scrollWidth<=el.clientWidth'), (width,key)
            page.locator('#next').click()
        page.keyboard.press('Escape')
        expect(trigger).to_be_focused()
        page.get_by_role('searchbox').fill('reconstruction')
        assert page.locator('.gym-card:visible').count()==2
        page.locator('.gym-card:visible .open-sample').first.click()
        page.locator('#next').click()
        expect(page.locator('#position')).to_have_text('2 of 2')
        page.locator('#close-sample').click()
        page.evaluate("location.hash='gate_foundry'")
        expect(page.locator('#gate_foundry .scope')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.close()
        print(width, 'all samples, actions, checks, controls and filtered browsing passed')

    page = browser.new_page()
    page.route('**/spanworks.json', lambda route: route.abort())
    page.goto(BASE + '/gyms')
    page.locator('#spanworks .open-sample').click()
    expect(page.locator('#load-state')).to_contain_text('unavailable')
    expect(page.locator('#episode')).to_be_hidden()
    for selector in ['#original', '#record', '#discuss', '#previous']:
        page.keyboard.press('Tab')
        expect(page.locator(selector)).to_be_focused()
    page.keyboard.press('Shift+Tab')
    expect(page.locator('#discuss')).to_be_focused()
    page.locator('#next').click()
    expect(page.locator('#episode')).to_be_visible()
    page.route('**/occluded_inspection.json', lambda route: route.fulfill(json=records['spanworks']))
    page.locator('#next').click()
    expect(page.locator('#load-state')).to_contain_text('unavailable')
    expect(page.locator('#episode')).to_be_hidden()
    browser.close()
    assert not errors, errors
    print('Unavailable record and recovery passed')
