# 001 - Naloge

Vsaka naloga je en commit (`feat(US-13): ...`, `test(US-13): ...`, `docs(US-13): ...`). Po vsaki nalogi morata `npm run lint` in `npm test` uspeti.

## Zaledje: logika

- [x] T1 - čista logika blokade z unit testi
  - Datoteke: `backend/src/lib/noShows.ts` (nova), `backend/src/lib/noShows.test.ts` (nova)
  - Vsebina: `NO_SHOW_BLOCK_LIMIT = 3`, `BLOCKED_MESSAGE`, `shouldBlock(noShowCount)`.
  - Preverjanje: `npm test -w backend`; `shouldBlock` vrne 0 → false, 2 → false, 3 → true, 4 → true; `BLOCKED_MESSAGE` vsebuje »3« in »Pokličite salon«.

- [x] T2 - samodejna blokada ob označitvi neprihoda (kriterij 1)
  - Datoteke: `backend/src/routes/hairdresser.ts`
  - Vsebina: v outcome se `Client.updateOne($inc)` zamenja s `findOneAndUpdate(..., { new: true, session })`. Ko `shouldBlock` vrne true in stranka še ni blokirana, sledi `updateOne({ blocked: true }, { session })` v isti transakciji.
  - Preverjanje: lint in testi uspejo; pregled kode: oba zapisa imata `{ session }` in sta znotraj `withTransaction`.

## Zaledje: poti

- [x] T3 - zavrnitev rezervacije in prestavitve, stanje rezervacije (kriterij 3)
  - Datoteke: `backend/src/routes/appointments.ts`
  - Vsebina: `assertCanBook(client)` vrže `HttpError(403, BLOCKED_MESSAGE)`. Kliče se v `POST /` in v `PUT /:id/reschedule`, zato `ownAppointment` vrne `{ client, appointment }`. Cancel ostane brez preverjanja. Nova pot `GET /booking-status` vrne `{ blocked }` in je registrirana pred potmi z `:id`.
  - Preverjanje: lint in testi uspejo; ročno: blokirana stranka dobi 403 z `BLOCKED_MESSAGE` na `POST /api/appointments` in `PUT /api/appointments/:id/reschedule`, preklic pa uspe; `GET /api/appointments/booking-status` vrne `{ "blocked": true }`.

- [x] T4 - administratorske poti za stranke (kriterija 4 in 5)
  - Datoteke: `backend/src/routes/adminClients.ts` (nova), `backend/src/app.ts`
  - Vsebina: `GET /api/admin/clients` vrne DTO `{ id, firstName, lastName, email, phone, noShowCount, blocked }`, razvrščen po priimku in imenu. `POST /api/admin/clients/:id/unblock` nastavi `blocked: false` in `noShowCount: 0`; odgovori 400, 404, 409 »Stranka ni blokirana«. Router je zaščiten z `requireAuth` in `requireRole('ADMIN')`.
  - Preverjanje: lint in testi uspejo; ročno: admin dobi seznam brez `passwordHash`, stranka ali frizer dobi 403; unblock vrne 200, ponovni klic 409, neobstoječi id 404.

## Frontend

- [x] T5 - tipi API
  - Datoteke: `frontend/src/api.ts`
  - Vsebina: `BookingStatus { blocked: boolean }`, `AdminClient { id, firstName, lastName, email, phone, noShowCount, blocked }`.
  - Preverjanje: `npm run build`.

- [x] T6 - obvestilo o blokadi na strani »Rezervacija« (kriterij 2)
  - Datoteke: `frontend/src/pages/client/BookingPage.tsx`
  - Vsebina: za prijavljeno stranko pokliče `/appointments/booking-status`. Če je stranka blokirana, prikaže `<Alert>` z besedilom »Spletna rezervacija je blokirana zaradi 3 neprihodov. Pokličite salon.« in `SALON_PHONE`, gumb za potrditev pa je onemogočen (tudi pri prestavitvi). 403 iz `confirm()` nastavi `blocked = true` in prikaže sporočilo strežnika.
  - Preverjanje: `npm run lint`, `npm run build`; ročno kot blokirana stranka: obvestilo s telefonom je vidno, gumb je onemogočen; neblokirana stranka ne vidi spremembe.

- [x] T7 - skrit gumb »Prestavi« za blokirano stranko (kriterij 6)
  - Datoteke: `frontend/src/pages/client/MyAppointmentsPage.tsx`
  - Vsebina: pokliče `/appointments/booking-status`. Pri blokirani stranki gumb »Prestavi« ni prikazan, »Prekliči« ostane.
  - Preverjanje: `npm run lint`, `npm run build`; ročno: blokirana stranka vidi potrjene termine samo z gumbom »Prekliči« in termin uspešno prekliče.

- [x] T8 - administratorska stran »Stranke« (kriterija 4 in 5)
  - Datoteke: `frontend/src/pages/admin/ClientsPage.tsx` (nova), `frontend/src/App.tsx`, `frontend/src/components/Layout.tsx`
  - Vsebina: tabela s stolpci Ime in priimek, E-pošta, Telefon, Neprihodi, Stanje (oznaka »Blokirana«). Pri blokirani stranki je gumb »Odblokiraj« z `window.confirm`, rezultat prikaže `Alert`, nato se seznam ponovno naloži. Doda se pot `/admin/clients` pod `RequireRole ADMIN` in povezava »Stranke« v `LINKS.ADMIN`.
  - Preverjanje: `npm run lint`, `npm run build`; ročno kot `admin@salonko.si`: seznam prikaže vse stolpce; po »Odblokiraj« izgine oznaka, število neprihodov je 0, stranka lahko spet rezervira.

## Končno preverjanje in dokumentacija

- [x] T9 - celovito ročno preverjanje in dokumentacija
  - Datoteke: `docs/05-uporabniske-zgodbe.md`, `docs/07-pregled-projekta.md`, `docs/specs/001-samodejna-blokada/tasks.md`
  - Vsebina: ročni scenarij od začetka do konca je stranka s tremi neprihodi, nato blokada, zavrnjena rezervacija, preklic, odblokiranje in nova rezervacija. Preveri se tudi odločitev iz specifikacije: popravek neprihoda pri blokirani stranki zmanjša `noShowCount`, `blocked` pa ostane `true`. Stanje US-13 v tabeli se posodobi z opombo, da velja slovensko besedilo iz `spec.md`, v `docs/07` se doda opomba o implementaciji.
  - Preverjanje: `npm run lint`, `npm test` in `npm run build` uspejo.

## Odstopanja od načrta

1. T9: ročno preverjanje je potekalo prek API-ja (curl) z začasno testno stranko, ne prek UI-ja. Pretekle potrjene termine je bilo treba vstaviti neposredno v bazo, ker API ne sprejme rezervacije v preteklosti. Testni podatki so bili po preverjanju izbrisani, `seed.ts` ni bil spremenjen.
2. T9: prikaz v brskalniku (obvestilo, onemogočen gumb, skrit »Prestavi«, stran »Stranke«) ni bil ročno preverjen; preverjena sta lint in build.
3. T9: v `docs/05-uporabniske-zgodbe.md` ni dodan stolpec stanja (odločitev uporabnika), dodana je samo opomba pod US-13.
