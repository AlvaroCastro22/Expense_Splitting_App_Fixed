import { useState, useEffect, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus, ArrowLeft, Users, Receipt, TrendingUp, TrendingDown,
  CheckCircle2, Clock, Send, X, UserPlus, Trash2, Bell, Crown,
  ScanLine, Tag, User, ChevronRight, LogOut, History, LayoutDashboard,
  MessageCircle, Copy, Shield,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type Screen =
  | 'home' | 'group' | 'add-expense' | 'ocr-scan'
  | 'settlement' | 'payment' | 'create-group'
  | 'reminders' | 'profile' | 'subscription' | 'discounts'
  | 'login' | 'history' | 'dashboard' | 'whatsapp-summary' | 'templates';

export type Plan = 'free' | 'familiar' | 'premium';

export type AppUser = {
  name: string;
  phone: string;
  plan: Plan;
};

export type Group = {
  id: string;
  name: string;
  participants: string[];
  settledExpenseIds: string[];
  expenses: Expense[];
  organizerId?: string;
  isTemplate?: boolean;
  createdAt: string;
};

export type Expense = {
  id: string;
  name: string;
  amount: number;
  paidBy: string;
  participants: string[];
  date: string;
};

export type Balance = { from: string; to: string; amount: number };

export type PaymentRecord = {
  id: string;
  groupId: string;
  groupName: string;
  amount: number;
  method: string;
  date: string;
  from: string;
  to: string;
};

export type Reminder = {
  id: string;
  groupId: string;
  groupName: string;
  targetUser: string;
  amount: number;
  sentAt: string;
  status: 'sent' | 'paid';
};

// ─── Context ──────────────────────────────────────────────────────────────────

type AppCtx = {
  user: AppUser | null;
  groups: Group[];
  reminders: Reminder[];
  payments: PaymentRecord[];
  setUser: (u: AppUser | null) => void;
  setGroups: React.Dispatch<React.SetStateAction<Group[]>>;
  setReminders: React.Dispatch<React.SetStateAction<Reminder[]>>;
  setPayments: React.Dispatch<React.SetStateAction<PaymentRecord[]>>;
};

export const AppContext = createContext<AppCtx>({} as AppCtx);
export const useApp = () => useContext(AppContext);

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function computeTotalExpense(g: Group) {
  return g.expenses.reduce((s, e) => s + e.amount, 0);
}

export function getUserBalance(group: Group, user = 'Tú'): number {
  const bal: Record<string, number> = {};
  group.participants.forEach(p => (bal[p] = 0));
  group.expenses.forEach(e => {
    const share = e.amount / e.participants.length;
    e.participants.forEach(p => { bal[p] -= share; });
    bal[e.paidBy] += e.amount;
  });
  return bal[user] || 0;
}

export function calculateBalances(group: Group): Balance[] {
  const bal: Record<string, number> = {};
  group.participants.forEach(p => (bal[p] = 0));
  group.expenses.forEach(e => {
    const share = e.amount / e.participants.length;
    e.participants.forEach(p => { bal[p] -= share; });
    bal[e.paidBy] += e.amount;
  });
  const debts: Balance[] = [];
  const creditors = Object.entries(bal).filter(([, v]) => v > 0.01);
  const debtors   = Object.entries(bal).filter(([, v]) => v < -0.01);
  debtors.forEach(([debtor, debt]) => {
    let rem = Math.abs(debt);
    creditors.forEach(([creditor, credit]) => {
      if (rem > 0.01 && credit > 0.01) {
        const t = Math.min(rem, credit);
        debts.push({ from: debtor, to: creditor, amount: t });
        rem -= t; bal[creditor] -= t;
      }
    });
  });
  return debts;
}

export function computeUserStatus(g: Group, user = 'Tú') {
  const b = getUserBalance(g, user);
  if (b < -0.01) return { type: 'owes' as const, amount: Math.abs(b) };
  if (b >  0.01) return { type: 'owed' as const, amount: b };
  return { type: 'settled' as const, amount: 0 };
}

// ─── Persistence ──────────────────────────────────────────────────────────────

const KEY = { groups: 'sp_groups', user: 'sp_user', reminders: 'sp_reminders', payments: 'sp_payments' };

function load<T>(key: string, fallback: T): T {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; }
  catch { return fallback; }
}

const defaultGroups: Group[] = [
  {
    id: '1',
    name: 'Departamento Miraflores',
    organizerId: 'Tú',
    participants: ['Tú', 'Ana', 'Carlos', 'María'],
    settledExpenseIds: [],
    createdAt: '2026-04-01',
    expenses: [
      {
        id: 'e1',
        name: 'Alquiler',
        amount: 2400,
        paidBy: 'Ana',
        participants: ['Tú', 'Ana', 'Carlos', 'María'],
        date: '2026-04-01',
      },
      {
        id: 'e2',
        name: 'Internet',
        amount: 120,
        paidBy: 'Carlos',
        participants: ['Tú', 'Ana', 'Carlos', 'María'],
        date: '2026-04-03',
      },
      {
        id: 'e3',
        name: 'Luz',
        amount: 185,
        paidBy: 'Tú',
        participants: ['Tú', 'Ana', 'Carlos', 'María'],
        date: '2026-04-05',
      },
      {
        id: 'e4',
        name: 'Agua',
        amount: 72,
        paidBy: 'María',
        participants: ['Tú', 'Ana', 'Carlos', 'María'],
        date: '2026-04-05',
      },
      {
        id: 'e5',
        name: 'Compra del supermercado',
        amount: 315,
        paidBy: 'Ana',
        participants: ['Tú', 'Ana', 'Carlos', 'María'],
        date: '2026-04-08',
      },
    ],
  },
  {
    id: '2',
    name: 'Suscripciones Compartidas',
    organizerId: 'Tú',
    participants: ['Tú', 'Juan', 'Luis'],
    settledExpenseIds: [],
    createdAt: '2026-04-10',
    expenses: [
      {
        id: 'e6',
        name: 'Netflix Premium',
        amount: 44.90,
        paidBy: 'Tú',
        participants: ['Tú', 'Juan', 'Luis'],
        date: '2026-04-10',
      },
      {
        id: 'e7',
        name: 'Spotify Familiar',
        amount: 24.90,
        paidBy: 'Juan',
        participants: ['Tú', 'Juan', 'Luis'],
        date: '2026-04-10',
      },
      {
        id: 'e8',
        name: 'Disney+',
        amount: 39.90,
        paidBy: 'Luis',
        participants: ['Tú', 'Juan', 'Luis'],
        date: '2026-04-11',
      },
    ],
  },
  {
    id: '3',
    name: 'Gastos del Hogar',
    organizerId: 'Tú',
    participants: ['Tú', 'Sofía'],
    settledExpenseIds: ['e9', 'e10'],
    createdAt: '2026-04-01',
    expenses: [
      {
        id: 'e9',
        name: 'Gas',
        amount: 65,
        paidBy: 'Sofía',
        participants: ['Tú', 'Sofía'],
        date: '2026-04-02',
      },
      {
        id: 'e10',
        name: 'Compra de limpieza',
        amount: 110,
        paidBy: 'Tú',
        participants: ['Tú', 'Sofía'],
        date: '2026-04-06',
      },
    ],
  },
];

