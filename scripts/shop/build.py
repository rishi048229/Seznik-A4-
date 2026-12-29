"""
Turns the saved seznik.in product pages (fetch.py) into the shop used by the app and the website:
src/constants/shop-data.ts, src/constants/shop-images.ts and assets/shop/*.webp.
Usage: python -P scripts/shop/build.py <work folder> <date of reading, YYYY-MM-DD>

Products are found by their address on seznik.in, so a new reading keeps working when the order changes there.
"""
import io, json, os, re, sys, time, urllib.parse, urllib.request
from PIL import Image

WORK, DAY = sys.argv[1], sys.argv[2]
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URLS = json.load(open(f'{WORK}/urls.json'))

# id, name, category, what it fits, one line, facts, badge, options as (label, number in the saved list)
G = [
 ('a4-lite', 'A4 Lite printer', 'a4', 'a4', 'Slim A4 printer for home, office and travel', ['Prints A4 without ink or toner', 'Bluetooth and USB', 'Works with Android, iOS and laptops', '203 dpi', '1 year warranty'], 'Popular', [('Black', 19)]),
 ('a4-classic', 'A4 Classic printer', 'a4', 'a4', 'A4 printing you can carry', ['Prints A4 without ink or toner', 'Bluetooth and USB', 'Works with Android, iOS and laptops', '203 dpi', '1 year warranty'], None, [('White', 0), ('Black', 1)]),
 ('a4-rolls', 'A4 paper rolls', 'a4', 'a4', 'Refill rolls for A4 printers', ['210 mm wide, 30 mm across', 'For portable A4 thermal printers'], 'Refill', [('2 rolls', 16)]),
 ('a4-sheets', 'A4 paper sheets', 'a4', 'a4', 'Joined A4 sheets, 200 in a pack', ['210 mm wide', '200 continuous sheets', 'For portable A4 thermal printers'], 'Refill', [('200 sheets', 17)]),
 ('minix', 'MiniX', 'mini', '2in', 'Pocket printer for notes, photos and stickers', ['Prints without ink', 'Bluetooth, Android and iOS', '2 inch paper', '1 year warranty'], 'Popular', [('Green', 23), ('Blue', 5), ('White', 7), ('Pink', 8)]),
 ('mini-ultra-hd', 'Mini Ultra HD', 'mini', '2in', 'Sharper 304 dpi pocket prints', ['304 dpi', 'Prints without ink', 'Bluetooth, Android and iOS', '1 year warranty'], None, [('Green', 4)]),
 ('eon', 'EON', 'mini', '2in', 'Rounded pocket printer', ['Prints without ink', 'Bluetooth, Android and iOS', '1 year warranty'], None, [('Phantom Blue', 9), ('Stealth Velvet', 10)]),
 ('echo', 'Echo', 'mini', '2in', 'Pocket printer in two bold colours', ['Prints without ink', 'Bluetooth, Android and iOS', '1 year warranty'], None, [('Golden Yellow', 13), ('Stone Gray', 14)]),
 ('nexa', 'Nexa', 'mini', '2in', 'Stickers, doodles and notes in 304 dpi', ['304 dpi', 'Prints without ink', 'Android, iOS and Windows'], None, [('Blue', 65)]),
 ('neo-camera', 'Neo camera printer', 'mini', '2in', 'Click a photo and print it at once', ['Camera and printer in one', 'Prints without ink', 'Bluetooth, Android and iOS'], 'For kids', [('Blue', 12), ('Pink', 11)]),
 ('josh', 'Josh label printer', 'label', '2in', 'Price tags, barcodes and jewellery labels', ['Labels up to 2 inch', 'Rechargeable, Bluetooth', 'Prints from Excel files', '1 year warranty'], 'Popular', [('Grey', 89)]),
 ('tej', 'Tej label printer', 'label', '2in', 'Small label printer for shop and home', ['58 mm (2 inch)', 'Bluetooth, mobile and desktop', '1 year warranty'], None, [('Blue', 20)]),
 ('dev', 'Dev label and receipt printer', 'label', '2in', 'Labels and receipts from one printer', ['Prints up to 2 inch', '203 dpi, Bluetooth', '1 year warranty'], None, [('Black', 64)]),
 ('veer', 'Veer receipt printer', 'label', '2in', 'Pocket billing for shops and restaurants', ['58 mm receipts', 'Bluetooth and USB', '2000 mAh, rechargeable', '1 year warranty'], None, [('Black', 21)]),
 ('ved', 'Ved shipping label printer', 'label', '4in', 'Courier labels from 1 to 4 inch', ['4 × 6 inch labels', '203 dpi, Bluetooth and USB', 'Android, iOS, Mac and Windows', '1 year warranty', 'Does not work with Amazon Seller Flex'], None, [('Black', 91)]),
 ('shakti', 'Shakti shipping label printer', 'label', '4in', '4 × 6 labels and smaller sizes', ['Adjustable label size', 'Bluetooth and USB', '1 year warranty', 'Does not work with Amazon Seller Flex'], None, [('Black', 22)]),
 ('labelx', 'LabelX shipping bundle', 'label', '4in', 'Printer, roll holder and 400 labels', ['4 × 6 inch labels', 'Bluetooth and USB', 'Roll holder and 400 labels in the box'], 'Bundle', [('Bundle', 66)]),
 ('tejas', 'Tejas shipping label printer', 'label', '4in', '304 dpi labels for online sellers', ['304 dpi', 'USB and Bluetooth', '1 year warranty', 'Does not work with Amazon Seller Flex'], None, [('Black', 62)]),
 ('rudra', 'Rudra label printer', 'label', '4in', 'Direct thermal and ribbon printing', ['304 dpi', 'USB, Bluetooth and Wi-Fi', 'Direct thermal and thermal transfer', '1 year warranty', 'Does not work with Amazon Seller Flex'], None, [('Black', 61)]),
 ('mini-rolls-white', 'White mini rolls', 'rolls', '2in', 'Everyday paper for pocket printers', ['57 mm wide', 'Not sticky', 'For 2 inch mini printers'], 'Refill', [('1 roll', 70), ('5 rolls', 36), ('10 rolls', 34)]),
 ('mini-rolls-sticky', 'White sticky mini rolls', 'rolls', '2in', 'Print, peel and stick', ['57 mm wide', 'Self-adhesive', 'For 2 inch mini printers'], None, [('1 roll', 67), ('5 rolls', 26), ('10 rolls', 33)]),
 ('mini-rolls-colour-sticky', 'Colour sticky mini rolls', 'rolls', '2in', 'Bright stickers in six colours', ['57 mm wide', 'Self-adhesive', 'For 2 inch mini printers'], None, [('6 colours', 35), ('Yellow', 71), ('Green', 72), ('Purple', 73), ('Orange', 74), ('Pink', 75), ('Cyan', 76)]),
 ('mini-rolls-colour', 'Colour mini rolls', 'rolls', '2in', 'Pastel paper for notes and lists', ['57 mm wide', 'Not sticky', 'For 2 inch mini printers'], None, [('6 rolls', 18)]),
 ('mini-rolls-matt', 'Matt sticky mini rolls', 'rolls', '2in', 'Made for study notes', ['55 mm wide', 'Self-adhesive, matt', 'For 2 inch mini printers'], None, [('5 rolls', 28)]),
 ('mini-rolls-clear', 'Transparent sticky rolls', 'rolls', '2in', 'Clear stickers for journals and jars', ['57 mm wide', 'Self-adhesive, see-through', 'For 2 inch mini printers'], None, [('1 roll', 68), ('3 rolls', 29)]),
 ('mini-rolls-magic', 'Magic paper rolls', 'rolls', '2in', 'Translucent self-adhesive paper', ['57 mm wide', 'Self-adhesive, translucent', 'For most 2 inch mini printers'], None, [('1 roll', 69), ('3 rolls', 37)]),
 ('mini-rolls-bundle', 'Mini roll bundle', 'rolls', '2in', 'Several kinds of paper in one pack', ['For MiniX, NanoX and other mini printers', 'Continuous rolls'], 'Bundle', [('Bundle', 27)]),
 ('labels-white', 'White labels', 'labels', '2in', 'Price tags, names and barcodes', ['Self-adhesive', 'For 2 inch label printers'], None, [('50 × 15 mm · 400', 81), ('50 × 15 mm · 2000', 40), ('50 × 25 mm · 1 roll', 87), ('50 × 25 mm · 1250', 43), ('50 × 30 mm · 200', 77), ('50 × 30 mm · 1000', 39), ('50 × 50 mm · 150', 78), ('50 × 50 mm · 750', 38), ('50 × 75 mm · 90', 80), ('50 × 75 mm · 450', 47)]),
 ('labels-waterproof', 'Waterproof labels', 'labels', '2in', 'Do not tear, made for bottles and boxes', ['Waterproof and non-tearable', 'Self-adhesive', 'For 2 inch label printers'], 'Popular', [('25 × 15 mm · 2500', 42), ('50 × 15 mm · 250', 83), ('50 × 15 mm · 500', 32), ('50 × 15 mm · 1250', 41), ('50 × 25 mm · 250', 85), ('50 × 25 mm · 500', 31), ('50 × 50 mm · 150', 86), ('50 × 50 mm · 750', 46)]),
 ('labels-silver', 'Silver waterproof labels', 'labels', '2in', 'Metallic look for products and assets', ['Waterproof and non-tearable', 'Self-adhesive', 'For 2 inch label printers'], None, [('50 × 30 mm · 250', 79), ('50 × 30 mm · 1250', 48), ('50 × 75 mm · 100', 82), ('50 × 75 mm · 500', 45)]),
 ('labels-colour', 'Colour labels', 'labels', '2in', 'Sort stock by colour', ['Waterproof and non-tearable', 'Self-adhesive', 'For 2 inch label printers'], None, [('50 × 15 mm · Red', 58), ('50 × 15 mm · Blue', 59), ('50 × 15 mm · Yellow', 60), ('50 × 25 mm · Red', 55), ('50 × 25 mm · Blue', 56), ('50 × 25 mm · Yellow', 57), ('50 × 50 mm · Pink', 49), ('50 × 50 mm · Blue', 50), ('50 × 50 mm · Green', 51), ('50 × 50 mm · Yellow', 52)]),
 ('labels-multicolour', 'Multicolour labels', 'labels', '2in', 'Several colours on every roll', ['50 × 30 mm', '450 self-adhesive labels', 'For 2 inch mini printers'], None, [('450 labels', 30)]),
 ('labels-round', 'Round labels', 'labels', '2in', 'Seals, logos and jar tops', ['50 mm across', 'Waterproof and non-tearable', '500 self-adhesive labels'], None, [('500 labels', 44)]),
 ('labels-jewellery', 'Jewellery tags', 'labels', '2in', 'Fold-over tags for rings and chains', ['14.3 × 100 mm', 'Waterproof and non-tearable', 'For 2 to 4 inch printers'], None, [('750 labels', 53)]),
 ('labels-cable', 'Cable tags', 'labels', '2in', 'Wrap around wires and cables', ['Waterproof, oil and scratch resistant', '150 labels on a roll'], None, [('1 roll', 84), ('5 rolls', 54)]),
 ('labels-shipping', '4 × 6 shipping labels', 'labels', '4in', 'Courier and parcel labels', ['100 × 150 mm', '800 labels, perforated', 'Waterproof, oil and scratch resistant'], None, [('2 packs', 88)]),
 ('carry-case', 'Carry case', 'extras', 'mini', 'For a mini printer, cables and paper', ['Holds a mini printer and small accessories', 'Printer not included'], None, [('Grey', 15)]),
 ('roll-holder', 'Label roll holder', 'extras', '4in', 'Keeps label rolls steady while printing', ['Adjustable, anti-slip'], None, [('Black', -1)]),
]
# In the menu of seznik.in, without a product page of its own.
HOLDER = dict(img='https://cdn.shopify.com/s/files/1/0644/3309/4820/files/label_stand_accessory.png?v=1785581618&width=700', asin='B0GHF3KP7K')
# Left out on purpose: vacuum cleaners, and second pages of the same Amazon listing (MiniX Green, Josh).
SKIP = ['vacuum-cleaner', 'warranty-minix-green"', 'seznik-josh-label-printer"']


