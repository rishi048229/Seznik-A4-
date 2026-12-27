/**
 * A5 "My Profession": pick who you are (advocate, officer, police, teacher, student, parent, shopkeeper) and the
 * whole app rearranges around that work. Warm, light, personal; chunky duotone icons that act out their tool.
 * The chosen persona is kept in localStorage so it follows you between the lab's five screens.
 */
import { useState, type CSSProperties } from 'react';
import { MotionConfig } from 'motion/react';

import type { AppVariantMeta, AppVariantProps } from '../types';
import { byId, loadPersona, savePersona, type PersonaId } from './data';
import { StatusBar, TabBar } from './parts';
import { Home } from './Home';
import { Create } from './Create';
import { Tool } from './Tool';
import { Print } from './Print';
import { Me } from './Me';
import './a5.css';

export const meta: AppVariantMeta = {
  id: 'a5',
  name: 'My Profession',
  idea: 'Pick who you are (advocate, officer, police, teacher, student, parent, shopkeeper) and the whole app rearranges around that work.',
};

export default function MyProfession({ page, onNavigate }: AppVariantProps) {
  const [pid, setPid] = useState<PersonaId>(loadPersona);
  const persona = byId(pid);
  const choose = (id: PersonaId) => {
    setPid(id);
    savePersona(id);
  };
  const vars = { '--a5-tint': persona.tint, '--a5-fill': persona.fill, '--a5-acc': persona.ink } as CSSProperties;
  const props = { persona, onChoose: choose, onNavigate };

  return (
    <MotionConfig reducedMotion="user">
      <div className="ap-a5" style={vars}>
        <StatusBar />
        <main className={`a5-main${page === 'tool' ? ' flow' : ''}`}>
          {page === 'home' && <Home {...props} />}
          {page === 'create' && <Create {...props} />}
          {page === 'tool' && <Tool persona={persona} onNavigate={onNavigate} />}
          {page === 'print' && <Print persona={persona} onNavigate={onNavigate} />}
          {page === 'me' && <Me {...props} />}
        </main>
        {page !== 'tool' && <TabBar page={page} onNavigate={onNavigate} />}
        <div className="a5-homebar" aria-hidden />
      </div>
    </MotionConfig>
  );
}
