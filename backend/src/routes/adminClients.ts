import { Router } from 'express';
import { Client } from '../models/Client';
import { asyncHandler, HttpError } from '../lib/errors';
import { objectId } from '../lib/validation';
import { requireAuth, requireRole } from '../middleware/auth';

export const adminClientsRouter = Router();
adminClientsRouter.use(requireAuth, requireRole('ADMIN'));

const userFields = 'firstName lastName email phone';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function clientDto(c: any) {
  const user = c.userId;
  return {
    id: String(c._id),
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    noShowCount: c.noShowCount,
    blocked: c.blocked,
  };
}

// US-13, kriterij 4: seznam strank s številom neprihodov in blokado
adminClientsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const list = (await Client.find().populate('userId', userFields).lean()).map(clientDto);
    list.sort((a, b) => a.lastName.localeCompare(b.lastName, 'sl') || a.firstName.localeCompare(b.firstName, 'sl'));
    res.json(list);
  }),
);

// US-13, kriterij 5: odblokiranje ponastavi tudi število neprihodov
adminClientsRouter.post(
  '/:id/unblock',
  asyncHandler(async (req, res) => {
    const id = objectId.parse(req.params.id);
    const client = await Client.findOneAndUpdate({ _id: id, blocked: true }, { blocked: false, noShowCount: 0 }, { new: true })
      .populate('userId', userFields)
      .lean();
    if (!client) {
      if (!(await Client.exists({ _id: id }))) throw new HttpError(404, 'Stranka ne obstaja');
      throw new HttpError(409, 'Stranka ni blokirana');
    }
    res.json(clientDto(client));
  }),
);
