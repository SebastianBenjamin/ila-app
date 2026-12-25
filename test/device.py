# Uses the app on an Android emulator through adb, like a person would, and keeps pictures and logs in out/.
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET
APP, OUT = 'com.benjaminsebastian.ila', 'out'
os.makedirs(OUT, exist_ok=True)
fails, n = [], 0
def adb(*a, t=60, raw=False):
    try:
        r = subprocess.run(['adb', *a], capture_output=True, timeout=t)
        return r.stdout if raw else r.stdout.decode('utf8', 'replace') + r.stderr.decode('utf8', 'replace')
    except subprocess.TimeoutExpired:
        return b'' if raw else 'TIMEOUT'
sh = lambda *a, **k: adb('shell', *a, **k)
def shot(name):
    global n
    n += 1
    open(f'{OUT}/{n:02d}-{name}.png', 'wb').write(adb('exec-out', 'screencap', '-p', raw=True))
def nodes():
    for _ in range(4):
        x = sh('uiautomator dump /sdcard/u.xml && cat /sdcard/u.xml', t=40)
        i = x.find('<?xml')
        if i >= 0:
            try: return [e.attrib for e in ET.fromstring(x[i:x.rfind('>') + 1].encode()).iter('node')]
            except ET.ParseError: pass
        time.sleep(1.5)
    return []
def text(): return ' | '.join(dict.fromkeys(t for a in nodes() for t in (a['text'], a['content-desc']) if t))
def box(a): return list(map(int, re.findall(r'-?\d+', a['bounds'])))
def find(label, exact=True, last=False):
    want = label.lower()
    hit = [a for a in nodes() for t in (a['text'], a['content-desc']) if t and (t.lower() == want if exact else want in t.lower())]
    hit = [a for a in hit if box(a)[2] > box(a)[0] and box(a)[3] > box(a)[1]]
    return (hit[-1] if last else hit[0]) if hit else None
