import { Check } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { gstinState, isValidGstin, isValidUpiId } from '@/lib/bills/gst';
import type { BusinessProfile as Profile } from '@/lib/bills/types';
import { BILL_OPTIONS } from '@/lib/printables/template-options';
import { SignaturePad } from '~/components/SignaturePad';
import { DesignPicker } from '~/components/DesignPicker';
import { Group, PageHead, TextField, Toggle, useToast } from '~/components/ui';
import { emitStorageWrite } from '~/lib/storageEvents';
import { BUSINESS_KEY, FieldError, StateSelect, readBusiness } from '~/pages/business/shared';
// FieldError's red error line (.biz-error) is styled there; this page can open before the bill maker ever has.
import '~/pages/business/business.css';

/**
 * The app's "Your business" screen (src/app/bills/business.tsx): printed at the top of every bill and
 * reused by the shop kit and visiting cards. Same storage as the bill maker's business card.
 */
export function BusinessProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile>(readBusiness);
  const [toast, showToast] = useToast();
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => setProfile((current) => ({ ...current, [key]: value }));

  const gstinError = profile.gstin && !isValidGstin(profile.gstin) ? 'This GSTIN does not look right. Check each letter.' : undefined;
  const upiError = profile.upiId && !isValidUpiId(profile.upiId) ? 'A UPI ID looks like name@bank' : undefined;

  function save() {
    if (!profile.name.trim()) {
      showToast('Add your shop or business name first');
      return;
    }
    try {
      // Latest saved counters win, so a bill saved in another tab keeps its number.
      const counters = { ...profile.counters, ...readBusiness().counters };
      localStorage.setItem(`a4.${BUSINESS_KEY}`, JSON.stringify({ ...profile, counters, gstin: profile.gstin.trim().toUpperCase(), upiId: profile.upiId.trim() }));
      emitStorageWrite(`a4.${BUSINESS_KEY}`);
      navigate('/bills');
    } catch {
      showToast('This browser would not save it. Check its storage settings.');
    }
  }

  return (
    <div className="form-page">
      <PageHead eyebrow="Bill book" title="Your business" caption="Printed at the top of every bill. Kept in this browser only." back="/bills" />
      <div className="form-page-grid">
        <div className="form-col">
          <Group title="Business">
            <TextField label="Business name" value={profile.name} onChange={(v) => set('name', v)} placeholder="Sharma General Store" />
            <TextField label="Address" value={profile.address} onChange={(v) => set('address', v)} placeholder="Shop no., street, city, PIN" multiline rows={2} />
            <div className="field">
              <TextField
                label="GSTIN"
                value={profile.gstin}
                onChange={(v) => {
                  const gstin = v.toUpperCase().slice(0, 15);
                  setProfile((current) => ({ ...current, gstin, state: gstinState(gstin) || current.state }));
                }}
                placeholder="27ABCDE1234F1Z5 (leave empty if not registered)"
              />
              <FieldError>{gstinError}</FieldError>
            </div>
            <StateSelect label="State" value={profile.state} onChange={(code) => set('state', code)} />
            <div className="row">
              <TextField label="Phone" type="tel" value={profile.phone} onChange={(v) => set('phone', v)} placeholder="98xxxxxxxx" />
              <TextField label="Email" type="email" value={profile.email} onChange={(v) => set('email', v)} placeholder="Optional" />
            </div>
          </Group>
          <Group title="Getting paid">
            <div className="field">
              <TextField label="UPI ID" value={profile.upiId} onChange={(v) => set('upiId', v.trim())} placeholder="yourshop@okaxis" hint="bills get a QR to pay the exact amount" />
              <FieldError>{upiError}</FieldError>
            </div>
            <TextField label="Bank name" value={profile.bankName} onChange={(v) => set('bankName', v)} placeholder="Optional" />
            <div className="row">
              <TextField label="Account no." value={profile.accountNo} onChange={(v) => set('accountNo', v.replace(/\s/g, ''))} />
              <TextField label="IFSC" value={profile.ifsc} onChange={(v) => set('ifsc', v.toUpperCase().slice(0, 11))} placeholder="SBIN0001234" />
            </div>
          </Group>
        </div>
        <div className="form-col">
          <Group title="Bill settings">
            <DesignPicker kind="bill" label="Bill design" value={profile.billTemplate ?? 'classic'} onChange={(v) => set('billTemplate', v)} options={BILL_OPTIONS} />
            <TextField
              label="Bill number prefix"
              value={profile.prefix}
              onChange={(v) => set('prefix', v.replace(/[^\w-]/g, '').toUpperCase().slice(0, 8))}
              hint={`bills go ${profile.prefix || 'INV'}/25-26/001, 002… and restart each April`}
            />
            <Toggle label="Composition scheme (Bill of Supply, no GST)" checked={profile.composition} onChange={(v) => set('composition', v)} />
            <TextField label="Terms printed on bills" value={profile.terms} onChange={(v) => set('terms', v)} multiline rows={2} />
          </Group>
          <Group title="Signature">
            <p className="caption">Printed above “Authorised signatory” on your bills.</p>
            <SignaturePad strokes={profile.signature} onChange={(strokes) => set('signature', strokes)} />
          </Group>
        </div>
      </div>
      <div className="form-page-actions">
        <button type="button" className="btn btn-primary" onClick={save}>
          <Check size={18} /> Save
        </button>
      </div>
      {toast}
    </div>
  );
}
