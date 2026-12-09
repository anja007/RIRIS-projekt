# 001 - Tehnični načrt

## Povzetek

Blokada se nastavi v obstoječi transakciji, v kateri frizer označi izid termina (`POST /api/hairdresser/appointments/:id/outcome`). Pri tem se uporabi čista funkcija z mejo 3 neprihodov. Rezervacijo in prestavitev zavrne preverjanje `client.blocked` v `routes/appointments.ts`. Stranka izve za blokado prek nove končne točke za stanje rezervacije, administrator pa dobi nov router in stran »Stranke« s seznamom in gumbom »Odblokiraj«.

## Podatkovni model

- Brez sprememb. `clients.noShowCount` in `clients.blocked` že obstajata (`backend/src/models/Client.ts`, `docs/03-podatkovni-model.md`).
- Brez novih indeksov. Seznam strank je majhen in se prebere v celoti (iskanje je izven obsega).
- ADR ni potreben: meja je konstanta v kodi (odločitev iz `spec.md`), nova zbirka ali polje ni potrebno.

## Zaledje

| Metoda | Pot | Vloga | Opis | Odgovori |
|---|---|---|---|---|
| POST | `/api/hairdresser/appointments/:id/outcome` | HAIRDRESSER | obstoječa; pri `NO_SHOW` v isti transakciji nastavi `blocked: true`, ko `noShowCount` doseže 3 | 200, 400, 403, 404, 409 (nespremenjeno) |
| POST | `/api/appointments` | CLIENT | obstoječa; blokirana stranka dobi napako | 201, 400, **403 blokirana**, 404, 409 |
| PUT | `/api/appointments/:id/reschedule` | CLIENT | obstoječa; blokirana stranka dobi napako | 200, 400, **403 blokirana**, 404, 409 |
| POST | `/api/appointments/:id/cancel` | CLIENT | obstoječa; **brez spremembe**, blokirana stranka lahko prekliče (kriterij 6) | nespremenjeno |
| GET | `/api/appointments/booking-status` | CLIENT | nova; `{ blocked: boolean }` za prijavljeno stranko | 200, 401, 403 |
| GET | `/api/admin/clients` | ADMIN | nova; seznam strank `{ id, firstName, lastName, email, phone, noShowCount, blocked }`, urejen po priimku in imenu | 200, 401, 403 |
| POST | `/api/admin/clients/:id/unblock` | ADMIN | nova; `blocked: false`, `noShowCount: 0` | 200 (DTO stranke), 400 neveljaven id, 403, 404 ne obstaja, 409 »Stranka ni blokirana« |

### Spremembe

1. **`backend/src/lib/noShows.ts`** (nova, čista):
   - `NO_SHOW_BLOCK_LIMIT = 3`
   - `BLOCKED_MESSAGE = 'Spletna rezervacija je blokirana zaradi 3 neprihodov. Pokličite salon.'` (sporočilo je zgrajeno iz konstante)
   - `shouldBlock(noShowCount: number): boolean` vrne `noShowCount >= NO_SHOW_BLOCK_LIMIT`
2. **`routes/hairdresser.ts`**, outcome: obstoječi `Client.updateOne($inc)` se zamenja s `Client.findOneAndUpdate(..., { $inc: { noShowCount: 1 } }, { new: true, session })`. Ko `shouldBlock(client.noShowCount)` vrne true in stranka še ni blokirana, sledi `Client.updateOne({ _id }, { blocked: true }, { session })`. Oboje teče v obstoječi `session.withTransaction` (kriterij 1).
3. **`routes/appointments.ts`**:
   - nova pomožna funkcija `assertCanBook(client)`, ki ob `client.blocked` vrže `HttpError(403, BLOCKED_MESSAGE)`;
   - klic v `POST /` takoj za `currentClient`;
   - `ownAppointment` vrne tudi `client` (`{ client, appointment }`), da ga reschedule preveri brez dodatnega branja; cancel ga ignorira;
   - nova `GET /booking-status`, registrirana **pred** `/:id/...` potmi.
4. **`routes/adminClients.ts`** (nov router `adminClientsRouter`, `requireAuth` in `requireRole('ADMIN')`), montiran v `app.ts` pod `/api/admin/clients`:
   - `GET /`: `Client.find().populate('userId', 'firstName lastName email phone').lean()`, preslikan v DTO in razvrščen v JS po `lastName`, `firstName`;
   - `POST /:id/unblock`: `objectId.parse`, `Client.findOneAndUpdate({ _id, blocked: true }, { blocked: false, noShowCount: 0 }, { new: true })`; če ni zadetka, `Client.exists` loči 404 od 409. Ker se spremeni en sam dokument, transakcija ni potrebna.
5. **`routes/adminAppointments.ts`** (`mark-completed`): brez spremembe. Število se še vedno zmanjša, `blocked` pa ostane (odločitev v `spec.md`).

## Odjemalec

- **`api.ts`**: tipa `BookingStatus { blocked: boolean }` in `AdminClient { id, firstName, lastName, email, phone, noShowCount, blocked }`.
- **`pages/client/BookingPage.tsx`**:
  - ko je `user?.role === 'CLIENT'`, ob nalaganju pokliče `GET /appointments/booking-status`;
  - če je `blocked`, nad čarovnikom prikaže `<Alert>` z besedilom »Spletna rezervacija je blokirana zaradi 3 neprihodov. Pokličite salon.« in telefonom `SALON_PHONE` iz `format.ts`;
  - gumb za potrditev ima `disabled={!slot || busy || blocked}`. To velja tudi v načinu prestavitve (kriterij 3). Izbira storitve, dneva in ure ostane dovoljena, ker so to javni podatki;
  - 403 iz `confirm()` (npr. blokada med ogledom strani) prikaže sporočilo strežnika in nastavi `blocked = true`.
