# 001 - Samodejna blokada po neprihodih

## Uporabniška zgodba

US-13: Kot administrator želim, da se stranke s ponavljajočimi se neprihodi samodejno blokirajo, da nezanesljive stranke drugim ne jemljejo terminov.

## Kriteriji sprejemljivosti

1. Ko frizer termin označi kot »Neprihod« in `noShowCount` stranke s tem doseže 3 ali več, se `blocked` v isti transakciji nastavi na `true`.
2. Blokirana stranka na strani »Rezervacija« vidi obvestilo »Spletna rezervacija je blokirana zaradi 3 neprihodov. Pokličite salon.« s telefonsko številko salona, gumb za potrditev pa je onemogočen.
3. Zaledje zavrne rezervacijo `POST /api/appointments` in prestavitev `PUT /api/appointments/:id/reschedule` blokirane stranke s kodo 403 in istim sporočilom.
4. Administrator ima novo stran »Stranke«, ki za vsako stranko prikaže ime in priimek, e-pošto, telefon, število neprihodov in oznako »Blokirana«.
5. Gumb »Odblokiraj« pri blokirani stranki nastavi `blocked` na `false` in `noShowCount` na 0.
6. Obstoječi potrjeni termini blokirane stranke ostanejo. Stranka jih lahko še vedno prekliče po običajnem pravilu 24 ur.

## Odločitve

- Meja 3 neprihodov je konstanta v kodi, ne nastavitev v bazi.
- Stranka se po odblokiranju ponovno blokira, ko dobi 3 nova neprihoda.
- Popravek neprihoda v zaključen termin na strani »Neprihodi« zmanjša `noShowCount`. Stranke ne odblokira samodejno. To naredi administrator z gumbom »Odblokiraj«.
- Besedila uporabniškega vmesnika so v slovenščini, kot v preostali aplikaciji. Zgodba v `docs/05-uporabniske-zgodbe.md` navaja angleško besedilo, ki ga tu nadomestimo.

## Izven obsega

- Ročna blokada stranke brez neprihodov.
- Obvestilo stranki po e-pošti.
- Iskanje in filtriranje na strani »Stranke«.
