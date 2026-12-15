import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string(),
  businessName: z.string(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

router.post('/register', async (req, res) => {
  try {
    const { email, password, name, businessName } = registerSchema.parse(req.body);

    const hashedPassword = await bcrypt.hash(password, 10);

    const business = await prisma.business.create({
      data: {
        name: businessName,
        email,
        users: {
          create: {
            email,
            password: hashedPassword,
            name,
            role: 'OWNER',
          },
        },
      },
      include: { users: true },
    });

    const user = business.users[0];
    const token = jwt.sign(
      { id: user.id, businessId: business.id, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(400).json({ error: err.message });
  }
});

// Demo login endpoint for testing
router.post('/demo', async (req: Request, res: Response) => {
  console.log('/demo endpoint called');
  try {
    const demoEmail = 'demo@stocksense.ai';
    const demoPassword = 'DemoPassword123!';
    
    // Check if demo user exists, create if not
    let user = await prisma.user.findUnique({ where: { email: demoEmail } });
    let business;
    
    if (!user) {
      // Create demo business
      business = await prisma.business.upsert({
        where: { email: demoEmail },
        update: {},
        create: {
          name: "StockSense Demo Retail",
          email: demoEmail,
        },
      });

      const hashedPassword = await bcrypt.hash(demoPassword, 10);
      
      user = await prisma.user.create({
        data: {
          name: 'Alex Rivera',
          email: demoEmail,
          password: hashedPassword,
          role: 'OWNER',
          businessId: business.id,
        },
      });
    }

    // Validate password
    const validPassword = await bcrypt.compare(demoPassword, user!.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user!.id, businessId: user!.businessId, role: user!.role },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    res.json({ 
      token, 
      user: { 
        id: user!.id, 
        email: user!.email, 
        name: user!.name, 
        role: user!.role 
      } 
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('demo error:', err);
    res.status(400).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, businessId: user.businessId, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(400).json({ error: err.message });
  }
});

export default router;