def asin(u):
    for _ in range(3): u = urllib.parse.unquote(u or '')
    m = re.search(r'/(?:dp|gp/aw/d|gp/product)/([A-Z0-9]{10})', u) or re.search(r'\b(B0[A-Z0-9]{8})\b', u)
    return m.group(1) if m else None


def page(i):
    s = open(f'{WORK}/pg/{i:02}.html', encoding='utf-8').read()
    ref = json.loads(re.search(r'\{[^{}]*"amazonUrl"[^{}]*\}', s).group(0))
    v = json.loads(re.search(r'RefProductVariantsJson[^>]*>\s*(\[.*?\])\s*</script>', s, re.S).group(1))[0]
    code = asin(ref['amazonUrl'])
    return dict(img='https:' + re.sub(r'([&?])width=\d+', r'\1width=700', ref['image']), price=round(v['price'] / 100) or None,
                buy=f'https://www.amazon.in/dp/{code}' if code else ref['amazonUrl'], handle=URLS[i].split('/products/')[1])


def picture(i, url, out):
    f = f'{WORK}/img/{i if i >= 0 else 100}'
    if not os.path.exists(f):
        os.makedirs(f'{WORK}/img', exist_ok=True); time.sleep(1)
        open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; catalog-reader)'}), timeout=30).read())
    a = Image.open(f).convert('RGBA'); a.thumbnail((520, 520), Image.LANCZOS)
    b = Image.new('RGB', (520, 520), '#FFFFFF'); b.paste(a, ((520 - a.width) // 2, (520 - a.height) // 2), a)
    b.save(out, 'WEBP', quality=80, method=6)


used, items, names = set(), [], []
for pid, name, cat, fits, line, facts, badge, options in G:
    rows = []
    for k, (label, i) in enumerate(options):
        used.add(i)
        p = page(i) if i >= 0 else dict(img=HOLDER['img'], price=None, buy=f"https://www.amazon.in/dp/{HOLDER['asin']}", handle=None)
        img = pid if len(options) == 1 else f'{pid}-{k + 1}'
        picture(i, p['img'], f'{ROOT}/assets/shop/{img}.webp'); names.append(img)
        rows.append(dict(id=str(k + 1), label=label, price=p['price'], image=img, amazon=p['buy'], page=p['handle']))
    items.append(dict(id=pid, name=name, category=cat, fits=fits, tagline=line, points=facts, **({'badge': badge} if badge else {}), options=rows))

left = [i for i, u in enumerate(URLS) if i not in used and not any(s in u + '"' for s in SKIP)]
print(len(items), 'products,', len(names), 'choices; not listed:', [URLS[i] for i in left])
head = '// Made by scripts/shop/build.py from the public pages of seznik.in. Do not edit by hand.\n'
with open(f'{ROOT}/src/constants/shop-data.ts', 'w', encoding='utf-8', newline='\n') as f:
    f.write(head + "import type { StoreProduct } from './store';\n\n" + f"/** The day the prices were read. */\nexport const PRICES_READ = '{DAY}';\n\nexport const SHOP_PRODUCTS: StoreProduct[] = " + json.dumps(items, ensure_ascii=False, indent=2) + ';\n')
with open(f'{ROOT}/src/constants/shop-images.ts', 'w', encoding='utf-8', newline='\n') as f:
    f.write(head + '/** Phone app only: the website loads the same files with import.meta.glob (A4 web/src/pages/store/photos.ts). */\nexport const SHOP_IMAGES: Record<string, number> = {\n' + ''.join(f"  '{n}': require('@/assets/shop/{n}.webp'),\n" for n in names) + '};\n')
