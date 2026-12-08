import { createClient } from '@/lib/supabase/server';

const ITEMS = ['Convite principal', 'Save the Date', 'Convite para padrinhos e madrinhas', 'Cardápio da recepção', 'Cartão de agradecimento',
  'Plaquinhas de mesa', 'Identificadores de lugares', 'Cartão da lista de presentes', 'Mensagens para WhatsApp', 'Mensagens de confirmação de presença'];

export default async function Papelaria() {
  const supabase = await createClient();
  const { data: ent } = await supabase.from('user_entitlements').select('id').eq('entitlement', 'stationery').eq('status', 'active').limit(1);
  const checkout = process.env.NEXT_PUBLIC_WIVEN_KIT_CHECKOUT_URL;

  if (ent?.length) {
    return (<><h1>Kit de Papelaria</h1>
      <div className="card"><p style={{ margin: 0 }}>Seu acesso está liberado. O editor de modelos chega na próxima etapa do desenvolvimento.</p></div></>);
  }
  return (
    <>
      <p className="label">Exclusivo do plano Completo</p>
      <h1>Kit de Papelaria Digital</h1>
      <p className="muted" style={{ maxWidth: 560, marginBottom: '1.5rem' }}>
        Convites e peças prontas para personalizar com os dados do seu casamento e exportar em PDF para impressão ou PNG para compartilhar.
      </p>
      <div className="card" style={{ maxWidth: 560 }}>
        <ul style={{ margin: '0 0 1.25rem', paddingLeft: '1.2rem' }}>{ITEMS.map((i) => <li key={i}>{i}</li>)}</ul>
        <div className="label">Compra avulsa</div>
        <div className="big" style={{ marginBottom: '1rem' }}>R$ 29,90</div>
        {checkout
          ? <a className="btn" href={checkout} target="_blank" rel="noopener noreferrer">Comprar o Kit pela Wiven</a>
          : <p className="muted" style={{ margin: 0 }}>O link de compra ainda não foi configurado.</p>}
      </div>
    </>
  );
}