- **`pages/admin/ClientsPage.tsx`** (nova): tabela s stolpci Ime in priimek, E-pošta, Telefon, Neprihodi, Stanje (oznaka »Blokirana«). Pri blokirani stranki je gumb »Odblokiraj« z `window.confirm`, sporočilo o uspehu oziroma napaki prikaže `Alert`, nato se seznam ponovno naloži. Vzorec je enak kot v `NoShowsPage.tsx`.
- **`pages/client/MyAppointmentsPage.tsx`**: ob nalaganju pokliče `GET /appointments/booking-status`. Pri blokirani stranki je gumb »Prestavi« skrit, »Prekliči« pa ostane (kriterij 6).
- **`App.tsx`**: pot `/admin/clients` pod `RequireRole roles={['ADMIN']}`.
- **`components/Layout.tsx`**: v `LINKS.ADMIN` se doda `{ to: '/admin/clients', label: 'Stranke' }`.

## Testi

- **`backend/src/lib/noShows.test.ts`** (Vitest):
  - `shouldBlock`: 0 → false, 2 → false, 3 → true, 4 → true;
  - `BLOCKED_MESSAGE` vsebuje mejo (`3`) in »Pokličite salon«.
- Integracijskih testov za route v repozitoriju ni (ni `supertest` ali `mongodb-memory-server`). Poti se preverijo ročno (glej spodaj). Za dodajanje teh paketov je potrebna potrditev (glej odprta vprašanja).

## Kriteriji in preverjanje

| Kriterij | Sprememba | Preverjanje |
|---|---|---|
| 1. blokada ob 3. neprihodu v isti transakciji | `lib/noShows.ts`, outcome v `routes/hairdresser.ts` | unit test `shouldBlock`; ročno: stranka z 2 neprihodoma, frizer označi tretji neprihod, v `clients` je `blocked: true`; pregled kode: oba zapisa imata `{ session }` |
| 2. obvestilo in onemogočen gumb na »Rezervacija« | `booking-status`, `BookingPage.tsx`, `api.ts` | ročno v brskalniku kot blokirana stranka: obvestilo s telefonom je vidno, gumb je onemogočen; `npm run build` |
| 3. 403 pri rezervaciji in prestavitvi | `assertCanBook` v `routes/appointments.ts` | ročno s curl ali v brskalniku: `POST /api/appointments` in `PUT /api/appointments/:id/reschedule` vrneta 403 z `BLOCKED_MESSAGE` |
| 4. stran »Stranke« | `routes/adminClients.ts` GET, `ClientsPage.tsx`, `App.tsx`, `Layout.tsx` | ročno kot `admin@salonko.si`: vidni so vsi stolpci in oznaka »Blokirana«; stranka ali frizer na `GET /api/admin/clients` dobi 403 |
| 5. »Odblokiraj« | `POST /api/admin/clients/:id/unblock`, `ClientsPage.tsx` | ročno: po kliku sta `blocked: false` in `noShowCount: 0`, stranka lahko spet rezervira; ponovni klic vrne 409 |
| 6. obstoječi termini ostanejo, preklic deluje | blokada ne spreminja `appointments`; cancel ostane brez preverjanja; `MyAppointmentsPage.tsx` skrije »Prestavi« | ročno: blokirana stranka na »Moji termini« vidi potrjene termine brez gumba »Prestavi« in prekliče termin, ki je več kot 24 ur vnaprej |
| Odločitev: popravek zmanjša število, ne odblokira | brez spremembe v `adminAppointments.ts` | ročno: popravek neprihoda pri blokirani stranki zmanjša `noShowCount` na 2, `blocked` ostane `true` |

## Tveganja

- **Tekma med blokado in rezervacijo:** `client.blocked` se prebere zunaj rezervacijske transakcije. Rezervacija, ki se začne tik pred tretjim neprihodom, lahko še uspe. Posledica je majhna (en termin, ki ga administrator vidi) in je sprejemljiva. Preverjanje znotraj transakcije bi zahtevalo spremembo `services/booking.ts`.
- **Zastarelo stanje na odjemalcu:** stran pridobi `booking-status` enkrat ob nalaganju. Za pravilnost skrbi zaledje (403), odjemalec pa ob 403 osveži prikaz.
- **Vrstni red poti:** `GET /booking-status` mora biti registriran tako, da ga ne ujame nobena pot z `:id`. Zdaj so vse poti z `:id` POST ali PUT, zato konflikta ni, kljub temu pa naj bo nova pot zgoraj.
- **Besedilo v `docs/05`:** zgodba navaja angleško besedilo. Pri posodobitvi tabele stanja se zabeleži, da velja slovensko besedilo iz `spec.md`.

## Odprta vprašanja

Vsa vprašanja so razrešena (odločitve uporabnika):

1. **Testni podatki:** `seed.ts` se ne spreminja. Stanje za ročno preverjanje se pripravi prek UI-ja (frizer označi neprihode).
2. **Integracijski testi:** brez novih odvisnosti v tej specifikaciji. Unit testi pokrijejo `lib/noShows.ts`, poti se preverijo ročno.
3. **Kje stranka izve za blokado:** ločena pot `GET /api/appointments/booking-status`.
4. **Prestavitev na »Moji termini«:** gumb »Prestavi« je za blokirano stranko skrit.
