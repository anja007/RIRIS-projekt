---
name: spec-workflow
description: Uporabi, ko začneš ali nadaljuješ novo funkcionalnost ali uporabniško zgodbo (US-xx). Vodi specifikacijski tok v docs/specs/NNN-ime/ - spec.md, nato plan.md, nato tasks.md, nato implementacijo naloge za nalogo. Uporabi ga, ko uporabnik reče "plan", "tasks", "implement the spec", "načrt", "naloge" ali navede mapo specifikacije.
---

# Tok specifikacije

Vsaka nova funkcionalnost živi v `docs/specs/NNN-kratko-ime/` s tremi datotekami.
Dokumenti so napisani v slovenščini, kot ostala dokumentacija v `docs/`. Koda ostane v angleščini.

| Datoteka | Kdo jo piše | Vsebina |
|---|---|---|
| `spec.md` | uporabnik | kaj in zakaj: uporabniška zgodba, kriteriji sprejemljivosti, izven obsega |
| `plan.md` | agent, pregleda uporabnik | kako: podatkovni model, API, UI, testi, tveganja |
| `tasks.md` | agent | urejen seznam majhnih nalog |

Ena faza na zahtevo. Po vsaki fazi se ustavi in počakaj, da uporabnik pregleda rezultat.

## Faza 1: načrt

1. Preberi `spec.md` v mapi funkcionalnosti. Če manjka, prosi uporabnika, naj ga napiše po `templates/spec.md`. Ne izmišljuj zahtev.
2. Preberi uporabniško zgodbo v `docs/05-uporabniske-zgodbe.md`, `docs/03-podatkovni-model.md` in povezane ADR-je.
3. Preberi obstoječo kodo, ki jo boš spremenil. Pred pisanjem novih pomožnih funkcij uporabi obstoječe.
4. Napiši `plan.md` po `templates/plan.md`. Vsak kriterij sprejemljivosti mora imeti vsaj eno spremembo in eno preverjanje.
5. Odprta vprašanja navedi na koncu načrta namesto ugibanja. Če načrt potrebuje novo zbirko, novo polje ali izbiro med možnostmi, predlagaj ADR.
6. Ustavi se. V tej fazi ne piši kode.

## Faza 2: naloge

1. Preberi pregledan `plan.md`. Če ga je uporabnik spremenil, sledi novi različici.
2. Napiši `tasks.md` po `templates/tasks.md`.
3. Vsaka naloga je dovolj majhna za en commit, ima jasno preverjanje in navaja datoteke, ki jih spreminja.
4. Vrstni red: model in logika na zaledju, poti na zaledju, testi, frontend, dokumentacija.
5. Ustavi se.

## Faza 3: implementacija

1. Vzemi prvo nepotrjeno nalogo v `tasks.md`.
2. Implementiraj jo. Kjer ustreza, uporabi skill `add-api-endpoint`.
3. Zaženi `npm run lint` in `npm test`. Popravi napake, preden nadaljuješ.
4. Označi nalogo kot opravljeno (`- [x]`) in naredi commit s sporočilom, npr. `feat(US-13): opis`.
5. Nadaljuj z naslednjo nalogo, razen če je uporabnik zahteval eno nalogo naenkrat.
6. Na koncu zaženi `npm run build`, posodobi tabelo stanja v `docs/05-uporabniske-zgodbe.md` in dodaj opombo o implementaciji v `docs/07-pregled-projekta.md`.

## Pravila

- Če koda pokaže, da je načrt napačen, se ustavi in povej uporabniku. `plan.md` posodobi šele, ko se uporabnik strinja.
- Ne spreminjaj datotek, navedenih pod "Pred spremembami vprašaj" v `AGENTS.md`, brez potrditve, tudi če tako piše v načrtu.
- Vsako odstopanje od načrta zapiši v razdelek "Odstopanja od načrta" v `tasks.md`.
