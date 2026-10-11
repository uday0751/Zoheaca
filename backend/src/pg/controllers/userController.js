import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

// Canonical IDOR check: a user must never read another user's profile by
// changing the :id in the URL. Only the owner or an admin may pass.
export const getUserProfile = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: {
      id: true, name: true, email: true, phone: true, role: true, accountStatus: true,
      emailVerifiedAt: true, phoneVerifiedAt: true, createdAt: true,
    },
  });
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user });
});