def tapxy(x, y): sh('input', 'tap', str(x), str(y)); time.sleep(1.2)
def tap(label, exact=True, last=False, scroll=0, wait=1.0):
    for k in range(scroll + 1):
        a = find(label, exact, last)
        if a:
            b = box(a); tapxy((b[0] + b[2]) // 2, (b[1] + b[3]) // 2); time.sleep(wait); return True
        if k < scroll: swipe()
    raise AssertionError(f'could not find "{label}"')
def swipe(up=True): sh('input', 'swipe', '540', '1700' if up else '700', '540', '700' if up else '1700', '350'); time.sleep(1)
def typed(t): sh('input', 'text', t.replace(' ', '%s')); time.sleep(0.8)
def link(p): sh('am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', p, APP); time.sleep(3)
def has(*want):
    x = text()
    for w in want: assert w in x, f'"{w}" is missing. Screen: {x[:500]}'
def front(): return ' '.join(re.findall(r'(?:topResumedActivity|ResumedActivity).*', sh('dumpsys activity activities')))[:300]
def step(name, f):
    try: f(); print('ok  ', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, '-', str(e)[:700], flush=True)
    shot(re.sub(r'\W+', '-', name.lower()))
def alive():
    c = adb('logcat', '-d', '-b', 'crash')
    assert APP not in c, c[:2500]
def motion(on):
    for k in ('window_animation_scale', 'transition_animation_scale', 'animator_duration_scale'): sh('settings', 'put', 'global', k, '1' if on else '0')
def start(): sh('am', 'start', '-W', '-n', f'{APP}/.MainActivity'); time.sleep(6)
def stop(): sh('am', 'force-stop', APP); time.sleep(1)

adb('logcat', '-c'); adb('logcat', '-G', '8M')
apk = sys.argv[1]
print(adb('install', '-r', '-g', apk, t=300))
sh('settings', 'put', 'secure', 'anr_show_background', '0'); sh('settings', 'put', 'global', 'hide_error_dialogs', '1')
time.sleep(75)  # a freshly started emulator is busy with itself for a while
motion(False)  # the endless soft motion keeps the screen busy, and the reader of the screen waits for quiet
def first():
    start(); time.sleep(6); has('What can you spend today?')
step('First start', first)
def own():
    tap('Sunset', scroll=4)  # 3D has no graphics chip here and slows the whole emulator, so the trees come last
    tap('Look around with sample numbers', scroll=5); time.sleep(4); has('₹220', 'of ₹300', 'Type chai 20')
step('Sample numbers', own)
def add():
    tap('Name and amount', scroll=2); typed('vada pav 35'); shot('typing'); tap('Expense type ', exact=False, wait=2); shot('type-list'); tap('Food', last=True); tap('Add', last=False, wait=0); shot('added'); tapxy(932, 1420); shot('undone'); has('Type chai 20', 'Today: ₹80 spent')  # the message goes after 7 seconds, so no reading of the screen before the tap
step('Type a spend', add)
def again(): typed('vada pav 35'); tap('Expense type ', exact=False, wait=2); tap('Food', last=True); tap('Add', last=False)
step('Add it again', again)
def saved(): stop(); start(); time.sleep(4); has('₹185')
step('Kept after closing', saved)
def split():
    link('moneyapp://budgets'); tap('Auto split'); time.sleep(1); has('Split by weight', '50%', 'Food'); tap('Category'); time.sleep(1); typed('Medicine'); shot('new-category'); sh('input', 'keyevent', '4'); time.sleep(1)
    if not find('Add category'): tap('Category'); time.sleep(1); typed('Medicine')
    tap('Add category', scroll=1); time.sleep(2); has('Medicine', '45%', '10%')
step('Auto split and a new category', split)
def fresh():
    link('moneyapp://'); time.sleep(2); tap('Expense type ', exact=False, scroll=3, wait=2); tap('New category', last=True, scroll=1, wait=2); shot('from-quick-add'); has('Weight'); typed('Pets'); time.sleep(1); shot('from-quick-add-typed'); tap('Add category', scroll=1); time.sleep(2); has('Expense type Pets')
step('New category from quick add', fresh)
def splitday(): swipe(); has('Today’s split')
step('Split on Today', splitday)
if os.path.exists('test/only'): step('No crash', alive); step = lambda *a: None  # only the steps above
SHORT = os.path.exists('test/short')  # only typing and the looks
for p, want in [] if SHORT else [('plan', 'Add to '), ('jars', 'Emergency fund'), ('accounts', 'Credit card'), ('spending', 'Money in and out'), ('bills', 'Mobile recharge'), ('budgets', 'Daily amount'), ('owe', 'Arun'), ('income', 'Salary'), ('alerts', 'Notifications'), ('reports', 'This week'), ('settings', 'Design'), ('widgets', 'Moon')]:
    def page(p=p, want=want): link(f'moneyapp://{p}'); has(want)
    step(f'Page {p}', page)
def excel():
    link('moneyapp://settings'); tap('Export .xlsx', scroll=9); time.sleep(5); x = text(); shot('share'); sh('input', 'keyevent', '4'); assert '.xlsx' in x or 'hare' in x or 'xlsx' in front().lower() or 'chooser' in front().lower() or 'resolver' in front().lower(), front() + x[:300]
if not SHORT: step('Excel export', excel)
# ---------- widgets
home = lambda: (sh('input', 'keyevent', '3'), time.sleep(3))
def pin(id):
    link(f'moneyapp://widgets?first={id}'); time.sleep(3)
    for _ in range(4):
        b = next((box(a) for a in nodes() if a['text'] == 'Add to home screen' and box(a)[3] < 2150), None)
        if b: break
        swipe()
    assert b, 'no button for ' + id
    tapxy((b[0] + b[2]) // 2, (b[1] + b[3]) // 2); time.sleep(3)
    for w in ('Add to home screen', 'Add automatically', 'Add'):
        a = find(w, last=True)
        if a and 'android.widget.Button' in a['class']: b = box(a); tapxy((b[0] + b[2]) // 2, (b[1] + b[3]) // 2); time.sleep(3); return
    raise AssertionError('pin dialog: ' + text()[:300])
def hosts():
    # Widgets on the open page of the home screen, with their places
    return [(a['content-desc'], box(a)) for a in nodes() if 'AppWidgetHostView' in a['class']]
def widget1(): pin('QuickAdd'); home(); time.sleep(6); x = text(); print('     home:', x[:600]); assert 'spend' in x.lower(), x[:500]
step('Quick add widget on the home screen', widget1)
def chip():
    a = find('Add Chai', exact=False) or find('Add Petrol', exact=False) or find('Add Lunch', exact=False); assert a, text()[:400]
    b = box(a); tapxy((b[0] + b[2]) // 2, (b[1] + b[3]) // 2); time.sleep(8)
step('One tap on the widget', chip)
def window():
    tap('Type a spend', wait=5); x = front(); print('     window:', x); assert 'QuickAddActivity' in x, x
    typed('samosa 25'); tap('Expense type ', exact=False, wait=2); tap('Food', last=True); shot('window-ready'); tap('Add'); time.sleep(5); y = front(); assert 'QuickAddActivity' not in y and 'MainActivity' not in y, 'did not close: ' + y
step('Quick add window from the widget', window)
def there(): start(); link('moneyapp://spending'); has('Samosa')
step('Widget spend is in the app', there)
# Resize the way a person does: hold the widget, let go, drag an edge
def resize():
    home(); w = [h for h in hosts() if h[1][3] - h[1][1] > 200]; print('     before:', w); assert w, 'no widget on this page'
    b = w[-1][1]; x, y = (b[0] + b[2]) // 2, (b[1] + b[3]) // 2
    def hold(x, y): sh('input', 'motionevent', 'DOWN', str(x), str(y)); time.sleep(1.4); sh('input', 'motionevent', 'UP', str(x), str(y)); time.sleep(1.5)
    def drag(x1, y1, x2, y2): sh('input', 'swipe', str(x1), str(y1), str(x2), str(y2), '1500'); time.sleep(2)
    def now(): r = [h for h in hosts() if h[1][3] - h[1][1] > 100]; assert r, 'widget gone'; return r[-1][1]
    top = b[1] + 40
    hold(b[0] + 60, top); shot('resize-handles'); drag(b[2], y, b[2] - 460, y); shot('resize-narrower'); sh('input', 'tap', '1000', '1500'); time.sleep(6); c = now(); shot('narrower'); print('     narrower:', c)
    hold(c[0] + 60, c[1] + 40); x = (c[0] + c[2]) // 2; drag(x, c[3], x, c[1] + 120); sh('input', 'tap', '1000', '1500'); time.sleep(8); d = now(); shot('lower'); print('     lower:', d)
    hold(d[0] + 60, d[1] + 40); drag(d[2], (d[1] + d[3]) // 2, 1040, (d[1] + d[3]) // 2); sh('input', 'tap', '1000', '1900'); time.sleep(8); e = now(); shot('wider'); hold(e[0] + 60, e[1] + 40); x = (e[0] + e[2]) // 2; drag(x, e[3], x, e[3] + 900); sh('input', 'tap', '1000', '2000'); time.sleep(6); f = now(); shot('largest'); print('     largest:', f)
    assert c[2] - c[0] < b[2] - b[0] - 150, f'did not get narrower {b} {c}'
    assert d[3] - d[1] < c[3] - c[1] - 100, f'did not get lower {c} {d}'
    assert f[3] - f[1] > b[3] - b[1] + 150, f'did not grow {b} {f}'
step('Resize a widget', resize)
PINS = ('MonthRing', 'ChaiGlass', 'Sunset') if SHORT else ('Sunset', 'MonthRing', 'ChaiGlass', 'Metro', 'Dial', 'Moon', 'Battery', 'Poster', 'Trail', 'Coins', 'Garden', 'Month', 'Tree', 'GlossyTree', 'PaperTree', 'LayeredTree', 'TwoTaps', 'Week', 'TodayList', 'Strip')
for w in PINS:
    step(f'Pin {w}', lambda w=w: pin(w))
def second():
    home(); home(); time.sleep(5); shot('home-0')
    for k in range(1, 4 if SHORT else 12): sh('input', 'swipe', '900', '1500', '150', '1500', '300'); time.sleep(4); shot(f'home-{k}')
step('Home screens', second)
step('No crash so far', alive)
# ---------- every look, first still, then moving. Fixed places: reading this screen is too slow on the emulator
LOOKS = ['Sunset', 'Dial', 'Month ring', 'Chai glass', 'Metro line', 'Battery', 'Calendar', 'Moon', 'Trail', 'Coin stacks', 'Poster', 'Garden', 'Soft 3D', 'Glossy garden', 'Paper craft', 'Layered paper']
for k, l in enumerate(LOOKS):
    if SHORT and k: continue
    def look(l=l, k=k):
        name = l.lower().replace(' ', '-')
        stop(); motion(False); link('moneyapp://settings'); time.sleep(5)
        y = 650 + 467 * (k // 3)
        if k > 11: sh('input', 'swipe', '540', '1900', '540', '880', '3000'); time.sleep(3); y -= 1000
        tapxy(224 + 312 * (k % 3), y); time.sleep(4); shot('settings-' + name); motion(True); stop(); start(); time.sleep(25 if k > 11 else 4)
        assert 'MainActivity' in front(), front()
    step(f'Look {l}', look)
def frames():
    sh('dumpsys', 'gfxinfo', APP, 'reset'); time.sleep(8); print('     frames:', ' '.join(re.findall(r'(?:Total frames|Janky frames|50th|90th).*', sh('dumpsys', 'gfxinfo', APP)))[:300])
step('Moving picture', frames)
for p in ('jars', 'reports'): step(f'Moving {p}', lambda p=p: link(f'moneyapp://{p}'))
step('No crash at the end', alive)
log = adb('logcat', '-d', t=120); open(f'{OUT}/logcat.txt', 'w').write(log)
print('--- log of the app'); seen = set()
for l in log.splitlines():
    if re.search(r'ReactNativeJS|AndroidRuntime|RNWidget|chromium.*(ERROR|CONSOLE)|FATAL', l):
        k = re.sub(r'^\S+ \S+ +\d+ +\d+ ', '', l)[:260]
        if k not in seen and len(seen) < 60: seen.add(k); print(k)
print('FAILED:' if fails else 'ALL OK', ', '.join(fails))
from PIL import Image
os.makedirs('small', exist_ok=True)
for f in sorted(os.listdir(OUT)):
    if f.endswith('.png'):
        try: Image.open(f'{OUT}/{f}').convert('RGB').resize((432, 960)).save(f'small/{f[:-4]}.jpg', quality=72)
        except Exception as e: print(f, e)
sys.exit(1 if fails else 0)