const defaultPayments: PaymentRecord[] = [
  {
    id: 'p1',
    groupId: '1',
    groupName: 'Departamento Miraflores',
    amount: 600,
    method: 'Yape',
    date: '2026-04-09',
    from: 'Tú',
    to: 'Ana',
  },
  {
    id: 'p2',
    groupId: '2',
    groupName: 'Suscripciones Compartidas',
    amount: 14.97,
    method: 'Plin',
    date: '2026-04-11',
    from: 'Tú',
    to: 'Juan',
  },
  {
    id: 'p3',
    groupId: '3',
    groupName: 'Gastos del Hogar',
    amount: 55,
    method: 'Yape',
    date: '2026-04-12',
    from: 'Tú',
    to: 'Sofía',
  },
];

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [user,      setUserState] = useState<AppUser | null>(() => load(KEY.user,      null));
  const [groups,    setGroups]    = useState<Group[]>       (() => load(KEY.groups,    defaultGroups));
  const [reminders, setReminders] = useState<Reminder[]>    (() => load(KEY.reminders, []));
  const [payments,  setPayments]  = useState<PaymentRecord[]>(() => load(KEY.payments, defaultPayments));

  const [screen,          setScreen]          = useState<Screen>(user ? 'home' : 'login');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [showExpenseDetail, setShowExpenseDetail] = useState<string | null>(null);

  useEffect(() => { localStorage.setItem(KEY.groups,    JSON.stringify(groups));    }, [groups]);
  useEffect(() => { localStorage.setItem(KEY.user,      JSON.stringify(user));      }, [user]);
  useEffect(() => { localStorage.setItem(KEY.reminders, JSON.stringify(reminders)); }, [reminders]);
  useEffect(() => { localStorage.setItem(KEY.payments,  JSON.stringify(payments));  }, [payments]);

  const setUser = (u: AppUser | null) => { setUserState(u); setScreen(u ? 'home' : 'login'); };

  const selectedGroup = groups.find(g => g.id === selectedGroupId) ?? null;

  const totalOwed = groups.reduce((s, g) => { const st = computeUserStatus(g); return st.type==='owes' ? s+st.amount : s; }, 0);
  const totalOwedToYou = groups.reduce((s, g) => { const st = computeUserStatus(g); return st.type==='owed' ? s+st.amount : s; }, 0);

  const goTo = (s: Screen) => setScreen(s);
  const goToGroup = (g: Group) => { setSelectedGroupId(g.id); setShowExpenseDetail(null); setScreen('group'); };

  const goBack = () => {
    const map: Partial<Record<Screen,Screen>> = {
      group:'home', 'create-group':'home', 'add-expense':'group',
      'ocr-scan':'add-expense', settlement:'group', payment:'settlement',
      reminders:'group', profile:'home', subscription:'profile',
      discounts:'home', history:'home', dashboard:'home',
      'whatsapp-summary':'group', templates:'home',
    };
    setScreen(map[screen] ?? 'home');
  };

  // ── Mutations ──
  const createGroup = (name: string, participants: string[], fromTemplateId?: string) => {
    const template = fromTemplateId ? groups.find(g => g.id === fromTemplateId) : undefined;
    const g: Group = {
      id: Date.now().toString(), name,
      participants: template ? template.participants : ['Tú', ...participants],
      settledExpenseIds: [], expenses: [],
      organizerId: 'Tú',
      createdAt: new Date().toISOString().slice(0,10),
    };
    setGroups(p => [g, ...p]);
    setSelectedGroupId(g.id);
    setScreen('group');
  };

  const addExpense = (groupId: string, expense: Omit<Expense,'id'|'date'>) => {
    setGroups(p => p.map(g => g.id !== groupId ? g : {
      ...g, expenses: [...g.expenses, { ...expense, id:`e-${Date.now()}`, date:new Date().toISOString().slice(0,10) }],
    }));
    setScreen('group');
  };

  const deleteExpense = (groupId: string, expenseId: string) =>
    setGroups(p => p.map(g => g.id !== groupId ? g : {
      ...g,
      expenses: g.expenses.filter(e => e.id !== expenseId),
      settledExpenseIds: g.settledExpenseIds.filter(id => id !== expenseId),
    }));

  const deleteGroup = (groupId: string) => { setGroups(p => p.filter(g => g.id !== groupId)); setScreen('home'); setSelectedGroupId(null); };

  const settleAll = (groupId: string, method?: string) => {
    const group = groups.find(g => g.id === groupId);
    if (!group) return;
    const balances = calculateBalances(group);
    const userDebts = balances.filter(b => b.from === 'Tú');
    if (userDebts.length > 0 && method) {
      const newPayments: PaymentRecord[] = userDebts.map(d => ({
        id: `p-${Date.now()}-${d.to}`,
        groupId, groupName: group.name,
        amount: d.amount, method,
        date: new Date().toISOString().slice(0,10),
        from: 'Tú', to: d.to,
      }));
      setPayments(p => [...newPayments, ...p]);
    }
    setGroups(p => p.map(g => g.id !== groupId ? g : { ...g, settledExpenseIds: g.expenses.map(e => e.id) }));
    setScreen('group');
  };

  const sendReminder = (groupId: string, targetUser: string, amount: number) => {
    const group = groups.find(g => g.id === groupId);
    if (!group) return;
    setReminders(p => [{ id:Date.now().toString(), groupId, groupName:group.name, targetUser, amount, sentAt:new Date().toISOString(), status:'sent' }, ...p]);
  };

  const markReminderPaid = (id: string) => setReminders(p => p.map(r => r.id===id ? {...r, status:'paid'} : r));

  const pendingReminders = reminders.filter(r => r.status==='sent').length;

  const ctx: AppCtx = { user, groups, reminders, payments, setUser, setGroups, setReminders, setPayments };

  return (
    <AppContext.Provider value={ctx}>
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-md min-h-[812px] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          <AnimatePresence mode="wait">
            {screen==='login' && <LoginScreen key="login" />}
            {screen==='home'  && <HomeScreen key="home" groups={groups} totalOwed={totalOwed} totalOwedToYou={totalOwedToYou} pendingReminders={pendingReminders} onGroupClick={goToGroup} onAddGroup={() => goTo('create-group')} onProfile={() => goTo('profile')} onDiscounts={() => goTo('discounts')} onHistory={() => goTo('history')} onDashboard={() => goTo('dashboard')} onTemplates={() => goTo('templates')} />}
            {screen==='create-group'     && <CreateGroupScreen key="create-group" onBack={goBack} onCreate={createGroup} />}
            {screen==='templates'        && <TemplatesScreen key="templates" onBack={goBack} onUseTemplate={(id) => { setSelectedGroupId(id); goTo('create-group'); }} onCreateNew={() => goTo('create-group')} />}
            {screen==='group' && selectedGroup && <GroupScreen key="group" group={selectedGroup} onBack={goBack} onAddExpense={() => goTo('add-expense')} onSettle={() => goTo('settlement')} onReminders={() => goTo('reminders')} onDeleteExpense={(id) => deleteExpense(selectedGroup.id, id)} onDeleteGroup={() => deleteGroup(selectedGroup.id)} showExpenseDetail={showExpenseDetail} setShowExpenseDetail={setShowExpenseDetail} onWhatsAppSummary={() => goTo('whatsapp-summary')} />}
            {screen==='add-expense' && selectedGroup && <AddExpenseScreen key="add-expense" group={selectedGroup} onBack={goBack} onSave={(e) => addExpense(selectedGroup.id, e)} onScan={() => goTo('ocr-scan')} />}
            {screen==='ocr-scan'    && selectedGroup && <OCRScanScreen key="ocr-scan" group={selectedGroup} onBack={goBack} onConfirm={(e) => addExpense(selectedGroup.id, e)} />}
            {screen==='settlement'  && selectedGroup && <SettlementScreen key="settlement" group={selectedGroup} onBack={goBack} onPay={() => goTo('payment')} onSettleAll={(method) => settleAll(selectedGroup.id, method)} onSendReminder={(t,a) => sendReminder(selectedGroup.id,t,a)} />}
            {screen==='payment'     && selectedGroup && <PaymentScreen key="payment" group={selectedGroup} onBack={goBack} onComplete={(method) => settleAll(selectedGroup.id, method)} />}
            {screen==='reminders'   && selectedGroup && <RemindersScreen key="reminders" group={selectedGroup} onBack={goBack} reminders={reminders.filter(r => r.groupId===selectedGroup.id)} onSendReminder={(t,a) => sendReminder(selectedGroup.id,t,a)} onMarkPaid={markReminderPaid} />}
            {screen==='whatsapp-summary' && selectedGroup && <WhatsAppSummaryScreen key="whatsapp-summary" group={selectedGroup} onBack={goBack} />}
            {screen==='history'   && <HistoryScreen key="history" onBack={goBack} />}
            {screen==='dashboard' && <DashboardScreen key="dashboard" onBack={goBack} />}
            {screen==='profile'      && <ProfileScreen key="profile" onBack={goBack} onUpgrade={() => goTo('subscription')} />}
            {screen==='subscription' && <SubscriptionScreen key="subscription" onBack={goBack} />}
            {screen==='discounts'    && <DiscountsScreen key="discounts" onBack={goBack} onUpgrade={() => goTo('subscription')} />}
          </AnimatePresence>
        </div>
      </div>
    </AppContext.Provider>
  );
}

// ─── Shared UI ────────────────────────────────────────────────────────────────

function PageHeader({ title, subtitle, onBack, right }: { title:string; subtitle?:string; onBack?:()=>void; right?:React.ReactNode }) {
  return (
    <div className="bg-primary text-primary-foreground p-6">
      {(onBack || right) && (
        <div className="flex items-center justify-between mb-4">
          {onBack ? <button onClick={onBack} className="p-2 -ml-2 hover:opacity-70"><ArrowLeft className="w-6 h-6" /></button> : <div />}
          {right}
        </div>
      )}
      <h2>{title}</h2>
      {subtitle && <p className="text-sm opacity-80 mt-1">{subtitle}</p>}
    </div>
  );
}

function Slide({ children, dir='up' }: { children:React.ReactNode; dir?:'up'|'right'|'left' }) {
  const x = dir==='right' ? 40 : dir==='left' ? -40 : 0;
  const y = dir==='up' ? 20 : 0;
  return (
    <motion.div initial={{ opacity:0,x,y }} animate={{ opacity:1,x:0,y:0 }} exit={{ opacity:0,x:-x,y:-y }} className="flex-1 flex flex-col">
      {children}
    </motion.div>
  );
}

// ─── LoginScreen ──────────────────────────────────────────────────────────────

function LoginScreen() {
  const { setUser } = useApp();
  const [phone,   setPhone]   = useState('');
  const [name,    setName]    = useState('');
  const [step,    setStep]    = useState<'phone'|'name'>('phone');
  const [loading, setLoading] = useState(false);

  const handlePhone = () => { if(phone.length<9) return; setLoading(true); setTimeout(()=>{ setLoading(false); setStep('name'); },1200); };
  const handleLogin = () => { if(!name.trim()) return; setUser({ name:name.trim(), phone, plan:'free' }); };

  return (
    <Slide>
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-6">
          <Receipt className="w-8 h-8 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold mb-2">SplitPay</h1>
        <p className="text-muted-foreground text-sm text-center mb-10">Divide gastos sin incomodidad</p>
        <AnimatePresence mode="wait">
          {step==='phone' && (
            <motion.div key="phone" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}} className="w-full space-y-4">
              <label className="block text-sm font-medium">Número de celular</label>
              <div className="flex gap-2">
                <span className="h-14 px-4 bg-muted rounded-xl flex items-center text-sm font-medium">+51</span>
                <input type="tel" value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/,'').slice(0,9))} placeholder="9XX XXX XXX" autoFocus maxLength={9} className="flex-1 h-14 px-4 bg-input-background rounded-xl border-2 border-transparent focus:border-primary outline-none" />
              </div>
              <button onClick={handlePhone} disabled={phone.length<9||loading} className="w-full h-14 bg-primary text-primary-foreground rounded-2xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
                {loading ? <><Clock className="w-5 h-5 animate-spin" />Verificando...</> : 'Continuar'}
              </button>
              <p className="text-xs text-center text-muted-foreground">(Simulación: cualquier número de 9 dígitos)</p>
            </motion.div>
          )}
          {step==='name' && (
            <motion.div key="name" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}} className="w-full space-y-4">
              <label className="block text-sm font-medium">¿Cómo te llamas?</label>
              <input type="text" value={name} onChange={e=>setName(e.target.value)} placeholder="Tu nombre" autoFocus className="w-full h-14 px-4 bg-input-background rounded-xl border-2 border-transparent focus:border-primary outline-none" />
              <button onClick={handleLogin} disabled={!name.trim()} className="w-full h-14 bg-primary text-primary-foreground rounded-2xl hover:opacity-90 disabled:opacity-50">
                Entrar a SplitPay
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Slide>
  );
}

