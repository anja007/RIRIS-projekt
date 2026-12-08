---
name: add-api-endpoint
description: Uporabi, ko dodajaš ali spreminjaš REST končno točko v Express zaledju (backend/src/routes). Pokriva izbor routerja, validacijo z Zod, avtentikacijo in vloge, statusne kode, DTO-je, transakcije in ustrezen tip na frontendu.
---

# Dodaj API končno točko

## 1. Izberi router

| Kdo kliče | Datoteka routerja | Montiran na |
|---|---|---|
| gost ali kdorkoli | `routes/services.ts`, `routes/booking.ts` | `/api/services`, `/api/booking` |
| stranka | `routes/appointments.ts` | `/api/appointments` |
| frizer | `routes/hairdresser.ts` | `/api/hairdresser` |
| admin | `routes/admin<Area>.ts` | `/api/admin/<area>` |

Nov del dobi novo datoteko `routes/admin<Area>.ts` in eno vrstico `app.use(...)` v `app.ts`.
Admin routerji začnejo z `router.use(requireAuth, requireRole('ADMIN'))`.

## 2. Napiši handler

```ts
const bodySchema = z.object({
  reason: z.string().trim().min(1, 'Vnesite razlog'),
});

adminClientsRouter.post(
  '/:id/unblock',
  asyncHandler(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const data = bodySchema.parse(req.body);
    const client = await Client.findById(id);
    if (!client) throw new HttpError(404, 'Stranka ne obstaja');
    res.json(toDto(client));
  }),
);
```

- Parsiraj `req.params`, `req.query` in `req.body` z Zod. `ZodError` v `errorHandler` postane 400.
- Za id uporabi `objectId`, za `YYYY-MM-DD` `dateString`, za `HH:MM` `timeString` iz `lib/validation.ts`.
- Sporočila napak so v slovenščini in kratka.
- Za "lastne" podatke uporabi `currentClient(req)` ali `currentHairdresser(req)` iz `lib/current.ts` in vrni 403, če zapis pripada nekomu drugemu.

## 3. Statusne kode

| Koda | Kdaj |
|---|---|
| 200 / 201 | uspeh / ustvarjeno |
| 204 | izbrisano, brez telesa (`res.status(204).end()`) |
| 400 | neveljaven vnos |
| 401 / 403 | ni prijavljen / napačna vloga ali ni lastnik |
| 404 | zapis ne obstaja |
| 409 | stanje ne dovoli dejanja (že preklicano, prekrivanje, blokirano s pravilom) |

## 4. Odgovor

- Dokumente preslikaj v DTO z `id: String(doc._id)`. Nikoli ne vračaj `passwordHash` ali `__v`.
- Populiraj samo polja, ki jih potrebuješ (`select: 'firstName lastName'`).
- Seznami so urejeni namenoma (po datumu ali po imenu z `localeCompare(..., 'sl')`).

## 5. Pisanja v več dokumentov

Uporabi transakcijo, kot v `routes/hairdresser.ts` (rezultat) ali `services/booking.ts`:

```ts
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    // vsi zapisi z { session }
  });
} finally {
  await session.endSession();
}
```

## 6. Frontend in testi

- Dodaj tip odgovora v `frontend/src/api.ts` ob sorodnih tipih.
- Pravila (omejitve, preverjanja datumov, prekrivanja) prenesi v čisto funkcijo v `backend/src/lib/` in jo testiraj.
- Zaženi `npm run lint` in `npm test`.
