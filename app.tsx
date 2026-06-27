import { PrismaClient } from '@prisma/client';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';

// 1. SYSTEM INITIALIZATION & SECURE IDENTITY MIDDLEWARE
const prisma = (globalThis as any).prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') (globalThis as any).prisma = prisma;

const SECRET_KEY = new TextEncoder().encode('crm-system-secret-key-2026');

async function getUser() {
  const session = (await cookies()).get('session')?.value;
  if (!session) return null;
  try {
    const { payload } = await jwtVerify(session, SECRET_KEY, { algorithms: ['HS256'] });
    return payload;
  } catch {
    return null;
  }
}

// 2. SERVER ACTIONS (BACKEND SECURITY & DATA MUTATIONS)
async function handleAuth(formData: FormData) {
  'use server';
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const actionType = formData.get('actionType') as string;

  if (actionType === 'register') {
    const hashedPassword = await bcrypt.hash(password, 10);
    try {
      const user = await prisma.user.create({ data: { email, password: hashedPassword } });
      const session = await new SignJWT({ userId: user.id, email: user.email }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('3h').sign(SECRET_KEY);
      (await cookies()).set('session', session, { httpOnly: true, secure: true });
    } catch {
      redirect('/?error=Account already exists');
    }
  } else {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) redirect('/?error=Invalid credentials');
    const session = await new SignJWT({ userId: user.id, email: user.email }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('3h').sign(SECRET_KEY);
    (await cookies()).set('session', session, { httpOnly: true, secure: true });
  }
  redirect('/');
}

async function handleLogout() {
  'use server';
  (await cookies()).delete('session');
  redirect('/');
}

async function createContact(formData: FormData) {
  'use server';
  const user = await getUser();
  if (!user) return;

  await prisma.contact.create({
    data: {
      name: formData.get('name') as string,
      company: formData.get('company') as string || null,
      role: formData.get('role') as string || null,
      email: formData.get('email') as string || null,
      status: formData.get('status') as string,
      notes: formData.get('notes') as string || null,
      userId: user.userId as string,
    },
  });
  revalidatePath('/');
}

async function updateContactStatus(contactId: string, status: string) {
  'use server';
  const user = await getUser();
  if (!user) return;

  await prisma.contact.update({
    where: { id: contactId },
    data: { status, lastContact: new Date() },
  });
  revalidatePath('/');
}

async function deleteContact(contactId: string) {
  'use server';
  const user = await getUser();
  if (!user) return;

  await prisma.contact.delete({ where: { id: contactId } });
  revalidatePath('/');
}

// 3. FRONTEND UI LAYOUT & CRM DASHBOARD
export default async function PersonalCRMApp({ searchParams }: { searchParams: { error?: string } }) {
  const user = await getUser();
  const contacts = user ? await prisma.contact.findMany({ where: { userId: user.userId as string }, orderBy: { name: 'asc' } }) : [];
  const error = searchParams?.error;

  const statusBadges: Record<string, string> = {
    LEAD: 'bg-amber-100 text-amber-800 border-amber-200',
    WARM: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    CATCH_UP: 'bg-rose-100 text-rose-800 border-rose-200',
    COLD: 'bg-slate-100 text-slate-800 border-slate-200',
  };

  return (
    <div className="max-w-6xl mx-auto p-6 font-sans">
      {/* Top Bar */}
      <header className="flex justify-between items-center mb-8 border-b pb-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">NetworkPulse</h1>
          <p className="text-gray-500 text-sm">Personal CRM & Relationship Tracker</p>
        </div>
        {user ? (
          <div className="flex items-center
