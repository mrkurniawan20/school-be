import { Router } from 'express';
import {
  loginMember,
  addMember,
  getAllMember,
  getMember,
  editMember,
  deleteMember,
  extendMember,
  getActiveCount,
} from '../controllers/member-controller';
import { recordVisit, getVisitLog } from '../controllers/visit-controller';
import { getAllPayment } from '../controllers/payment-controller';
import { authUser } from '../middlewares/auth-middleware';

export const router = Router();

router.post('/login', loginMember);

router.post('/members', authUser, addMember);
router.get('/members', authUser, getAllMember);
router.get('/members/:id', authUser, getMember);
router.patch('/members/:id', authUser, editMember);
router.delete('/members/:id', authUser, deleteMember);
router.post('/members/:id/extend', authUser, extendMember);

router.post('/members/:id/visit', authUser, recordVisit);
router.get('/visits', authUser, getVisitLog);

router.get('/payments', authUser, getAllPayment);

router.get('/dashboard', authUser, getActiveCount);
