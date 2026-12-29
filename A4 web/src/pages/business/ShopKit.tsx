import type { ReactNode } from 'react';
import { Plus, X } from '~/components/icons/glyph';
import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';

import { isValidUpiId } from '@/lib/bills/gst';
import { wrapPrintHtml } from '@/lib/documents/html';
import {
  PRICE_TAG_SIZES,
  READY_SIGNS,
  UPI_LAYOUTS,
  offerPosterHtml,
  percentOff,
  priceTagsHtml,
  priceTagsPerPage,
  signHtml,
  upiStandeeHtml,
  type PriceTagItem,
  type PriceTagSize,
  type SignOrientation,
  type SignStyle,
  type UpiLayout,
} from '@/lib/printables/shop';
import { ChoiceGrid, EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';

import './business.css';
import { FieldError, num, readBusiness } from './shared';

type Tool = 'tags' | 'signs' | 'upi';

const SHOP_TOOLS: { value: Tool; label: string; to: string }[] = [
  { value: 'tags', label: 'Price tags', to: '/shop/price-tags' },
  { value: 'signs', label: 'Shop signs', to: '/shop/signs' },
  { value: 'upi', label: 'UPI QR standee', to: '/shop/upi' },
];

/** Switches between the three shop tools (each has its own page, like the app). */
function ShopNav({ current }: { current: Tool }) {
  return (
    <Group>
      <nav className="segmented" aria-label="Shop kit">
        {SHOP_TOOLS.map((tool) => (
          <Link key={tool.value} to={tool.to} aria-current={tool.value === current ? 'page' : undefined} className="segmented-link">
            {tool.label}
          </Link>
        ))}
      </nav>
    </Group>
  );
}

export function PriceTagsPage() {
  return <PriceTags switcher={<ShopNav current="tags" />} shop={readBusiness().name} />;
}

export function SignsPage() {
  const [params] = useSearchParams();
  const offer = params.get('mode') === 'offer';
  return <Signs switcher={<ShopNav current="signs" />} shop={readBusiness().name} startOffer={offer} />;
}

export function UpiPage() {
  const business = readBusiness();
  return <Upi switcher={<ShopNav current="upi" />} shop={business.name} upi={business.upiId} phone={business.phone} />;
}

/* ---------- Price tags ---------- */

type Row = { key: string; name: string; price: string; mrp: string; unit: string; code?: string };

const newRow = (patch: Partial<Row> = {}): Row => ({ key: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: '', price: '', mrp: '', unit: '', ...patch });

const SAMPLE_ROWS: Row[] = [newRow({ name: 'Basmati rice', price: '120', mrp: '140', unit: 'kg' })];

function PriceTags({ switcher, shop }: { switcher: ReactNode; shop: string }) {
  const [rows, setRows] = useStoredState<Row[]>('shop.tags.rows', SAMPLE_ROWS);
  const [size, setSize] = useStoredState<PriceTagSize>('shop.tags.size', 'medium');
  const [showMrp, setShowMrp] = useStoredState('shop.tags.mrp', true);
  const [showBarcode, setShowBarcode] = useStoredState('shop.tags.barcode', false);
  const [fill, setFill] = useStoredState('shop.tags.fill', true);
  const [shopName, setShopName] = useStoredState('shop.tags.shop', shop);

  const items: PriceTagItem[] = rows
    .filter((row) => row.name.trim() || num(row.price) > 0)
    .map((row) => ({ name: row.name, price: num(row.price), mrp: num(row.mrp) || undefined, unit: row.unit, code: row.code }));
  const perPage = priceTagsPerPage(size);
  const tagCount = fill ? Math.max(1, Math.ceil(items.length / perPage)) * perPage : items.length;
  const sheets = Math.max(1, Math.ceil(tagCount / perPage));
  const html = items.length ? priceTagsHtml({ items, size, showMrp, showBarcode, fill, shopName }) : wrapPrintHtml('');

  const update = (key: string, patch: Partial<Row>) => setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const remove = (key: string) => setRows((current) => (current.length > 1 ? current.filter((row) => row.key !== key) : [newRow()]));

  return (
    <EditorPage
      title="Price tags"
      caption="Price tags, shop signs and a UPI pay QR for your counter."
      back="/shop-kit"
      html={html}
      fileName={items.length === 1 ? `${items[0].name || 'Price'} tags` : `${items.length} price tags`}
      kind="label"
      canPrint={items.length > 0}
      emptyHint="Type an item name and price to see your tags.">
      {switcher}
      <Group title="Items">
        {rows.map((row, index) => {
          const off = percentOff(num(row.price), num(row.mrp) || undefined);
          return (
            <div className="biz-line" key={row.key}>
              <div className="biz-line-head">
                <span>
                  Item {index + 1}
                  {off > 0 ? ` · ${off}% off` : ''}
                </span>
                <button type="button" className="biz-remove" aria-label={`Remove item ${index + 1}`} onClick={() => remove(row.key)}>
                  <X size={18} />
                </button>
              </div>
              <input className="input" value={row.name} placeholder="Item name, e.g. Basmati rice" onChange={(event) => update(row.key, { name: event.target.value })} />
              <div className="row-3">
                <TextField label="Price ₹" type="number" value={row.price} onChange={(price) => update(row.key, { price })} placeholder="120" />
                <TextField label="MRP ₹" type="number" value={row.mrp} onChange={(mrp) => update(row.key, { mrp })} placeholder="Optional" />
                <TextField label="Per" value={row.unit} onChange={(unit) => update(row.key, { unit })} placeholder="kg" />
              </div>
              {showBarcode ? (
                <TextField label="Barcode number" value={row.code ?? ''} onChange={(code) => update(row.key, { code })} placeholder="8901234567894" hint="leave empty to use the item name" />
              ) : null}
            </div>
          );
        })}
        <button type="button" className="btn btn-ghost btn-block" onClick={() => setRows((current) => [...current, newRow()])}>
          <Plus size={18} /> Add item
        </button>
      </Group>
      <Group title="Tags">
        <ChoiceGrid
          label="Tag size"
          value={size}
          onChange={setSize}
          options={(Object.keys(PRICE_TAG_SIZES) as PriceTagSize[]).map((key) => ({ value: key, label: PRICE_TAG_SIZES[key].label, hint: PRICE_TAG_SIZES[key].hint }))}
        />
        <TextField label="Shop name on tags" value={shopName} onChange={setShopName} placeholder="Your shop name" hint="medium and large tags; empty hides it" />
        <Toggle label="MRP and % off" checked={showMrp} onChange={setShowMrp} />
        <Toggle label="Barcode (your number, or the item name)" checked={showBarcode} onChange={setShowBarcode} />
        <Toggle label="Fill the sheet (repeat items so no paper is wasted)" checked={fill} onChange={setFill} />
        <p className="caption">
          {tagCount} tags · {sheets} {sheets === 1 ? 'sheet' : 'sheets'} · cut along the dashed lines
        </p>
      </Group>
    </EditorPage>
  );
}

/* ---------- Signs and offer posters ---------- */

type SignMode = 'sign' | 'offer';

const STYLE_OPTIONS: { value: SignStyle; label: string; hint: string }[] = [
  { value: 'bold', label: 'Bold', hint: 'Thick border' },
  { value: 'outline', label: 'Outline', hint: 'Light on ink' },
  { value: 'banner', label: 'Banner', hint: 'Black band' },
];
const OFFER_TITLES = ['SALE', 'MEGA SALE', 'CLEARANCE', 'NEW ARRIVALS', 'FESTIVE OFFER'];
const OFFER_DEALS = ['50% OFF', 'Buy 1 Get 1 Free', 'Flat ₹100 OFF', 'Up to 70% OFF', 'Free gift on ₹999'];

type SignState = { signId: string | null; headline: string; hindi: string; subline: string };
type OfferState = { title: string; offer: string; details: string; validTill: string; shopName: string };

function Chips({ options, value, onPick }: { options: readonly { key: string; label: string }[]; value: string | null; onPick: (key: string) => void }) {
  return (
    <div className="biz-chips">
      {options.map((option) => (
        <button key={option.key} type="button" aria-pressed={option.key === value} onClick={() => onPick(option.key)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Signs({ switcher, shop, startOffer }: { switcher: ReactNode; shop: string; startOffer?: boolean }) {
  const [mode, setMode] = useStoredState<SignMode>('shop.signs.mode', 'sign');
  // The hub's "Offer poster" opens this page on the offer form.
  useEffect(() => {
    if (startOffer) setMode('offer');
  }, [startOffer, setMode]);
  const [style, setStyle] = useStoredState<SignStyle>('shop.signs.style', 'bold');
  const [orientation, setOrientation] = useStoredState<SignOrientation>('shop.signs.orientation', 'landscape');
  const [sign, setSign] = useStoredState<SignState>('shop.signs.sign', {
    signId: READY_SIGNS[0].id,
    headline: READY_SIGNS[0].en,
    hindi: READY_SIGNS[0].hi,
    subline: '',
  });
  const [offer, setOffer] = useStoredState<OfferState>('shop.signs.offer', {
    title: 'SALE',
    offer: '50% OFF',
    details: 'On all items',
    validTill: '',
    shopName: shop,
  });

  const pickSign = (id: string) => {
    const ready = READY_SIGNS.find((item) => item.id === id);
    if (ready) setSign({ signId: id, headline: ready.en, hindi: ready.hi, subline: ready.sub ?? '' });
  };
  const editSign = (patch: Partial<SignState>) => setSign((current) => ({ ...current, ...patch, signId: null }));
  const editOffer = (patch: Partial<OfferState>) => setOffer((current) => ({ ...current, ...patch }));

  const headline = sign.headline.trim();
  const canPrint = mode === 'sign' ? Boolean(headline || sign.hindi.trim()) : Boolean(offer.title.trim() || offer.offer.trim());
  const html = !canPrint
    ? wrapPrintHtml('')
    : mode === 'sign'
      ? signHtml({ headline: headline || sign.hindi.trim(), hindi: headline ? sign.hindi : '', subline: sign.subline, style, orientation })
      : offerPosterHtml({ ...offer, style, orientation });
  const fileName = mode === 'sign' ? `${headline || sign.hindi.trim() || 'Shop'} sign` : `${offer.title.trim() || 'Offer'} poster`;

  return (
    <EditorPage
      title="Shop signs"
      caption="One big, clear A4 sign. Hindi prints too."
      back="/shop-kit"
      html={html}
      fileName={fileName}
      canPrint={canPrint}
      emptyHint={mode === 'sign' ? 'Type what the sign should say.' : 'Type a title or the offer.'}>
      {switcher}
      <Group>
        <Segmented<SignMode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'sign', label: 'Sign (open, closed…)' },
            { value: 'offer', label: 'Offer poster (sale, % off)' },
          ]}
        />
      </Group>
      {mode === 'sign' ? (
        <Group title="Sign">
          <div className="field">
            <span>Ready signs</span>
            <Chips options={READY_SIGNS.map((item) => ({ key: item.id, label: item.en }))} value={sign.signId} onPick={pickSign} />
          </div>
          <TextField label="Big words" value={sign.headline} onChange={(value) => editSign({ headline: value })} placeholder="e.g. OPEN" />
          <TextField label="Hindi line" value={sign.hindi} onChange={(value) => editSign({ hindi: value })} placeholder="जैसे: दुकान खुली है" hint="optional" />
          <TextField label="Small line" value={sign.subline} onChange={(value) => editSign({ subline: value })} placeholder="e.g. 9 AM – 9 PM, Sunday closed" hint="optional" />
        </Group>
      ) : (
        <Group title="Offer">
          <div className="field">
            <span>Title</span>
            <Chips options={OFFER_TITLES.map((item) => ({ key: item, label: item }))} value={offer.title} onPick={(title) => editOffer({ title })} />
            <input className="input" value={offer.title} placeholder="SALE" onChange={(event) => editOffer({ title: event.target.value })} />
          </div>
          <div className="field">
            <span>The offer</span>
            <Chips options={OFFER_DEALS.map((item) => ({ key: item, label: item }))} value={offer.offer} onPick={(value) => editOffer({ offer: value })} />
            <input className="input" value={offer.offer} placeholder="50% OFF" onChange={(event) => editOffer({ offer: event.target.value })} />
          </div>
          <TextField label="Details" value={offer.details} onChange={(details) => editOffer({ details })} placeholder="On all sarees and kurtis" />
          <div className="row">
            <TextField label="Valid till" value={offer.validTill} onChange={(validTill) => editOffer({ validTill })} placeholder="31 Dec or Diwali" hint="optional" />
            <TextField label="Shop name" value={offer.shopName} onChange={(shopName) => editOffer({ shopName })} placeholder="Your shop" />
          </div>
        </Group>
      )}
      <Group title="Look">
        <ChoiceGrid label="Style" value={style} onChange={setStyle} options={STYLE_OPTIONS} />
        <Segmented<SignOrientation>
          label="Page"
          value={orientation}
          onChange={setOrientation}
          options={[
            { value: 'portrait', label: 'Standing' },
            { value: 'landscape', label: 'Sideways' },
          ]}
        />
      </Group>
    </EditorPage>
  );
}

/* ---------- UPI pay standee ---------- */

type UpiState = { shopName: string; upiId: string; phone: string; amount: string; note: string; layout: UpiLayout };

function Upi({ switcher, shop, upi, phone }: { switcher: ReactNode; shop: string; upi: string; phone: string }) {
  const [form, setForm] = useStoredState<UpiState>('shop.upi', { shopName: shop, upiId: upi, phone, amount: '', note: '', layout: 'standee' });
  const set = (patch: Partial<UpiState>) => setForm((current) => ({ ...current, ...patch }));

  const cleanId = form.upiId.trim();
  const valid = isValidUpiId(cleanId);
  const fixedAmount = num(form.amount);
  const html = valid
    ? upiStandeeHtml({ shopName: form.shopName, upiId: cleanId, amount: fixedAmount || undefined, phone: form.phone, note: form.note, layout: form.layout })
    : wrapPrintHtml('');

  return (
    <EditorPage
      title="UPI pay standee"
      caption="Customers scan it with any UPI app and the money comes straight to you."
      back="/shop-kit"
      html={html}
      fileName={`${form.shopName.trim() || 'UPI'} pay QR`}
      kind="label"
      canPrint={valid}
      emptyHint="Type your UPI ID to see your QR.">
      {switcher}
      <Group title="UPI details">
        <div className="field">
          <TextField label="UPI ID" value={form.upiId} onChange={(upiId) => set({ upiId: upiId.trim() })} placeholder="ramstores@okaxis" hint="in your UPI app, under your profile" />
          <FieldError>{form.upiId && !valid ? 'This does not look like a UPI ID yet (name@bank).' : undefined}</FieldError>
        </div>
        <TextField label="Shop name" value={form.shopName} onChange={(shopName) => set({ shopName })} placeholder="Ram General Stores" />
        <div className="row">
          <TextField label="Phone" type="tel" value={form.phone} onChange={(value) => set({ phone: value })} placeholder="Optional" />
          <TextField label="Fixed amount (₹)" type="number" value={form.amount} onChange={(amount) => set({ amount })} placeholder="Customer types it" hint="optional" />
        </div>
        <TextField label="Note" value={form.note} onChange={(note) => set({ note })} placeholder="e.g. Thank you!" hint="optional" />
        {valid ? <p className="caption">Test it: scan the preview with your own UPI app before printing.</p> : null}
      </Group>
      <Group title="Layout">
        <ChoiceGrid
          value={form.layout}
          onChange={(layout) => set({ layout })}
          options={(Object.keys(UPI_LAYOUTS) as UpiLayout[]).map((key) => ({ value: key, label: UPI_LAYOUTS[key].label, hint: UPI_LAYOUTS[key].hint }))}
        />
      </Group>
    </EditorPage>
  );
}