// ─── HomeScreen ───────────────────────────────────────────────────────────────

function HomeScreen({ groups, totalOwed, totalOwedToYou, pendingReminders, onGroupClick, onAddGroup, onProfile, onDiscounts, onHistory, onDashboard, onTemplates }: {
  groups:Group[]; totalOwed:number; totalOwedToYou:number; pendingReminders:number;
  onGroupClick:(g:Group)=>void; onAddGroup:()=>void; onProfile:()=>void;
  onDiscounts:()=>void; onHistory:()=>void; onDashboard:()=>void; onTemplates:()=>void;
}) {
  const { user } = useApp();
  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex-1 flex flex-col">
      <div className="bg-primary text-primary-foreground p-6 pb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1>SplitPay</h1>
            <p className="text-sm opacity-75">Hola, {user?.name ?? 'Usuario'}</p>
          </div>
          <div className="flex items-center gap-2">
            {user?.plan==='familiar' && <div className="flex items-center gap-1 bg-blue-400 text-blue-900 px-2 py-1 rounded-full text-xs font-bold"><Users className="w-3 h-3" />Familiar</div>}
            {user?.plan==='premium'  && <div className="flex items-center gap-1 bg-yellow-400 text-yellow-900 px-2 py-1 rounded-full text-xs font-bold"><Crown className="w-3 h-3" />Premium</div>}
            <button onClick={onProfile} className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center hover:opacity-80">
              <User className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="space-y-3">
          {totalOwed > 0 && <div className="flex items-center justify-between"><span className="text-sm opacity-90">Debes en total</span><div className="flex items-center gap-2"><TrendingDown className="w-4 h-4 text-red-400" /><span className="text-lg font-medium text-red-400">S/ {totalOwed.toFixed(2)}</span></div></div>}
          {totalOwedToYou > 0 && <div className="flex items-center justify-between"><span className="text-sm opacity-90">Te deben en total</span><div className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-green-400" /><span className="text-lg font-medium text-green-400">S/ {totalOwedToYou.toFixed(2)}</span></div></div>}
          {totalOwed===0 && totalOwedToYou===0 && <div className="flex items-center gap-2 text-sm opacity-80"><CheckCircle2 className="w-4 h-4" /><span>Estás al día con todos tus grupos</span></div>}
        </div>
      </div>

      {/* Quick actions grid */}
      <div className="px-4 pt-4 grid grid-cols-4 gap-2">
        {[
          { icon:LayoutDashboard, label:'Resumen',    action:onDashboard,  color:'text-blue-600',   bg:'bg-blue-50'   },
          { icon:History,         label:'Historial',  action:onHistory,    color:'text-purple-600', bg:'bg-purple-50' },
          { icon:Copy,            label:'Plantillas', action:onTemplates,  color:'text-green-600',  bg:'bg-green-50'  },
          { icon:Tag,             label:'Descuentos', action:onDiscounts,  color:'text-orange-600', bg:'bg-orange-50' },
        ].map(({ icon:Icon, label, action, color, bg }) => (
          <button key={label} onClick={action} className={`${bg} rounded-2xl p-3 flex flex-col items-center gap-1 hover:opacity-80 transition-opacity`}>
            <Icon className={`w-5 h-5 ${color}`} />
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 p-4 space-y-3 overflow-auto">
        <div className="flex items-center justify-between">
          <h4>Mis grupos</h4>
          {pendingReminders > 0 && <div className="flex items-center gap-1 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded-full"><Bell className="w-3 h-3" />{pendingReminders} pendiente{pendingReminders>1?'s':''}</div>}
        </div>

        {groups.length===0 && <div className="flex flex-col items-center justify-center text-center text-muted-foreground py-16"><Users className="w-12 h-12 mb-4 opacity-30" /><p className="text-sm">Crea tu primer grupo para empezar.</p></div>}

        {groups.map((group, i) => {
          const status = computeUserStatus(group);
          return (
            <motion.button key={group.id} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}} onClick={() => onGroupClick(group)} className="w-full bg-card border border-border rounded-2xl p-4 text-left hover:border-primary/20 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3>{group.name}</h3>
                    {group.organizerId==='Tú' && <Shield className="w-3 h-3 text-primary opacity-60" />}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="w-4 h-4" /><span>{group.participants.length} personas</span></div>
                </div>
                <div className="text-right">
                  {status.type==='owes'    && <div className="text-red-600"><div className="text-xs mb-1">Debes</div><div className="font-medium">S/ {status.amount.toFixed(2)}</div></div>}
                  {status.type==='owed'    && <div className="text-green-600"><div className="text-xs mb-1">Te deben</div><div className="font-medium">S/ {status.amount.toFixed(2)}</div></div>}
                  {status.type==='settled' && <div className="text-muted-foreground"><CheckCircle2 className="w-5 h-5" /></div>}
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-border">
                <span className="text-sm text-muted-foreground">Gasto total</span>
                <span className="text-sm font-medium">S/ {computeTotalExpense(group).toFixed(2)}</span>
              </div>
            </motion.button>
          );
        })}
      </div>

      <div className="p-4 grid grid-cols-2 gap-3">
        <button onClick={onTemplates} className="h-14 border-2 border-primary/30 text-primary rounded-2xl flex items-center justify-center gap-2 hover:bg-primary/5 transition-colors">
          <Copy className="w-4 h-4" /><span className="text-sm">Desde plantilla</span>
        </button>
        <button onClick={onAddGroup} className="h-14 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
          <Plus className="w-5 h-5" /><span>Nuevo grupo</span>
        </button>
      </div>
    </motion.div>
  );
}

// ─── TemplatesScreen (NEW) ────────────────────────────────────────────────────

function TemplatesScreen({ onBack, onUseTemplate, onCreateNew }: {
  onBack:()=>void; onUseTemplate:(id:string)=>void; onCreateNew:()=>void;
}) {
  const { groups, setGroups } = useApp();
  const [saved, setSaved] = useState<Group[]>(() => groups.filter(g => g.isTemplate));

  // Groups with 2+ uses are suggested as templates
  const suggestions = groups.filter(g => !g.isTemplate && g.participants.length >= 2).slice(0, 4);

  const saveAsTemplate = (group: Group) => {
    const template: Group = { ...group, id:`tmpl-${Date.now()}`, isTemplate:true, expenses:[], settledExpenseIds:[], name:`${group.name} (plantilla)` };
    setGroups(p => [...p, template]);
    setSaved(p => [...p, template]);
  };

  return (
    <Slide dir="right">
      <PageHeader title="Plantillas de grupos" subtitle="Reutiliza grupos frecuentes" onBack={onBack} />
      <div className="flex-1 p-4 space-y-6 overflow-auto">

        {saved.length > 0 && (
          <div>
            <h4 className="mb-3">Mis plantillas guardadas</h4>
            <div className="space-y-2">
              {saved.map(t => (
                <div key={t.id} className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-sm">{t.name.replace(' (plantilla)','')}</div>
                    <div className="text-xs text-muted-foreground">{t.participants.join(', ')}</div>
                  </div>
                  <button onClick={() => onUseTemplate(t.id)} className="h-9 px-4 bg-primary text-primary-foreground rounded-xl text-sm hover:opacity-90">
                    Usar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {suggestions.length > 0 && (
          <div>
            <h4 className="mb-1">Grupos recientes</h4>
            <p className="text-xs text-muted-foreground mb-3">Guárdalos como plantilla para reutilizar los participantes rápidamente.</p>
            <div className="space-y-2">
              {suggestions.map(g => (
                <div key={g.id} className="bg-muted/30 border border-border rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-sm">{g.name}</div>
                    <div className="text-xs text-muted-foreground">{g.participants.join(', ')}</div>
                  </div>
                  <button onClick={() => saveAsTemplate(g)} className="h-9 px-4 border border-primary text-primary rounded-xl text-sm hover:bg-primary/5">
                    Guardar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 text-center">
          <Copy className="w-8 h-8 text-primary mx-auto mb-2 opacity-60" />
          <p className="text-sm text-muted-foreground mb-3">¿Grupo nuevo con personas distintas?</p>
          <button onClick={onCreateNew} className="h-10 px-6 bg-primary text-primary-foreground rounded-xl text-sm hover:opacity-90">
            Crear grupo nuevo
          </button>
        </div>
      </div>
    </Slide>
  );
}

// ─── DashboardScreen (NEW) ────────────────────────────────────────────────────

function DashboardScreen({ onBack }: { onBack:()=>void }) {
  const { groups, payments } = useApp();

  const thisMonth = new Date().toISOString().slice(0,7);

  const totalSpentThisMonth = groups.reduce((sum, g) =>
    sum + g.expenses.filter(e => e.date.startsWith(thisMonth)).reduce((s,e) => s+e.amount, 0), 0);

  const myShareThisMonth = groups.reduce((sum, g) =>
    sum + g.expenses.filter(e => e.date.startsWith(thisMonth)).reduce((s,e) => {
      if (e.participants.includes('Tú')) return s + e.amount/e.participants.length;
      return s;
    }, 0), 0);

  const totalPaidThisMonth = payments.filter(p => p.date.startsWith(thisMonth) && p.from==='Tú').reduce((s,p) => s+p.amount, 0);

  const pendingTotal = groups.reduce((sum, g) => {
    const b = getUserBalance(g);
    return b < 0 ? sum + Math.abs(b) : sum;
  }, 0);

  const groupStats = groups.map(g => ({
    name: g.name,
    total: computeTotalExpense(g),
    myShare: g.expenses.reduce((s,e) => e.participants.includes('Tú') ? s+e.amount/e.participants.length : s, 0),
    status: computeUserStatus(g),
    settled: g.settledExpenseIds.length === g.expenses.length && g.expenses.length > 0,
  })).sort((a,b) => b.total - a.total);

  const maxTotal = Math.max(...groupStats.map(g => g.total), 1);

  return (
    <Slide dir="right">
      <PageHeader title="Resumen de gastos" subtitle="Vista general del mes" onBack={onBack} />
      <div className="flex-1 p-4 space-y-4 overflow-auto">

        {/* KPI cards */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label:'Gasto total del mes', value:`S/ ${totalSpentThisMonth.toFixed(0)}`, color:'text-primary',    bg:'bg-primary/5'   },
            { label:'Tu parte este mes',   value:`S/ ${myShareThisMonth.toFixed(0)}`,    color:'text-blue-600',   bg:'bg-blue-50'     },
            { label:'Ya pagaste',          value:`S/ ${totalPaidThisMonth.toFixed(0)}`,  color:'text-green-600',  bg:'bg-green-50'    },
            { label:'Pendiente por pagar', value:`S/ ${pendingTotal.toFixed(0)}`,        color:'text-red-600',    bg:'bg-red-50'      },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`${bg} rounded-2xl p-4`}>
              <div className="text-xs text-muted-foreground mb-1">{label}</div>
              <div className={`text-xl font-bold ${color}`}>{value}</div>
            </div>
          ))}
        </div>

        {/* Groups bar chart */}
        <div className="bg-card border border-border rounded-2xl p-4">
          <h4 className="mb-4">Gasto por grupo</h4>
          <div className="space-y-3">
            {groupStats.map(g => (
              <div key={g.name}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm truncate max-w-[60%]">{g.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">S/ {g.total.toFixed(0)}</span>
                    {g.settled
                      ? <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">✓</span>
                      : g.status.type==='owes' ? <span className="text-xs text-red-500">-S/{g.status.amount.toFixed(0)}</span>
                      : g.status.type==='owed' ? <span className="text-xs text-green-500">+S/{g.status.amount.toFixed(0)}</span>
                      : null}
                  </div>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width:0 }}
                    animate={{ width:`${(g.total/maxTotal)*100}%` }}
                    transition={{ duration:0.8, ease:'easeOut' }}
                    className="h-full bg-primary rounded-full"
                  />
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Tu parte: S/ {g.myShare.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly trend placeholder */}
        <div className="bg-card border border-border rounded-2xl p-4">
          <h4 className="mb-3">Actividad reciente</h4>
          <div className="space-y-2">
            {groups.flatMap(g => g.expenses.map(e => ({ ...e, groupName: g.name }))).sort((a,b) => b.date.localeCompare(a.date)).slice(0,5).map(e => (
              <div key={e.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div>
                  <div className="text-sm font-medium">{e.name}</div>
                  <div className="text-xs text-muted-foreground">{e.groupName} · {e.date}</div>
                </div>
                <div className="text-sm font-medium">S/ {e.amount.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Slide>
  );
}

// ─── HistoryScreen (NEW) ──────────────────────────────────────────────────────

function HistoryScreen({ onBack }: { onBack:()=>void }) {
  const { payments, groups } = useApp();
  const [filter, setFilter] = useState<'all'|'paid'|'received'>('all');

  const allEvents = [
    ...payments.map(p => ({ type:'payment' as const, date:p.date, label:p.groupName, sub:`${p.from} → ${p.to} via ${p.method}`, amount:p.amount, positive: p.to==='Tú' })),
    ...groups.flatMap(g => g.expenses.map(e => ({ type:'expense' as const, date:e.date, label:e.name, sub:`${g.name} · pagado por ${e.paidBy}`, amount:e.amount, positive:false }))),
  ].sort((a,b) => b.date.localeCompare(a.date));

  const filtered = allEvents.filter(e => {
    if (filter==='paid')     return e.type==='payment' && !e.positive;
    if (filter==='received') return e.type==='payment' && e.positive;
    return true;
  });

  const groupByDate = filtered.reduce<Record<string, typeof filtered>>((acc, e) => {
    (acc[e.date] = acc[e.date] || []).push(e); return acc;
  }, {});

  return (
    <Slide dir="right">
      <PageHeader title="Historial de pagos" onBack={onBack} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Filter tabs */}
        <div className="flex gap-2 px-4 pt-4 pb-2">
          {(['all','paid','received'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`flex-1 h-9 rounded-xl text-sm transition-colors ${filter===f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:opacity-80'}`}>
              {f==='all' ? 'Todo' : f==='paid' ? 'Pagué' : 'Recibí'}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-auto px-4 pb-4">
          {Object.entries(groupByDate).length === 0 && (
            <div className="text-center text-muted-foreground py-12">
              <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No hay registros aún.</p>
            </div>
          )}
          {Object.entries(groupByDate).map(([date, events]) => (
            <div key={date} className="mb-4">
              <div className="text-xs font-semibold text-muted-foreground mb-2 sticky top-0 bg-white py-1">
                {new Date(date+'T12:00:00').toLocaleDateString('es-PE', { weekday:'long', day:'numeric', month:'long' })}
              </div>
              <div className="space-y-2">
                {events.map((e, i) => (
                  <div key={i} className="bg-card border border-border rounded-xl p-3 flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${e.type==='payment' ? (e.positive ? 'bg-green-100' : 'bg-blue-100') : 'bg-muted'}`}>
                      {e.type==='payment' ? <Send className={`w-4 h-4 ${e.positive ? 'text-green-600' : 'text-blue-600'}`} /> : <Receipt className="w-4 h-4 text-muted-foreground" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{e.label}</div>
                      <div className="text-xs text-muted-foreground truncate">{e.sub}</div>
                    </div>
                    <div className={`text-sm font-medium flex-shrink-0 ${e.type==='payment' && e.positive ? 'text-green-600' : ''}`}>
                      {e.type==='payment' && e.positive ? '+' : ''}S/ {e.amount.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Slide>
  );
}

// ─── WhatsAppSummaryScreen (NEW) ──────────────────────────────────────────────

function WhatsAppSummaryScreen({ group, onBack }: { group:Group; onBack:()=>void }) {
  const [copied, setCopied] = useState(false);
  const balances = calculateBalances(group);
  const total = computeTotalExpense(group);
  const isSettled = group.settledExpenseIds.length === group.expenses.length && group.expenses.length > 0;

  const summary = [
    `📊 *${group.name}* — Resumen de gastos`,
    ``,
    `💰 Total: S/ ${total.toFixed(2)}`,
    `👥 Participantes: ${group.participants.join(', ')}`,
    ``,
    `🧾 *Gastos:*`,
    ...group.expenses.map(e => `• ${e.name}: S/ ${e.amount.toFixed(2)} (pagó ${e.paidBy})`),
    ``,
    isSettled ? `✅ *Estado: Todo saldado*` : `⏳ *Pagos pendientes:*`,
    ...(!isSettled ? balances.map(b => `• ${b.from} → ${b.to}: S/ ${b.amount.toFixed(2)}`) : []),
    ``,
    `_Generado con SplitPay 🚀_`,
  ].join('\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(summary).then(() => { setCopied(true); setTimeout(()=>setCopied(false), 2000); });
  };

  return (
    <Slide dir="up">
      <PageHeader title="Resumen para WhatsApp" subtitle={group.name} onBack={onBack} />
      <div className="flex-1 p-4 flex flex-col gap-4 overflow-auto">

        <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-green-800 text-sm font-medium mb-2">
            <MessageCircle className="w-4 h-4" />Listo para compartir
          </div>
          <p className="text-xs text-green-700">Copia el resumen y pégalo en tu grupo de WhatsApp. Todos sabrán quién debe qué sin conversaciones incómodas.</p>
        </div>

        {/* Preview */}
        <div className="bg-[#ECE5DD] rounded-2xl p-4 flex-1 overflow-auto">
          <div className="bg-white rounded-xl p-4 shadow-sm max-w-xs ml-auto">
            <pre className="text-xs font-sans whitespace-pre-wrap leading-relaxed text-gray-800">{summary}</pre>
            <div className="text-right text-xs text-gray-400 mt-2">{new Date().toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'})}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button onClick={handleCopy}
            className={`h-14 rounded-2xl flex items-center justify-center gap-2 transition-colors ${copied ? 'bg-green-500 text-white' : 'bg-muted hover:bg-muted/80 text-foreground'}`}>
            {copied ? <><CheckCircle2 className="w-5 h-5" />¡Copiado!</> : <><Copy className="w-5 h-5" />Copiar texto</>}
          </button>
          <a href={`https://wa.me/?text=${encodeURIComponent(summary)}`} target="_blank" rel="noopener noreferrer"
            className="h-14 bg-[#25D366] text-white rounded-2xl flex items-center justify-center gap-2 hover:opacity-90">
            <MessageCircle className="w-5 h-5" />Abrir WhatsApp
          </a>
        </div>
      </div>
    </Slide>
  );
}

// ─── CreateGroupScreen ────────────────────────────────────────────────────────

function CreateGroupScreen({ onBack, onCreate }: { onBack:()=>void; onCreate:(name:string, p:string[], templateId?:string)=>void }) {
  const [groupName, setGroupName] = useState('');
  const [participants, setParticipants] = useState<string[]>([]);
  const [newP, setNewP] = useState('');

  const add = () => { const t=newP.trim(); if(t && !participants.includes(t) && t!=='Tú'){ setParticipants(p=>[...p,t]); setNewP(''); } };

  return (
    <Slide dir="right">
      <PageHeader title="Crear grupo" onBack={onBack} />
      <div className="flex-1 p-6 space-y-6 overflow-auto">
        <div>
          <label className="block text-sm mb-2">Nombre del grupo</label>
          <input type="text" value={groupName} onChange={e=>setGroupName(e.target.value)} placeholder="Ej: Viaje a la playa" autoFocus className="w-full h-14 px-4 bg-input-background rounded-xl border-2 border-transparent focus:border-primary outline-none" />
        </div>
        <div>
          <label className="block text-sm mb-2">Participantes</label>
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="flex items-center gap-1 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm">Tú <Shield className="w-3 h-3" /></span>
            {participants.map(p => (
              <span key={p} className="flex items-center gap-1 bg-muted px-3 py-1 rounded-full text-sm">
                {p}<button onClick={()=>setParticipants(prev=>prev.filter(x=>x!==p))} className="ml-1 hover:opacity-70"><X className="w-3 h-3" /></button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input type="text" value={newP} onChange={e=>setNewP(e.target.value)} onKeyDown={e=>e.key==='Enter'&&add()} placeholder="Nombre del participante" className="flex-1 h-12 px-4 bg-input-background rounded-xl border-2 border-transparent focus:border-primary outline-none" />
            <button onClick={add} disabled={!newP.trim()} className="h-12 w-12 bg-primary text-primary-foreground rounded-xl flex items-center justify-center hover:opacity-90 disabled:opacity-40"><UserPlus className="w-5 h-5" /></button>
          </div>
        </div>
      </div>
      <div className="p-4 border-t border-border">
        <button onClick={()=>groupName.trim()&&participants.length>0&&onCreate(groupName.trim(),participants)} disabled={!groupName.trim()||participants.length===0} className="w-full h-14 bg-primary text-primary-foreground rounded-2xl hover:opacity-90 disabled:opacity-50">
          Crear grupo
        </button>
      </div>
    </Slide>
  );
}

// ─── GroupScreen ──────────────────────────────────────────────────────────────

function GroupScreen({ group, onBack, onAddExpense, onSettle, onReminders, onDeleteExpense, onDeleteGroup, showExpenseDetail, setShowExpenseDetail, onWhatsAppSummary }: {
  group:Group; onBack:()=>void; onAddExpense:()=>void; onSettle:()=>void; onReminders:()=>void;
  onDeleteExpense:(id:string)=>void; onDeleteGroup:()=>void;
  showExpenseDetail:string|null; setShowExpenseDetail:(id:string|null)=>void;
  onWhatsAppSummary:()=>void;
}) {
  const balances = calculateBalances(group);
  const userBalance = getUserBalance(group);
  const isFullySettled = group.expenses.length>0 && group.settledExpenseIds.length===group.expenses.length;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { reminders } = useApp();
  const pendingGroupReminders = reminders.filter(r=>r.groupId===group.id&&r.status==='sent').length;
  const isOrganizer = group.organizerId === 'Tú';

  return (
    <Slide dir="right">
      <div className="bg-primary text-primary-foreground p-6">
        <div className="flex items-center justify-between mb-4">
          <button onClick={onBack} className="p-2 -ml-2 hover:opacity-70"><ArrowLeft className="w-6 h-6" /></button>
          <div className="flex items-center gap-1">
            <button onClick={onWhatsAppSummary} className="p-2 hover:opacity-70" title="Compartir resumen"><MessageCircle className="w-5 h-5" /></button>
            <button onClick={onReminders} className="relative p-2 hover:opacity-70">
              <Bell className="w-5 h-5" />
              {pendingGroupReminders>0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">{pendingGroupReminders}</span>}
            </button>
            {isOrganizer && <button onClick={()=>setConfirmDelete(true)} className="p-2 hover:opacity-70"><Trash2 className="w-5 h-5" /></button>}
          </div>
        </div>
        <div className="flex items-center gap-2 mb-1">
          <h2>{group.name}</h2>
          {isOrganizer && <div className="flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-full text-xs"><Shield className="w-3 h-3" />Organizador</div>}
        </div>
        <div className="flex items-center gap-2 text-sm opacity-90"><Users className="w-4 h-4" /><span>{group.participants.join(', ')}</span></div>
      </div>

      <AnimatePresence>
        {confirmDelete && (
          <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="mx-4 mt-4 p-4 bg-red-50 border border-red-200 rounded-2xl">
            <p className="text-sm text-red-800 mb-3">¿Eliminar <strong>{group.name}</strong>?</p>
            <div className="flex gap-2">
              <button onClick={onDeleteGroup} className="flex-1 h-10 bg-red-600 text-white rounded-xl text-sm">Eliminar</button>
              <button onClick={()=>setConfirmDelete(false)} className="flex-1 h-10 bg-muted rounded-xl text-sm">Cancelar</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 overflow-auto">
        {group.expenses.length>0 && (
          <div className="p-4 border-b border-border bg-muted/30">
            <div className="flex items-center justify-between mb-3">
              <h4>Resumen de deudas</h4>
              <div className={`px-2 py-1 rounded-full text-xs ${isFullySettled ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{isFullySettled ? 'Saldado' : 'Pendiente'}</div>
            </div>
            {!isFullySettled && (
              <>
                <div className="space-y-2 mb-4">
                  {balances.map((b,i) => (
                    <div key={i} className="text-sm">
                      <span className="font-medium">{b.from}</span><span className="text-muted-foreground"> debe a </span><span className="font-medium">{b.to}</span><span className="text-muted-foreground"> → </span><span className="font-medium">S/ {b.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                {userBalance!==0 && (
                  <div className={`p-3 rounded-xl mb-3 ${userBalance<0 ? 'bg-red-50' : 'bg-green-50'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Tu saldo</span>
                      <span className={`font-medium ${userBalance<0 ? 'text-red-600' : 'text-green-600'}`}>{userBalance<0?'Debes':'Te deben'} S/ {Math.abs(userBalance).toFixed(2)}</span>
                    </div>
                  </div>
                )}
                <button onClick={onSettle} className="w-full h-12 bg-primary text-primary-foreground rounded-xl hover:opacity-90">Saldar todo</button>
              </>
            )}
            {isFullySettled && <div className="flex items-center gap-2 text-green-700 text-sm"><CheckCircle2 className="w-5 h-5" /><span>Todas las deudas han sido saldadas</span></div>}
          </div>
        )}

        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h4>Gastos ({group.expenses.length})</h4>
            <button onClick={onAddExpense} className="flex items-center gap-1 text-sm text-primary hover:opacity-70"><Plus className="w-4 h-4" /><span>Agregar</span></button>
          </div>
          {group.expenses.length===0 && <div className="text-center text-muted-foreground py-8"><Receipt className="w-10 h-10 mx-auto mb-3 opacity-30" /><p className="text-sm">No hay gastos aún.</p></div>}
          <div className="space-y-2">
            {group.expenses.map(expense => {
              const isSettled = group.settledExpenseIds.includes(expense.id);
              return (
                <div key={expense.id}>
                  <button onClick={()=>setShowExpenseDetail(showExpenseDetail===expense.id ? null : expense.id)} className="w-full bg-card border border-border rounded-xl p-4 text-left hover:border-primary/20 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Receipt className={`w-4 h-4 ${isSettled ? 'text-green-500' : 'text-muted-foreground'}`} />
                          <span className={`font-medium ${isSettled ? 'line-through text-muted-foreground' : ''}`}>{expense.name}</span>
                          {isSettled && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Saldado</span>}
                        </div>
                        <div className="text-sm text-muted-foreground">Pagado por {expense.paidBy}</div>
                      </div>
                      <div className="text-right"><div className="font-medium">S/ {expense.amount.toFixed(2)}</div><div className="text-xs text-muted-foreground">{expense.date}</div></div>
                    </div>
                  </button>
                  <AnimatePresence>
                    {showExpenseDetail===expense.id && (
                      <motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} className="overflow-hidden">
                        <div className="bg-muted/50 rounded-xl p-4 mt-2 ml-4 text-sm">
                          <div className="font-medium mb-2">Desglose:</div>
                          <div className="space-y-1 mb-3">{expense.participants.map(p=><div key={p} className="flex justify-between"><span>{p}</span><span className="text-muted-foreground">S/ {(expense.amount/expense.participants.length).toFixed(2)}</span></div>)}</div>
                          <button onClick={()=>{onDeleteExpense(expense.id);setShowExpenseDetail(null);}} className="flex items-center gap-1 text-red-600 hover:opacity-70 text-xs"><Trash2 className="w-3 h-3" />Eliminar gasto</button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Slide>
  );
}

// ─── AddExpenseScreen ─────────────────────────────────────────────────────────

function AddExpenseScreen({ group, onBack, onSave, onScan }: {
  group:Group; onBack:()=>void; onSave:(e:Omit<Expense,'id'|'date'>)=>void; onScan:()=>void;
}) {
  const [amount, setAmount] = useState('');
  const [name,   setName]   = useState('');
  const [paidBy, setPaidBy] = useState('Tú');
  const [sel,    setSel]    = useState<string[]>(group.participants);

  const toggle = (p:string) => setSel(prev=>prev.includes(p)?prev.filter(x=>x!==p):[...prev,p]);
  const perPerson = sel.length>0 && parseFloat(amount)>0 ? parseFloat(amount)/sel.length : null;
  const save = () => { const a=parseFloat(amount); if(!a||!name.trim()||sel.length===0) return; onSave({name:name.trim(),amount:a,paidBy,participants:sel}); };

  return (
    <Slide dir="up">
      <PageHeader title="Agregar gasto" subtitle={group.name} onBack={onBack} />
      <div className="mx-6 mt-6">
        <button onClick={onScan} className="w-full h-14 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-2xl flex items-center justify-center gap-3 hover:opacity-90">
          <ScanLine className="w-5 h-5" /><span className="font-medium">Escanear ticket</span><span className="text-xs opacity-75 ml-auto mr-2">OCR</span>
        </button>
      </div>
      <div className="flex items-center gap-3 px-6 my-4"><div className="flex-1 h-px bg-border" /><span className="text-xs text-muted-foreground">o ingresa manualmente</span><div className="flex-1 h-px bg-border" /></div>
      <div className="flex-1 px-6 space-y-6 overflow-auto">
        <div>
          <label className="block text-sm mb-2">Monto (S/)</label>
          <input type="number" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00" className="w-full h-14 px-4 bg-input-background rounded-xl border-2 border-transparent focus:border-primary outline-none" />
          {perPerson!==null && <p className="text-xs text-muted-foreground mt-1">S/ {perPerson.toFixed(2)} por persona</p>}
        </div>
        <div>
          <label className="block text-sm mb-2">Descripción</label>
          <input type="text" value={name} onChange={e=>setName(e.target.value)} placeholder="¿Para qué fue el gasto?" className="w-full h-14 px-4 bg-input-background rounded-xl border-2 border-transparent focus:border-primary outline-none" />
        </div>
        <div>
          <label className="block text-sm mb-2">Pagado por</label>
          <div className="grid grid-cols-2 gap-2">{group.participants.map(p=><button key={p} onClick={()=>setPaidBy(p)} className={`h-12 rounded-xl border-2 transition-colors ${paidBy===p?'bg-primary text-primary-foreground border-primary':'bg-card border-border hover:border-primary/30'}`}>{p}</button>)}</div>
        </div>
        <div>
          <label className="block text-sm mb-2">Dividir entre</label>
          <div className="grid grid-cols-2 gap-2">{group.participants.map(p=><button key={p} onClick={()=>toggle(p)} className={`h-12 rounded-xl border-2 transition-colors ${sel.includes(p)?'bg-primary text-primary-foreground border-primary':'bg-card border-border hover:border-primary/30'}`}>{p}</button>)}</div>
        </div>
      </div>
      <div className="p-4 border-t border-border">
        <button onClick={save} disabled={!amount||!name.trim()||sel.length===0} className="w-full h-14 bg-primary text-primary-foreground rounded-2xl hover:opacity-90 disabled:opacity-50">Guardar gasto</button>
      </div>
    </Slide>
  );
}

// ─── OCRScanScreen ────────────────────────────────────────────────────────────

function OCRScanScreen({ group, onBack, onConfirm }: { group:Group; onBack:()=>void; onConfirm:(e:Omit<Expense,'id'|'date'>)=>void }) {
  const [phase, setPhase] = useState<'scanning'|'processing'|'result'>('scanning');
  const [paidBy, setPaidBy] = useState('Tú');
  const [sel,    setSel]    = useState<string[]>(group.participants);
  const samples = [{ name:'Almuerzo ejecutivo',amount:85.50 },{ name:'Pizza familiar',amount:62.00 },{ name:'Cena Thai',amount:134.00 },{ name:'Café y postres',amount:47.80 }];
  const [detected] = useState(()=>samples[Math.floor(Math.random()*samples.length)]);
  const [name,   setName]   = useState('');
  const [amount, setAmount] = useState('');

  useEffect(()=>{ const t1=setTimeout(()=>setPhase('processing'),2000); const t2=setTimeout(()=>{ setName(detected.name); setAmount(detected.amount.toString()); setPhase('result'); },4000); return ()=>{ clearTimeout(t1); clearTimeout(t2); }; },[]);

  const toggle = (p:string) => setSel(prev=>prev.includes(p)?prev.filter(x=>x!==p):[...prev,p]);
  const perPerson = sel.length>0 ? parseFloat(amount)/sel.length : 0;
  const confirm = () => { const a=parseFloat(amount); if(!a||!name.trim()||sel.length===0) return; onConfirm({name:name.trim(),amount:a,paidBy,participants:sel}); };

  return (
    <Slide dir="up">
      <PageHeader title="Escanear ticket" onBack={onBack} />
      <div className="flex-1 flex flex-col overflow-auto">
        <div className="relative bg-gray-900 mx-4 mt-4 rounded-2xl overflow-hidden" style={{height:200}}>
          {phase==='scanning' && <>
            <div className="absolute inset-0 flex items-center justify-center text-white text-sm opacity-60">Apuntando a ticket...</div>
            <motion.div className="absolute left-6 right-6 h-0.5 bg-violet-400" style={{boxShadow:'0 0 8px #7c3aed'}} animate={{top:['20%','80%','20%']}} transition={{duration:2,repeat:Infinity,ease:'linear'}} />
            {[['top-4 left-4','border-t-2 border-l-2'],['top-4 right-4','border-t-2 border-r-2'],['bottom-4 left-4','border-b-2 border-l-2'],['bottom-4 right-4','border-b-2 border-r-2']].map(([pos,cls],i)=>(
              <div key={i} className={`absolute ${pos} w-6 h-6 border-violet-400 ${cls}`} />
            ))}
          </>}
          {phase==='processing' && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3"><motion.div animate={{rotate:360}} transition={{duration:1,repeat:Infinity,ease:'linear'}}><ScanLine className="w-8 h-8 text-violet-400" /></motion.div><span className="text-white text-sm">Procesando OCR...</span></div>}
          {phase==='result' && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2"><CheckCircle2 className="w-10 h-10 text-green-400" /><span className="text-white text-sm font-medium">¡Ticket detectado!</span></div>}
        </div>
        {phase!=='result' && <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm text-center px-8">{phase==='scanning'?'Mantén el ticket dentro del recuadro':'Extrayendo datos...'}</div>}
        {phase==='result' && (
          <div className="p-4 space-y-4">
            <div className="bg-violet-50 border border-violet-200 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-violet-700 text-sm font-medium mb-3"><ScanLine className="w-4 h-4" />Datos detectados por OCR</div>
              <div className="space-y-3">
                <div><label className="block text-xs text-muted-foreground mb-1">Descripción</label><input type="text" value={name} onChange={e=>setName(e.target.value)} className="w-full h-12 px-4 bg-white rounded-xl border-2 border-violet-200 focus:border-violet-400 outline-none text-sm" /></div>
                <div><label className="block text-xs text-muted-foreground mb-1">Monto (S/)</label><input type="number" value={amount} onChange={e=>setAmount(e.target.value)} className="w-full h-12 px-4 bg-white rounded-xl border-2 border-violet-200 focus:border-violet-400 outline-none text-sm" /></div>
              </div>
            </div>
            <div><label className="block text-sm mb-2">Pagado por</label><div className="grid grid-cols-2 gap-2">{group.participants.map(p=><button key={p} onClick={()=>setPaidBy(p)} className={`h-12 rounded-xl border-2 text-sm transition-colors ${paidBy===p?'bg-primary text-primary-foreground border-primary':'bg-card border-border'}`}>{p}</button>)}</div></div>
            <div>
              <label className="block text-sm mb-2">Dividir entre</label>
              <div className="grid grid-cols-2 gap-2">{group.participants.map(p=><button key={p} onClick={()=>toggle(p)} className={`h-12 rounded-xl border-2 text-sm transition-colors ${sel.includes(p)?'bg-primary text-primary-foreground border-primary':'bg-card border-border'}`}>{p}</button>)}</div>
              {sel.length>0&&parseFloat(amount)>0&&<p className="text-xs text-muted-foreground mt-2">S/ {perPerson.toFixed(2)} por persona</p>}
            </div>
          </div>
        )}
      </div>
      {phase==='result' && <div className="p-4 border-t border-border"><button onClick={confirm} disabled={!name.trim()||!amount||sel.length===0} className="w-full h-14 bg-primary text-primary-foreground rounded-2xl hover:opacity-90 disabled:opacity-50">Confirmar y guardar gasto</button></div>}
    </Slide>
  );
}

// ─── SettlementScreen ─────────────────────────────────────────────────────────

function SettlementScreen({ group, onBack, onPay, onSettleAll, onSendReminder }: {
  group:Group; onBack:()=>void; onPay:()=>void; onSettleAll:(method?:string)=>void;
  onSendReminder:(t:string,a:number)=>void;
}) {
  const balances = calculateBalances(group);
  const userDebts = balances.filter(b=>b.from==='Tú');
  const [sent, setSent] = useState<string[]>([]);

  const handleReminder = (target:string, amount:number) => { onSendReminder(target,amount); setSent(p=>[...p,target]); };

  return (
    <Slide dir="up">
      <PageHeader title="Liquidar deudas" onBack={onBack} />
      <div className="flex-1 p-6 overflow-auto">
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center flex-shrink-0"><TrendingUp className="w-4 h-4" /></div>
            <p className="text-sm text-blue-900">Pagos optimizados para saldar todas las deudas con el mínimo de transacciones.</p>
          </div>
        </div>
        {balances.length===0 && <div className="text-center text-muted-foreground py-8"><CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-green-500" /><p className="text-sm">No hay deudas pendientes.</p></div>}
        <div className="space-y-3">
          {balances.map((b,i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center"><span className="text-sm font-medium">{b.from[0]}</span></div>
                  <div><div className="font-medium">{b.from}</div><div className="text-xs text-muted-foreground">paga a {b.to}</div></div>
                </div>
                <div className="font-medium">S/ {b.amount.toFixed(2)}</div>
              </div>
              {b.from!=='Tú' && (
                <button onClick={()=>!sent.includes(b.from)&&handleReminder(b.from,b.amount)} className={`w-full h-9 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors ${sent.includes(b.from)?'bg-green-50 text-green-700 border border-green-200':'bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100'}`}>
                  <Bell className="w-3 h-3" />{sent.includes(b.from)?'✓ Recordatorio enviado (anónimo)':'Enviar recordatorio anónimo'}
                </button>
              )}
            </div>
          ))}
        </div>
        {userDebts.length>0 && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-2xl">
            <div className="text-sm text-red-900 mb-1">Tus pagos pendientes</div>
            <div className="text-lg font-medium text-red-600">S/ {userDebts.reduce((s,d)=>s+d.amount,0).toFixed(2)}</div>
          </div>
        )}
      </div>
      <div className="p-4 border-t border-border space-y-3">
        {userDebts.length>0 && <button onClick={onPay} className="w-full h-14 bg-primary text-primary-foreground rounded-2xl hover:opacity-90">Pagar ahora (Yape / Plin)</button>}
        {balances.length>0 && <button onClick={()=>onSettleAll()} className="w-full h-14 bg-green-600 text-white rounded-2xl hover:opacity-90">Marcar todo como pagado</button>}
        <button onClick={onBack} className="w-full h-12 text-sm text-muted-foreground hover:opacity-70">Volver</button>
      </div>
    </Slide>
  );
}

// ─── PaymentScreen ────────────────────────────────────────────────────────────

function PaymentScreen({ group, onBack, onComplete }: { group:Group; onBack:()=>void; onComplete:(method:string)=>void }) {
  const [method, setMethod] = useState<string|null>(null);
  const [processing, setProc] = useState(false);
  const [done, setDone] = useState(false);
  const [deepLinkMsg, setDeepLinkMsg] = useState('');

  const balances = calculateBalances(group);
  const userDebts = balances.filter(b=>b.from==='Tú');
  const total = userDebts.reduce((s,d)=>s+d.amount,0);

  const handlePay = () => { setProc(true); setTimeout(()=>{ setProc(false); setDone(true); setTimeout(()=>onComplete(method!),1200); },2000); };
  const handleDeepLink = (app:string) => { setMethod(app); setDeepLinkMsg(`Simulación: se abriría ${app} con S/ ${total.toFixed(2)} prellenado`); setTimeout(()=>setDeepLinkMsg(''),3000); };

  return (
    <Slide dir="up">
      <PageHeader title="Realizar pago" onBack={onBack} />
      <div className="flex-1 p-6 overflow-auto">
        <div className="bg-card border-2 border-primary rounded-2xl p-6 mb-6 text-center">
          <div className="text-sm text-muted-foreground mb-2">Total a pagar</div>
          <div className="text-3xl font-medium">S/ {total.toFixed(2)}</div>
        </div>
        {userDebts.map((d,i)=><div key={i} className="flex justify-between text-sm bg-muted/30 rounded-xl px-4 py-3 mb-2"><span>Pagas a <span className="font-medium">{d.to}</span></span><span className="font-medium">S/ {d.amount.toFixed(2)}</span></div>)}
        <h4 className="mt-4 mb-3">Pago rápido</h4>
        <div className="grid grid-cols-2 gap-3 mb-4">
          {['Yape','Plin'].map(app=>(
            <button key={app} onClick={()=>handleDeepLink(app)} className={`h-16 rounded-xl border-2 transition-colors flex flex-col items-center justify-center gap-1 ${method===app?'border-primary bg-primary/10':'border-primary/20 bg-primary/5 hover:bg-primary/10'}`}>
              <span className="font-bold text-primary">{app}</span><span className="text-xs text-muted-foreground">Abrir app</span>
            </button>
          ))}
        </div>
        {deepLinkMsg && <motion.p initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} className="text-xs text-center text-green-600 mb-3">{deepLinkMsg}</motion.p>}
        <h4 className="mb-3">Otros métodos</h4>
        <div className="space-y-3 mb-4">
          {['Tarjeta','Transferencia bancaria'].map(m=>(
            <button key={m} onClick={()=>setMethod(m)} disabled={processing||done} className={`w-full h-14 rounded-xl border-2 flex items-center px-4 transition-colors ${method===m?'bg-primary text-primary-foreground border-primary':'bg-card border-border hover:border-primary/30'}`}>
              <span className="font-medium">{m}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground text-center">Simulación · Yape y Plin se integrarían via deep links en producción</p>
      </div>
      <div className="p-4 border-t border-border">
        <button onClick={handlePay} disabled={!method||processing||done} className={`w-full h-14 rounded-2xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2 ${done?'bg-green-500':'bg-green-600'} text-white`}>
          {done?<><CheckCircle2 className="w-5 h-5" /><span>¡Pago confirmado!</span></>:processing?<><Clock className="w-5 h-5 animate-spin" /><span>Procesando...</span></>:<><Send className="w-5 h-5" /><span>Confirmar pago</span></>}
        </button>
      </div>
    </Slide>
  );
}

// ─── RemindersScreen ──────────────────────────────────────────────────────────

function RemindersScreen({ group, onBack, reminders, onSendReminder, onMarkPaid }: {
  group:Group; onBack:()=>void; reminders:Reminder[];
  onSendReminder:(t:string,a:number)=>void; onMarkPaid:(id:string)=>void;
}) {
  const balances = calculateBalances(group);
  const otherDebts = balances.filter(b=>b.from!=='Tú');

  return (
    <Slide dir="right">
      <PageHeader title="Recordatorios anónimos" subtitle={group.name} onBack={onBack} />
      <div className="flex-1 p-6 overflow-auto space-y-6">
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-orange-900">Los recordatorios se envían <strong>sin revelar tu nombre</strong>. El destinatario solo ve que tiene una deuda pendiente.</p>
          </div>
        </div>
        {otherDebts.length>0 && (
          <div>
            <h4 className="mb-3">Deudas pendientes de otros</h4>
            <div className="space-y-3">
              {otherDebts.map((b,i) => {
                const alreadySent = reminders.some(r=>r.targetUser===b.from&&r.status==='sent');
                return (
                  <div key={i} className="bg-card border border-border rounded-xl p-4">
                    <div className="mb-3"><div className="font-medium">{b.from}</div><div className="text-xs text-muted-foreground">debe a {b.to} · S/ {b.amount.toFixed(2)}</div></div>
                    <button onClick={()=>!alreadySent&&onSendReminder(b.from,b.amount)} className={`w-full h-10 rounded-xl text-sm flex items-center justify-center gap-2 ${alreadySent?'bg-green-50 text-green-700 border border-green-200':'bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100'}`}>
                      <Bell className="w-4 h-4" />{alreadySent?'Recordatorio enviado ✓':'Recordar (anónimo)'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {reminders.length>0 && (
          <div>
            <h4 className="mb-3">Historial</h4>
            <div className="space-y-2">
              {reminders.map(r=>(
                <div key={r.id} className="bg-card border border-border rounded-xl p-3 flex items-center justify-between">
                  <div><div className="text-sm font-medium">{r.targetUser}</div><div className="text-xs text-muted-foreground">S/ {r.amount.toFixed(2)} · {new Date(r.sentAt).toLocaleDateString('es-PE')}</div></div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${r.status==='paid'?'bg-green-100 text-green-700':'bg-orange-100 text-orange-700'}`}>{r.status==='paid'?'Pagado':'Enviado'}</span>
                    {r.status==='sent' && <button onClick={()=>onMarkPaid(r.id)} className="text-xs text-muted-foreground underline hover:opacity-70">Marcar pagado</button>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {otherDebts.length===0&&reminders.length===0 && <div className="text-center text-muted-foreground py-8"><Bell className="w-10 h-10 mx-auto mb-3 opacity-30" /><p className="text-sm">No hay deudas pendientes de otros.</p></div>}
      </div>
    </Slide>
  );
}

// ─── ProfileScreen ────────────────────────────────────────────────────────────

function ProfileScreen({ onBack, onUpgrade }: { onBack:()=>void; onUpgrade:()=>void }) {
  const { user, setUser } = useApp();
  if (!user) return null;
  return (
    <Slide dir="right">
      <PageHeader title="Mi perfil" onBack={onBack} />
      <div className="flex-1 p-6 space-y-6 overflow-auto">
        <div className="flex flex-col items-center py-4">
          <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mb-3"><span className="text-3xl font-bold text-primary-foreground">{user.name[0].toUpperCase()}</span></div>
          <h3>{user.name}</h3>
          <p className="text-sm text-muted-foreground">+51 {user.phone}</p>
          {user.plan==='familiar' && <div className="mt-2 flex items-center gap-1 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium"><Users className="w-4 h-4" />Plan Familiar</div>}
          {user.plan==='premium'  && <div className="mt-2 flex items-center gap-1 bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium"><Crown className="w-4 h-4" />Plan Premium</div>}
          {user.plan==='free'     && <div className="mt-2 text-sm text-muted-foreground bg-muted px-3 py-1 rounded-full">Plan Gratuito</div>}
        </div>
        {user.plan==='free' && (
          <div className="bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3"><Crown className="w-5 h-5 text-yellow-600" /><span className="font-semibold text-yellow-900">Mejora tu plan</span></div>
            <ul className="space-y-2 text-sm text-yellow-900 mb-4">
              {['Plan Familiar desde S/ 4.90/mes','Recordatorios ilimitados','Historial sin límite','Sin comisiones'].map(f=>(
                <li key={f} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />{f}</li>
              ))}
            </ul>
            <button onClick={onUpgrade} className="w-full h-12 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-xl font-medium hover:opacity-90">Ver planes</button>
          </div>
        )}
        <div className="space-y-2">
          {[{icon:Bell,label:'Notificaciones',sub:'Gestionar alertas'},{icon:Tag,label:'Descuentos',sub:user.plan==='free'?'Solo Familiar/Premium':'Acceso activo'},{icon:History,label:'Historial',sub:'Ver pagos anteriores'}].map(({icon:Icon,label,sub})=>(
            <div key={label} className="flex items-center justify-between p-4 bg-card border border-border rounded-xl">
              <div className="flex items-center gap-3"><Icon className="w-5 h-5 text-muted-foreground" /><div><div className="text-sm font-medium">{label}</div><div className="text-xs text-muted-foreground">{sub}</div></div></div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>
          ))}
        </div>
        <button onClick={()=>setUser(null)} className="w-full h-12 border border-red-200 text-red-600 rounded-xl flex items-center justify-center gap-2 hover:bg-red-50">
          <LogOut className="w-4 h-4" />Cerrar sesión
        </button>
      </div>
    </Slide>
  );
}

// ─── SubscriptionScreen ───────────────────────────────────────────────────────

function SubscriptionScreen({ onBack }: { onBack:()=>void }) {
  const { user, setUser } = useApp();
  const [selected, setSelected] = useState<'familiar'|'premium'>('familiar');
  const [processing, setProc] = useState(false);
  const [done, setDone] = useState(false);

  const plans = {
    familiar: {
      label:'Familiar', price:'S/ 4.90', period:'/mes', badge:'Más popular',
      color:'from-blue-500 to-blue-600',
      features:['Recordatorios ilimitados','Historial de pagos completo','Escaneo OCR ilimitado','Acceso a descuentos básicos','Sin comisión en transacciones'],
    },
    premium: {
      label:'Premium', price:'S/ 9.90', period:'/mes', badge:'Todo incluido',
      color:'from-yellow-500 to-orange-500',
      features:['Todo lo del plan Familiar','Descuentos exclusivos (hasta 30%)','Soporte prioritario','Grupos ilimitados','Estadísticas avanzadas'],
    },
  };

  const upgrade = () => {
    setProc(true);
    setTimeout(()=>{ if(user) setUser({...user, plan:selected}); setProc(false); setDone(true); },2000);
  };

  const p = plans[selected];

  return (
    <Slide dir="up">
      <PageHeader title="Planes SplitPay" onBack={onBack} />
      <div className="flex-1 p-6 overflow-auto">
        <div className="text-center mb-6">
          <p className="text-sm text-muted-foreground">Automatiza tus gastos compartidos</p>
        </div>

        {/* Plan selector */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {(['familiar','premium'] as const).map(k=>(
            <button key={k} onClick={()=>setSelected(k)} className={`p-4 rounded-2xl border-2 text-left transition-all ${selected===k?'border-primary bg-primary/5 scale-[1.02]':'border-border bg-card'}`}>
              <div className="text-xs font-semibold text-muted-foreground mb-1">{plans[k].label}</div>
              <div className="font-bold">{plans[k].price}<span className="text-xs font-normal text-muted-foreground">{plans[k].period}</span></div>
              <div className="text-xs text-primary mt-1">{plans[k].badge}</div>
            </button>
          ))}
        </div>

        {/* Features */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-6">
          <div className="font-semibold mb-3 text-sm">Plan {p.label} incluye:</div>
          <div className="space-y-2">
            {p.features.map(f=>(
              <div key={f} className="flex items-center gap-2 text-sm"><CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />{f}</div>
            ))}
          </div>
        </div>

        {/* Free plan comparison */}
        <div className="bg-muted/50 rounded-2xl p-4 mb-6 text-sm text-muted-foreground">
          <div className="font-medium text-foreground mb-2">Plan Gratuito incluye:</div>
          <div className="space-y-1">
            {['Hasta 3 grupos','5 recordatorios por mes','Escaneo OCR (3/mes)'].map(f=>(
              <div key={f} className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-muted flex-shrink-0" />{f}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border">
        {done
          ? <div className="w-full h-14 bg-green-500 text-white rounded-2xl flex items-center justify-center gap-2 font-medium"><CheckCircle2 className="w-5 h-5" />¡Bienvenido al plan {p.label}!</div>
          : <button onClick={upgrade} disabled={processing||user?.plan===selected} className={`w-full h-14 bg-gradient-to-r ${p.color} text-white rounded-2xl hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2`}>
              {processing ? <><Clock className="w-5 h-5 animate-spin" />Procesando...</> : user?.plan===selected ? `Ya tienes el plan ${p.label}` : `Suscribirme · ${p.price}${p.period}`}
            </button>
        }
        <p className="text-xs text-center text-muted-foreground mt-2">Simulación · Cobro via Culqi/Izipay en producción</p>
      </div>
    </Slide>
  );
}

// ─── DiscountsScreen ──────────────────────────────────────────────────────────

const DISCOUNTS = [
  {
    id: 1,
    name: 'Starbucks',
    category: 'Cafetería',
    benefit: '2x1 en bebidas seleccionadas',
    expires: '31 Jul',
    logo: '☕',
    partner: true,
  },
  {
    id: 2,
    name: 'Papa Johns',
    category: 'Restaurantes',
    benefit: '20% de descuento en pizzas familiares',
    expires: '15 Ago',
    logo: '🍕',
    partner: true,
  },
  {
    id: 3,
    name: 'Cineplanet',
    category: 'Entretenimiento',
    benefit: 'Entrada 2D con 30% de descuento',
    expires: '30 Jul',
    logo: '🎬',
    partner: true,
  },
  {
    id: 4,
    name: 'Plaza Vea',
    category: 'Supermercado',
    benefit: 'S/ 20 de descuento en compras mayores a S/ 150',
    expires: '10 Ago',
    logo: '🛒',
    partner: true,
  },
  {
    id: 5,
    name: 'Rappi',
    category: 'Delivery',
    benefit: 'Envío gratis en tu próximo pedido',
    expires: '25 Jul',
    logo: '🛵',
    partner: true,
  },
  {
    id: 6,
    name: 'Inkafarma',
    category: 'Salud',
    benefit: '15% de descuento en productos seleccionados',
    expires: '05 Ago',
    logo: '💊',
    partner: true,
  },
  {
    id: 7,
    name: 'Coolbox',
    category: 'Tecnología',
    benefit: '10% de descuento en accesorios',
    expires: '18 Ago',
    logo: '🎧',
    partner: true,
  },
  {
    id: 8,
    name: 'Uber',
    category: 'Movilidad',
    benefit: 'S/ 15 de descuento en tu siguiente viaje',
    expires: '12 Ago',
    logo: '🚕',
    partner: true,
  },
];

function DiscountsScreen({ onBack, onUpgrade }: { onBack:()=>void; onUpgrade:()=>void }) {
  const { user } = useApp();
  const plan = user?.plan ?? 'free';
  const canAccess = (tier:string) => tier==='free' || (tier==='familiar' && (plan==='familiar'||plan==='premium')) || (tier==='premium' && plan==='premium');

  return (
    <Slide dir="right">
      <PageHeader title="Descuentos" subtitle="Restaurantes aliados" onBack={onBack} />
      <div className="flex-1 p-4 overflow-auto">
        {plan==='free' && (
          <div className="mb-4 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-2xl">
            <div className="flex items-center gap-2 mb-2"><Crown className="w-4 h-4 text-yellow-600" /><span className="text-sm font-semibold text-yellow-900">Más descuentos con Familiar (S/ 4.90/mes)</span></div>
            <button onClick={onUpgrade} className="w-full h-10 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-xl text-sm font-medium hover:opacity-90">Ver planes</button>
          </div>
        )}
        <div className="space-y-3">
          {DISCOUNTS.map(d => {
            const locked = !canAccess(d.tier);
            return (
              <div key={d.id} className={`bg-card border rounded-2xl p-4 transition-colors ${locked?'border-border opacity-60':'border-border hover:border-primary/20'}`}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-muted rounded-xl flex items-center justify-center text-2xl flex-shrink-0">{d.logo}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><span className="font-medium text-sm truncate">{d.name}</span>{locked&&<span className="text-xs">🔒</span>}</div>
                    <div className="text-xs text-muted-foreground">{d.category}</div>
                    <div className="text-xs text-muted-foreground">Mín. {d.min} · {d.tier==='free'?'Gratis':d.tier==='familiar'?'Familiar+':'Premium'}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className={`font-bold text-sm ${locked?'text-muted-foreground':'text-green-600'}`}>{d.discount}</div>
                    {!locked && <button className="mt-1 text-xs bg-primary text-primary-foreground px-2 py-1 rounded-lg hover:opacity-90">Usar</button>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-center text-muted-foreground mt-4 pb-2">Simulación · Integración con POS en producción</p>
      </div>
    </Slide>
  );
}
