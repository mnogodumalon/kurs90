import { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Users, DoorOpen, ClipboardList, TrendingUp, Euro, CheckCircle2, Clock } from 'lucide-react';
import { LivingAppsService } from '@/services/livingAppsService';
import type { Kurse, Anmeldungen } from '@/types/app';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format, parseISO, isAfter, isBefore, startOfMonth, addMonths } from 'date-fns';
import { de } from 'date-fns/locale';

interface Stats {
  dozenten: number;
  teilnehmer: number;
  raeume: number;
  kurse: Kurse[];
  anmeldungen: Anmeldungen[];
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  accent = false,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-xl p-5 shadow-card border border-border flex flex-col gap-3 transition-smooth hover:shadow-md ${
        accent ? 'gradient-hero' : 'bg-card'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className={`text-xs font-semibold uppercase tracking-widest ${accent ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
          {label}
        </span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent ? 'bg-primary-foreground/15' : 'bg-primary/10'}`}>
          <Icon size={15} className={accent ? 'text-primary-foreground' : 'text-primary'} />
        </div>
      </div>
      <div>
        <p className={`text-3xl font-bold tracking-tight ${accent ? 'text-primary-foreground' : 'text-foreground'}`}>{value}</p>
        {sub && <p className={`text-xs mt-0.5 ${accent ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{sub}</p>}
      </div>
    </div>
  );
}

function RecentKurse({ kurse }: { kurse: Kurse[] }) {
  const today = new Date();
  const upcoming = kurse
    .filter(k => k.fields.startdatum && isAfter(parseISO(k.fields.startdatum), today))
    .sort((a, b) => (a.fields.startdatum ?? '').localeCompare(b.fields.startdatum ?? ''))
    .slice(0, 5);

  return (
    <div className="bg-card rounded-xl shadow-card border border-border p-5">
      <div className="flex items-center gap-2 mb-4">
        <Clock size={16} className="text-primary" />
        <h3 className="font-semibold text-sm">Bevorstehende Kurse</h3>
      </div>
      {upcoming.length === 0 ? (
        <p className="text-muted-foreground text-sm py-4 text-center">Keine bevorstehenden Kurse</p>
      ) : (
        <div className="space-y-2">
          {upcoming.map(k => (
            <div key={k.record_id} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
              <div>
                <p className="text-sm font-medium">{k.fields.titel}</p>
                <p className="text-xs text-muted-foreground">
                  {k.fields.startdatum ? format(parseISO(k.fields.startdatum), 'dd. MMMM yyyy', { locale: de }) : '—'}
                </p>
              </div>
              {k.fields.preis != null && (
                <span className="text-xs font-mono font-medium bg-primary/10 text-primary px-2 py-0.5 rounded-md">
                  {k.fields.preis.toFixed(2)} €
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AnmeldungenChart({ anmeldungen }: { anmeldungen: Anmeldungen[] }) {
  const today = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = addMonths(startOfMonth(today), i - 5);
    return { label: format(d, 'MMM', { locale: de }), start: d, end: addMonths(d, 1) };
  });

  const data = months.map(m => ({
    name: m.label,
    gesamt: anmeldungen.filter(a => {
      if (!a.fields.anmeldedatum) return false;
      const d = parseISO(a.fields.anmeldedatum);
      return !isBefore(d, m.start) && isBefore(d, m.end);
    }).length,
  }));

  return (
    <div className="bg-card rounded-xl shadow-card border border-border p-5">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp size={16} className="text-primary" />
        <h3 className="font-semibold text-sm">Anmeldungen (letzte 6 Monate)</h3>
      </div>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} barSize={28}>
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'oklch(0.52 0.02 265)' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: 'oklch(0.52 0.02 265)' }} axisLine={false} tickLine={false} allowDecimals={false} width={24} />
          <Tooltip
            contentStyle={{ background: 'white', border: '1px solid oklch(0.89 0.01 260)', borderRadius: '8px', fontSize: 12 }}
            cursor={{ fill: 'oklch(0.42 0.18 265)', opacity: 0.06 }}
          />
          <Bar dataKey="gesamt" name="Anmeldungen" radius={[4, 4, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill="oklch(0.42 0.18 265)"
                opacity={i === data.length - 1 ? 1 : 0.45} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function DashboardOverview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      LivingAppsService.getDozenten(),
      LivingAppsService.getTeilnehmer(),
      LivingAppsService.getRaeume(),
      LivingAppsService.getKurse(),
      LivingAppsService.getAnmeldungen(),
    ]).then(([dozenten, teilnehmer, raeume, kurse, anmeldungen]) => {
      setStats({ dozenten: dozenten.length, teilnehmer: teilnehmer.length, raeume: raeume.length, kurse, anmeldungen });
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const bezahlt = stats?.anmeldungen.filter(a => a.fields.bezahlt).length ?? 0;
  const offen = (stats?.anmeldungen.length ?? 0) - bezahlt;
  const umsatz = stats?.kurse.reduce((sum, k) => {
    const anmCount = stats.anmeldungen.filter(a => a.fields.kurs?.includes(k.record_id)).length;
    return sum + (k.fields.preis ?? 0) * anmCount;
  }, 0) ?? 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero banner */}
      <div className="gradient-hero rounded-2xl p-8 shadow-hero">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-primary-foreground/70 text-sm font-medium uppercase tracking-widest mb-1">Willkommen zurück</p>
            <h1 className="text-3xl font-bold tracking-tight text-primary-foreground">KursVerwaltung</h1>
            <p className="mt-1.5 text-primary-foreground/70 text-sm max-w-md">
              Alle Kurse, Dozenten, Teilnehmer und Anmeldungen auf einen Blick.
            </p>
          </div>
          <div className="hidden md:flex gap-6 text-right">
            <div>
              <p className="text-2xl font-bold text-primary-foreground">{stats?.kurse.length ?? 0}</p>
              <p className="text-primary-foreground/60 text-xs mt-0.5">Aktive Kurse</p>
            </div>
            <div className="w-px bg-primary-foreground/20" />
            <div>
              <p className="text-2xl font-bold text-primary-foreground">{stats?.anmeldungen.length ?? 0}</p>
              <p className="text-primary-foreground/60 text-xs mt-0.5">Anmeldungen</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard icon={GraduationCap} label="Dozenten" value={stats?.dozenten ?? 0} sub="im System" />
        <KpiCard icon={Users} label="Teilnehmer" value={stats?.teilnehmer ?? 0} sub="registriert" />
        <KpiCard icon={DoorOpen} label="Räume" value={stats?.raeume ?? 0} sub="verfügbar" />
        <KpiCard icon={BookOpen} label="Kurse" value={stats?.kurse.length ?? 0} sub="gesamt" />
        <KpiCard icon={ClipboardList} label="Anmeldungen" value={stats?.anmeldungen.length ?? 0} sub="gesamt" accent />
      </div>

      {/* Payment + revenue row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card rounded-xl shadow-card border border-border p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Euro size={15} className="text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Gesamtumsatz</span>
          </div>
          <p className="text-3xl font-bold tracking-tight font-mono">
            {umsatz.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}
          </p>
          <p className="text-xs text-muted-foreground">Aus allen bezahlten Anmeldungen</p>
        </div>
        <div className="bg-card rounded-xl shadow-card border border-border p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-green-600" />
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Bezahlt</span>
          </div>
          <p className="text-3xl font-bold tracking-tight">{bezahlt}</p>
          <div className="w-full bg-muted rounded-full h-1.5">
            <div
              className="h-1.5 rounded-full bg-green-500 transition-smooth"
              style={{ width: stats?.anmeldungen.length ? `${(bezahlt / stats.anmeldungen.length) * 100}%` : '0%' }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {stats?.anmeldungen.length
              ? `${Math.round((bezahlt / stats.anmeldungen.length) * 100)}% aller Anmeldungen`
              : 'Keine Anmeldungen'}
          </p>
        </div>
        <div className="bg-card rounded-xl shadow-card border border-border p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Clock size={15} className="text-amber-500" />
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Offen / Unbezahlt</span>
          </div>
          <p className="text-3xl font-bold tracking-tight">{offen}</p>
          <p className="text-xs text-muted-foreground">Zahlungen ausstehend</p>
        </div>
      </div>

      {/* Charts + upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AnmeldungenChart anmeldungen={stats?.anmeldungen ?? []} />
        <RecentKurse kurse={stats?.kurse ?? []} />
      </div>
    </div>
  );
}
