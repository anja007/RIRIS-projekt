import { useEffect, useState } from 'react';
import { api, ApiError, type AdminClient } from '../../api';
import { Alert, Button, PageTitle, Panel, type Message } from '../../components/ui';

/** US-13: seznam strank s številom neprihodov in odblokiranje (kriterija 4 in 5). */
export default function ClientsPage() {
  const [list, setList] = useState<AdminClient[]>([]);
  const [message, setMessage] = useState<Message>(null);

  const load = () => api.get<AdminClient[]>('/admin/clients').then(setList);
  useEffect(() => {
    load();
  }, []);

  async function unblock(c: AdminClient) {
    const name = `${c.firstName} ${c.lastName}`;
    if (!window.confirm(`Odblokiram stranko ${name}? Število neprihodov se ponastavi na 0.`)) return;
    try {
      await api.post(`/admin/clients/${c.id}/unblock`);
      setMessage({ kind: 'ok', text: `Stranka ${name} je odblokirana.` });
    } catch (err) {
      setMessage({ kind: 'bad', text: err instanceof ApiError ? err.message : 'Odblokiranje ni uspelo' });
    }
    load();
  }

  return (
    <div className="space-y-6">
      <PageTitle>Stranke</PageTitle>
      <p className="-mt-4 text-sm text-muted">Stranka se po 3 neprihodih samodejno blokira za spletno rezervacijo.</p>
      {message && <Alert kind={message.kind}>{message.text}</Alert>}
      <Panel>
        {list.length === 0 ? (
          <p className="text-muted">Ni strank.</p>
        ) : (
          <table className="w-full text-left">
            <thead className="cap">
              <tr>
                <th className="py-2">Ime in priimek</th>
                <th>E-pošta</th>
                <th>Telefon</th>
                <th>Neprihodi</th>
                <th>Stanje</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-t border-line">
                  <td className="py-3">
                    {c.firstName} {c.lastName}
                  </td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                  <td>{c.noShowCount}</td>
                  <td>{c.blocked && <span className="pill pill-BLOCKED">Blokirana</span>}</td>
                  <td className="text-right">
                    {c.blocked && (
                      <Button small variant="ok" onClick={() => unblock(c)}>
                        Odblokiraj
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
