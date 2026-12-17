import React from "react";
import { useState, useEffect } from "react";
import { Card, Metric, Text, Flex, BadgeDelta, ProgressBar, BarChart, DonutChart } from "@tremor/react";
import "./index.css";
import { inferVehicleColor, PRIORITY_COLORS, VEHICLE_COLORS } from "./projectColors";

const COLORS = {
  bg: "#0b0d10",
  surface: "#14171c",
  border: "#262b33",
  accent: "#e8c547",
  accentDim: "#c9a832",
  text: "#f0ede6",
  muted: "#8a8f99",
  danger: "#e05252",
  success: "#52c085",
  info: "#5299e0",
};

const STATUS_CONFIG = {
  "en-curso": { label: "En curso", color: COLORS.info },
  "pendiente": { label: "Pendiente", color: COLORS.muted },
  "bloqueado": { label: "Bloqueado", color: COLORS.danger },
  "completado": { label: "Completado", color: COLORS.success },
};

const PRIORITY_CONFIG = {
  alta: { label: "Alta", color: COLORS.danger },
  media: { label: "Media", color: COLORS.accent },
  baja: { label: "Baja", color: COLORS.muted },
};

function formatDate(d) {
  if (!d) return "—";
  const date = new Date(d + "T00:00:00");
  return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
}

function daysUntil(d) {
  if (!d) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d + "T00:00:00");
  return Math.ceil((target - today) / 86400000);
}

function DeadlineBadge({ date, extended, showDate }) {
  const days = daysUntil(date);
  if (days === null) return null;
  const dateStr = formatDate(date);
  if (extended && days <= 0) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
        {showDate && <span style={{ fontSize: 10, color: "#f97316", fontWeight: 600 }}>{dateStr}</span>}
        <span style={{
          fontSize: 10, fontWeight: 700, letterSpacing: 1,
          color: "#f97316", border: "1px solid #f97316", borderRadius: 3,
          padding: "1px 5px", textTransform: "uppercase"
        }}>↗ Alargada</span>
      </span>
    );
  }
  let color = COLORS.success;
  if (days <= 0) color = COLORS.danger;
  else if (days <= 2) color = COLORS.danger;
  else if (days <= 5) color = COLORS.accent;
  const label = days < 0 ? `Hace ${Math.abs(days)}d` : days === 0 ? "Hoy" : `${days}d`;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      {showDate && <span style={{ fontSize: 10, color, fontWeight: 600 }}>{dateStr}</span>}
      <span style={{
        fontSize: 10, fontWeight: 700, letterSpacing: 1,
        color, border: `1px solid ${color}`, borderRadius: 3,
        padding: "1px 5px", textTransform: "uppercase"
      }}>{label}</span>
    </span>
  );
}

function Tag({ label, color }) {
  return (
    <span style={{
      fontSize: 10, fontWeight: 600, letterSpacing: 0.8,
      color, background: color + "18", borderRadius: 3,
      padding: "2px 7px", textTransform: "uppercase"
    }}>{label}</span>
  );
}

function Modal({ onClose, children }) {
  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: COLORS.surface, border: `1px solid ${COLORS.border}`,
        borderRadius: 8, padding: 28, width: 480, maxWidth: "95vw",
        maxHeight: "90vh", overflowY: "auto"
      }}>
        {children}
      </div>
    </div>
  );
}

function Input({ label, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <div style={{ fontSize: 11, color: COLORS.muted, marginBottom: 5, letterSpacing: 1, textTransform: "uppercase" }}>{label}</div>}
      <input {...props} style={{
        width: "100%", background: COLORS.bg, border: `1px solid ${COLORS.border}`,
        borderRadius: 5, color: COLORS.text, padding: "8px 10px", fontSize: 13,
        outline: "none", boxSizing: "border-box", fontFamily: "inherit",
        ...props.style
      }} />
    </div>
  );
}

function Select({ label, children, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <div style={{ fontSize: 11, color: COLORS.muted, marginBottom: 5, letterSpacing: 1, textTransform: "uppercase" }}>{label}</div>}
      <select {...props} style={{
        width: "100%", background: COLORS.bg, border: `1px solid ${COLORS.border}`,
        borderRadius: 5, color: COLORS.text, padding: "8px 10px", fontSize: 13,
        outline: "none", boxSizing: "border-box", fontFamily: "inherit",
        ...props.style
      }}>{children}</select>
    </div>
  );
}

function Btn({ children, variant = "primary", ...props }) {
  const base = {
    border: "none", borderRadius: 5, padding: "9px 18px",
    fontSize: 12, fontWeight: 700, letterSpacing: 1, cursor: "pointer",
    textTransform: "uppercase", fontFamily: "inherit", transition: "opacity .15s"
  };
  const styles = {
    primary: { background: COLORS.accent, color: "#000" },
    ghost: { background: "transparent", color: COLORS.muted, border: `1px solid ${COLORS.border}` },
    danger: { background: COLORS.danger + "22", color: COLORS.danger, border: `1px solid ${COLORS.danger}44` },
  };
  return <button {...props} style={{ ...base, ...styles[variant], ...props.style }}>{children}</button>;
}

// ─── Task Form ─────────────────────────────────────────────────────────────

function TaskForm({ members, initial, onSave, onCancel, onDelete }) {
  const [form, setForm] = useState(initial || {
    title: "", person: members[0] || "", status: "pendiente",
    priority: "media", deadline: "", notes: ""
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div>
      <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: COLORS.accent, letterSpacing: 2, marginBottom: 18, textTransform: "uppercase" }}>
        {initial ? "Editar tarea" : "Nueva tarea"}
      </div>
      <Input label="Tarea" value={form.title} onChange={e => set("title", e.target.value)} placeholder="Descripción de la tarea..." />
      <Select label="Persona" value={form.person} onChange={e => set("person", e.target.value)}>
        {!form.person && <option value="">— Sin asignar, elige a alguien —</option>}
        {members.map(m => <option key={m} value={m}>{m}</option>)}
      </Select>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Select label="Estado" value={form.status} onChange={e => set("status", e.target.value)}>
          {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
        <Select label="Prioridad" value={form.priority} onChange={e => set("priority", e.target.value)}>
          {Object.entries(PRIORITY_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
      </div>
      <Input label="Deadline" type="date" value={form.deadline} onChange={e => set("deadline", e.target.value)} />
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 11, color: COLORS.muted, marginBottom: 5, letterSpacing: 1, textTransform: "uppercase" }}>Notas</div>
        <textarea value={form.notes} onChange={e => set("notes", e.target.value)}
          rows={3} placeholder="Contexto adicional..."
          style={{ width: "100%", background: COLORS.bg, border: `1px solid ${COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "8px 10px", fontSize: 13, outline: "none", boxSizing: "border-box", fontFamily: "inherit", resize: "vertical" }} />
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "space-between" }}>
        {onDelete ? (
          <Btn variant="danger" onClick={() => { if (window.confirm("¿Eliminar esta tarea? No se puede deshacer.")) onDelete(); }}>Eliminar</Btn>
        ) : <span />}
        <div style={{ display: "flex", gap: 10 }}>
          <Btn variant="ghost" onClick={onCancel}>Cancelar</Btn>
          <Btn onClick={() => form.title && form.person && onSave(form)}>Guardar</Btn>
        </div>
      </div>
    </div>
  );
}


// ─── Member Form ────────────────────────────────────────────────────────────

function MemberForm({ onSave, onCancel }) {
  const [name, setName] = useState("");
  return (
    <div>
      <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: COLORS.accent, letterSpacing: 2, marginBottom: 18, textTransform: "uppercase" }}>Añadir persona al equipo</div>
      <Input label="Nombre" value={name} onChange={e => setName(e.target.value)} placeholder="Nombre del miembro..." />
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Btn variant="ghost" onClick={onCancel}>Cancelar</Btn>
        <Btn onClick={() => name.trim() && onSave(name.trim())}>Añadir</Btn>
      </div>
    </div>
  );
}

// ─── Main App ───────────────────────────────────────────────────────────────

export default function TeamHub() {
  const [loaded, setLoaded] = useState(false);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [meetingNotes, setMeetingNotes] = useState({});
  const [modal, setModal] = useState(null); // "addTask" | "editTask" | "addMember"
  const [editTarget, setEditTarget] = useState(null);
  const [filterPerson, setFilterPerson] = useState("todos");
  const [filterStatus, setFilterStatus] = useState("todos");
  const [filterVehicle, setFilterVehicle] = useState("todos");
  // Filtro rápido de "vencidas": no es un status real (se calcula por deadline), así que
  // vive aparte de filterStatus. Se activa desde las tarjetas de KPIs/Hoy.
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [activeTab, setActiveTab] = useState("hoy");
  const [proposals, setProposals] = useState([]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const [search, setSearch] = useState("");
  const [activeGanttMonth, setActiveGanttMonth] = useState(new Date().toISOString().slice(0, 7));
  const [expandedMember, setExpandedMember] = useState(null);
  const [duplicatesFound, setDuplicatesFound] = useState([]);
  const [pendingDuplicates, setPendingDuplicates] = useState([]);
  const [ganttViewMode, setGanttViewMode] = useState("timeline");
  const [quickNoteTaskId, setQuickNoteTaskId] = useState(null);
  // Tareas con historiales largos (muchas actualizaciones) se expanden a demanda:
  // por defecto solo se ven las últimas 3 entradas, para no alargar la tarjeta.
  const [expandedHistory, setExpandedHistory] = useState({});
  const [quickNoteText, setQuickNoteText] = useState("");
  const [noteTask, setNoteTask] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteType, setNoteType] = useState("nota");
  const [meetingPoints, setMeetingPoints] = useState("");
  const [noteSaved, setNoteSaved] = useState(false); // "timeline" | "week"
  const [ganttFilterStart, setGanttFilterStart] = useState("");
  const [ganttFilterEnd, setGanttFilterEnd] = useState("");
  const [ganttSelectedWeek, setGanttSelectedWeek] = useState("");

  function exportGantt() {
    const today = new Date();
    const dateStr = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const todayExport = new Date().toISOString().slice(0, 10);
    const withDeadline = tasks
      .filter(t => {
        if (!t.deadline) return false;
        if (t.status === "completado") return t.deadline < todayExport;
        return true;
      })
      .sort((a, b) => a.deadline.localeCompare(b.deadline));

    const byPerson = {};
    withDeadline.forEach(t => {
      if (!byPerson[t.person]) byPerson[t.person] = [];
      byPerson[t.person].push(t);
    });

    const getStatusColor = (status) => ({
      "en-curso": "#3b82f6", "pendiente": "#64748b",
      "bloqueado": "#ef4444", "completado": "#22c55e"
    }[status] || "#64748b");

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Gantt MHE — ${dateStr}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8f9fa; color: #1a1a2e; }
  .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); color: white; padding: 32px 48px; }
  .header h1 { font-size: 24px; font-weight: 700; }
  .header .subtitle { font-size: 12px; color: #94a3b8; margin-top: 4px; }
  .content { padding: 24px 48px; }
  .person-section { margin-bottom: 28px; }
  .person-name { font-size: 13px; font-weight: 700; color: #1a1a2e; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 2px solid #e8c547; }
  .task-row { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
  .task-label { width: 280px; flex-shrink: 0; font-size: 11px; color: #475569; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bar-container { flex: 1; height: 20px; background: #f1f5f9; border-radius: 4px; position: relative; overflow: hidden; }
  .bar { height: 100%; border-radius: 4px; position: absolute; display: flex; align-items: center; padding: 0 6px; }
  .bar-label { font-size: 9px; font-weight: 700; color: white; white-space: nowrap; overflow: hidden; }
  .date-label { width: 60px; flex-shrink: 0; font-size: 10px; color: #64748b; text-align: right; }
  .extended-badge { font-size: 9px; color: #f97316; font-weight: 700; }
  .footer { background: #1a1a2e; color: #64748b; padding: 16px 48px; font-size: 11px; display: flex; justify-content: space-between; margin-top: 24px; }
  @media print { body { background: white; } }
</style>
</head>
<body>
<div class="header">
  <h1>Gantt — Material Handling Engineering</h1>
  <div class="subtitle">${dateStr} · Ebro Factory · ${withDeadline.length} tareas activas con deadline</div>
</div>
<div class="content">
${Object.entries(byPerson).map(([person, pTasks]) => {
  const minD = new Date(Math.min(...pTasks.map(t => new Date(t.deadline))));
  const maxD = new Date(Math.max(...pTasks.map(t => new Date(t.deadline))));
  const range = Math.max(1, (maxD - minD) / 86400000);
  return `<div class="person-section">
    <div class="person-name">${person}</div>
    ${pTasks.map(t => {
      const start = t.createdAt ? new Date(t.createdAt) : new Date(minD);
      const end = new Date(t.deadline);
      const totalRange = Math.max(1, (maxD - new Date(Math.min(...pTasks.map(t2 => new Date(t2.createdAt || t2.deadline))))) / 86400000);
      const startOffset = Math.max(0, (start - new Date(Math.min(...pTasks.map(t2 => new Date(t2.createdAt || t2.deadline))))) / 86400000);
      const width = Math.max(2, (end - start) / 86400000);
      const leftPct = (startOffset / totalRange) * 100;
      const widthPct = Math.min(100 - leftPct, (width / totalRange) * 100);
      const color = getStatusColor(t.status);
      const days = Math.ceil((end - new Date()) / 86400000);
      const daysLabel = days < 0 ? `Hace ${Math.abs(days)}d` : days === 0 ? "Hoy" : `${days}d`;
      const dateLabel = end.toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
      return `<div class="task-row">
        <div class="task-label" title="${t.title}">${t.title}</div>
        <div class="bar-container">
          <div class="bar" style="left:${leftPct}%;width:${widthPct}%;background:${color}88;border:1px solid ${color}">
            <div class="bar-label">${t.title.slice(0,30)}</div>
          </div>
        </div>
        <div class="date-label">
          ${dateLabel}<br>
          <span style="color:${days <= 0 ? '#ef4444' : days <= 5 ? '#eab308' : '#22c55e'};font-weight:700;font-size:9px">${daysLabel}</span>
          ${t.extended ? '<br><span class="extended-badge">↗ Alargada</span>' : ''}
        </div>
      </div>`;
    }).join('')}
  </div>`;
}).join('')}
</div>
<div class="footer">
  <span>Team Hub · MHE · Ebro Factory</span>
  <span>Generado el ${new Date().toLocaleString("es-ES")}</span>
</div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Gantt-MHE-${todayKey}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportKPIReport() {
    const today = new Date();
    today.setHours(0,0,0,0);
    const dateStr = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

    const memberStats = members.map(m => {
      const mtasks = tasks.filter(t => t.person === m);
      const active = mtasks.filter(t => t.status !== "completado");
      const completed = mtasks.filter(t => t.status === "completado");
      const blocked = mtasks.filter(t => t.status === "bloqueado");
      const overdue = active.filter(t => t.deadline && new Date(t.deadline + "T00:00:00") < today);
      const total = mtasks.length;
      const completionRate = total > 0 ? Math.round((completed.length / total) * 100) : 0;
      const completedWithDates = completed.filter(t => t.createdAt && t.history && t.history.length > 0);
      const avgDays = completedWithDates.length > 0
        ? Math.round(completedWithDates.reduce((acc, t) => {
            const created = new Date(t.createdAt + "T00:00:00");
            const lastHistory = new Date(t.history[t.history.length-1].date + "T00:00:00");
            return acc + Math.max(0, (lastHistory - created) / 86400000);
          }, 0) / completedWithDates.length)
        : null;
      const workload = active.reduce((acc, t) => acc + ({ alta: 3, media: 2, baja: 1 }[t.priority] || 1), 0);
      const urgentTasks = active.filter(t => { const d = daysUntil(t.deadline); return d !== null && d <= 3; });
      return { m, active: active.length, completed: completed.length, blocked: blocked.length, overdue: overdue.length, total, completionRate, avgDays, workload, urgentTasks, activeTasks: active };
    }).filter(s => s.total > 0).sort((a, b) => b.workload - a.workload);

    const totalActive = tasks.filter(t => t.status !== "completado").length;
    const totalCompleted = tasks.filter(t => t.status === "completado").length;
    const totalBlocked = tasks.filter(t => t.status === "bloqueado").length;
    const totalOverdue = tasks.filter(t => t.deadline && t.status !== "completado" && new Date(t.deadline + "T00:00:00") < today).length;
    const globalRate = tasks.length > 0 ? Math.round((totalCompleted / tasks.length) * 100) : 0;
    const maxWorkload = Math.max(...memberStats.map(s => s.workload), 1);

    const getColor = (rate) => rate >= 70 ? "#22c55e" : rate >= 40 ? "#eab308" : "#ef4444";
    const getWorkloadColor = (w, max) => {
      const pct = w / max;
      return pct > 0.7 ? "#ef4444" : pct > 0.4 ? "#eab308" : "#22c55e";
    };

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Reporte KPI Equipo MHE — ${dateStr}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8f9fa; color: #1a1a2e; }
  .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); color: white; padding: 40px 48px; }
  .header-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
  .header h1 { font-size: 28px; font-weight: 700; letter-spacing: -0.5px; }
  .header .subtitle { font-size: 13px; color: #94a3b8; margin-top: 4px; }
  .header .date { font-size: 12px; color: #e8c547; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; }
  .summary { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0; background: white; border-bottom: 3px solid #e8c547; }
  .summary-card { padding: 24px 20px; text-align: center; border-right: 1px solid #f1f5f9; }
  .summary-card:last-child { border-right: none; }
  .summary-card .value { font-size: 36px; font-weight: 800; line-height: 1; margin-bottom: 6px; }
  .summary-card .label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; }
  .content { padding: 32px 48px; }
  .section-title { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 2px; font-weight: 700; margin-bottom: 20px; padding-bottom: 8px; border-bottom: 2px solid #f1f5f9; }
  .person-card { background: white; border-radius: 12px; padding: 24px 28px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); border-left: 4px solid #e8c547; page-break-inside: avoid; }
  .person-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
  .person-name { font-size: 18px; font-weight: 700; color: #1a1a2e; }
  .person-total { font-size: 12px; color: #64748b; margin-top: 3px; }
  .completion-rate { text-align: right; }
  .completion-rate .rate { font-size: 32px; font-weight: 800; line-height: 1; }
  .completion-rate .rate-label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; }
  .progress-bar { height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; margin-bottom: 16px; }
  .progress-fill { height: 100%; border-radius: 4px; transition: width 0.3s; }
  .stats-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 16px; }
  .stat-item { text-align: center; padding: 10px; background: #f8f9fa; border-radius: 8px; }
  .stat-value { font-size: 20px; font-weight: 700; line-height: 1; margin-bottom: 4px; }
  .stat-label { font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
  .workload-row { display: flex; align-items: center; gap: 12px; }
  .workload-label { font-size: 11px; color: #64748b; width: 80px; flex-shrink: 0; }
  .workload-bar { flex: 1; height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
  .workload-fill { height: 100%; border-radius: 3px; }
  .workload-value { font-size: 11px; color: #64748b; width: 24px; text-align: right; }
  .urgent-section { margin-top: 12px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
  .urgent-title { font-size: 10px; color: #ef4444; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; margin-bottom: 6px; }
  .urgent-task { font-size: 12px; color: #475569; padding: 4px 0; border-bottom: 1px solid #f8f9fa; display: flex; justify-content: space-between; }
  .urgent-deadline { font-size: 11px; color: #ef4444; font-weight: 600; }
  .footer { background: #1a1a2e; color: #64748b; padding: 20px 48px; font-size: 11px; display: flex; justify-content: space-between; margin-top: 32px; }
  @media print { body { background: white; } .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
<div class="header">
  <div class="header-top">
    <div>
      <h1>Material Handling Engineering</h1>
      <div class="subtitle">Reporte de KPIs del Equipo · ${dateStr}</div>
    </div>
    <div class="date">Ebro Factory</div>
  </div>
</div>

<div class="summary">
  <div class="summary-card"><div class="value" style="color:#1a1a2e">${tasks.length}</div><div class="label">Total Tareas</div></div>
  <div class="summary-card"><div class="value" style="color:#3b82f6">${totalActive}</div><div class="label">Activas</div></div>
  <div class="summary-card"><div class="value" style="color:#22c55e">${totalCompleted}</div><div class="label">Completadas</div></div>
  <div class="summary-card"><div class="value" style="color:#ef4444">${totalBlocked}</div><div class="label">Bloqueadas</div></div>
  <div class="summary-card"><div class="value" style="color:${getColor(globalRate)}">${globalRate}%</div><div class="label">Tasa Global</div></div>
</div>

<div class="content">
  <div class="section-title">Rendimiento por persona</div>
  ${memberStats.map(s => `
  <div class="person-card">
    <div class="person-header">
      <div>
        <div class="person-name">${s.m}</div>
        <div class="person-total">${s.total} tareas totales</div>
      </div>
      <div class="completion-rate">
        <div class="rate" style="color:${getColor(s.completionRate)}">${s.completionRate}%</div>
        <div class="rate-label">Completado</div>
      </div>
    </div>
    <div class="progress-bar">
      <div class="progress-fill" style="width:${s.completionRate}%;background:${getColor(s.completionRate)}"></div>
    </div>
    <div class="stats-grid">
      <div class="stat-item"><div class="stat-value" style="color:#3b82f6">${s.active}</div><div class="stat-label">Activas</div></div>
      <div class="stat-item"><div class="stat-value" style="color:#22c55e">${s.completed}</div><div class="stat-label">Completadas</div></div>
      <div class="stat-item"><div class="stat-value" style="color:${s.blocked > 0 ? '#ef4444' : '#94a3b8'}">${s.blocked}</div><div class="stat-label">Bloqueadas</div></div>
      <div class="stat-item"><div class="stat-value" style="color:${s.overdue > 0 ? '#ef4444' : '#94a3b8'}">${s.overdue}</div><div class="stat-label">Vencidas</div></div>
      <div class="stat-item"><div class="stat-value" style="color:#e8c547">${s.avgDays !== null ? s.avgDays + 'd' : '—'}</div><div class="stat-label">Media cierre</div></div>
    </div>
    <div class="workload-row">
      <div class="workload-label">Carga trabajo</div>
      <div class="workload-bar"><div class="workload-fill" style="width:${(s.workload/maxWorkload)*100}%;background:${getWorkloadColor(s.workload, maxWorkload)}"></div></div>
      <div class="workload-value">${s.workload}</div>
    </div>
    ${s.urgentTasks.length > 0 ? `
    <div class="urgent-section">
      <div class="urgent-title">⚠️ Tareas urgentes (≤3 días)</div>
      ${s.urgentTasks.map(t => `<div class="urgent-task"><span>${t.title.length > 60 ? t.title.slice(0,60)+'…' : t.title}</span><span class="urgent-deadline">${formatDate(t.deadline)}</span></div>`).join('')}
    </div>` : ''}
  </div>`).join('')}
</div>

<div class="footer">
  <span>Team Hub · Material Handling Engineering · Ebro Factory</span>
  <span>Generado el ${new Date().toLocaleString("es-ES")}</span>
</div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `KPI-MHE-${todayKey}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportToExcel() {
    const today = new Date().toLocaleDateString("es-ES");
    const headers = ["PERSONA","TAREA","ESTADO","PRIORIDAD","DEADLINE","DÍAS RESTANTES","FECHA CREACIÓN","NOTAS","HISTORIAL"];
    const rows = tasks
      .sort((a,b) => {
        const da = a.deadline ? new Date(a.deadline).getTime() : 99999999999;
        const db = b.deadline ? new Date(b.deadline).getTime() : 99999999999;
        return da - db;
      })
      .map(t => {
        const days = t.deadline ? daysUntil(t.deadline) : "";
        const history = (t.history||[]).map(h => `${h.date}: ${h.comment}`).join(" | ");
        return [
          t.person,
          t.title,
          STATUS_CONFIG[t.status]?.label || t.status,
          PRIORITY_CONFIG[t.priority]?.label || t.priority,
          t.deadline ? new Date(t.deadline + "T00:00:00").toLocaleDateString("es-ES") : "Sin fecha",
          days !== "" ? (days < 0 ? `Vencida hace ${Math.abs(days)}d` : days === 0 ? "HOY" : `${days} días`) : "",
          t.createdAt ? new Date(t.createdAt + "T00:00:00").toLocaleDateString("es-ES") : "",
          t.notes || "",
          history
        ];
      });
    const csvContent = [headers, ...rows]
      .map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(";"))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `team-hub-${todayKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Initial data
  const INITIAL_MEMBERS = ["Carlos Garces","Javier Rey","Christian Chavez","Román Torres","Juanjo Lozano","Alberto Bonilla","Francisco Nin","Albert Mellado","Jaume Guasch","Nacho (Kaizen)","Adriana Murillo"];
  const INITIAL_TASKS = [
    {id:1,person:"Carlos Garces",title:"Pedir oferta a Mecalux para proyecto estanterías/GBracks",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:2,person:"Carlos Garces",title:"Identificar piezas críticas de Miguel (correo GAE) - evaluar impacto headcount y proceso",priority:"alta",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:3,person:"Carlos Garces",title:"Revisar con Kaizen los pedidos abiertos",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:4,person:"Carlos Garces",title:"Mirar con María Dolores el está y pasa del S400 e intentar alargar la introducción",priority:"media",status:"pendiente",deadline:"",notes:"María Dolores es del equipo GAE",createdAt:"2026-05-20"},
    {id:5,person:"Carlos Garces",title:"Oferta ingeniería centrales carros Bitec - en espera de OK de Sabián",priority:"baja",status:"bloqueado",deadline:"",notes:"Sabián (manager) indicó que esperase para sacar la oferta",createdAt:"2026-05-20"},
    {id:6,person:"Javier Rey",title:"Perseguir a Tintore para fecha introducción instrumental panel / cockpit module",priority:"alta",status:"en-curso",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:7,person:"Javier Rey",title:"Coordinar entrega manipulador de asientos - semana 22",priority:"alta",status:"en-curso",deadline:"2026-05-25",notes:"Román Torres tiene tarea paralela de Real Decreto 1215 vinculada a esta entrega",createdAt:"2026-05-20"},
    {id:8,person:"Javier Rey",title:"Analizar contramedida contenedores ejes delantero y trasero para retirar soportes",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:9,person:"Javier Rey",title:"Estudio S700 - seguimiento hitos del Gantt",priority:"alta",status:"en-curso",deadline:"",notes:"Hitos incluidos en el Gantt",createdAt:"2026-05-20"},
    {id:10,person:"Javier Rey",title:"Enviar a Román Torres detalle de kittens para alcance oferta Pikto Light",priority:"alta",status:"pendiente",deadline:"",notes:"Román Torres está esperando este detalle para cerrar oferta con Alexis de Pictulite",createdAt:"2026-05-20"},
    {id:11,person:"Javier Rey",title:"Revisar link T-System para generar recetas faltantes de kittens y ajustar picture lights",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:12,person:"Javier Rey",title:"Ajustar en LES errores de información generados en el template",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:13,person:"Javier Rey",title:"Ver denuncia contenedores de paliers y dar contramedida",priority:"alta",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:14,person:"Román Torres",title:"Real Decreto 1215 - pescante asientos e instrumental panel",priority:"alta",status:"en-curso",deadline:"2026-05-25",notes:"En paralelo con entrega manipulador de asientos semana 22 (Javier Rey)",createdAt:"2026-05-20"},
    {id:15,person:"Román Torres",title:"Recibir y pedir ofertas retornables de batería",priority:"alta",status:"en-curso",deadline:"",notes:"Pendiente desde 20/04",createdAt:"2026-05-20"},
    {id:16,person:"Román Torres",title:"Proyecto ADO barrera entrada calle E",priority:"media",status:"en-curso",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:17,person:"Román Torres",title:"Indicar en proyecto ADO que camiones a marquesina K y E no necesitan dar vuelta por planta",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:18,person:"Román Torres",title:"Pikto Light - sacar PR y detallar oferta final con Alexis de Pictulite",priority:"media",status:"en-curso",deadline:"",notes:"Esperando detalle kittens de Javier Rey para cerrar alcance real",createdAt:"2026-05-20"},
    {id:19,person:"Román Torres",title:"Plan para pintar marquesina K junto con Kaizen",priority:"baja",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:20,person:"Román Torres",title:"Pasar documentación a I9S para Real Decreto 1215 y coordinar 1215 del devaling",priority:"alta",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:21,person:"Román Torres",title:"Perseguir proyecto medios para Kaizen y proveedores externos",priority:"media",status:"en-curso",deadline:"",notes:"Incluido en el Gantt",createdAt:"2026-05-20"},
    {id:22,person:"Román Torres",title:"Proyecto carro ejes traseros S900 - perseguir pedido",priority:"alta",status:"en-curso",deadline:"",notes:"Oferta tramitada, pedido pendiente de sacar",createdAt:"2026-05-20"},
    {id:23,person:"Juanjo Lozano",title:"Recibir de Carlos rutas de suministro M1 y M0 + callejero de planta",priority:"alta",status:"pendiente",deadline:"",notes:"Carlos debe pasárselo para que lo despliegue con su equipo",createdAt:"2026-05-20"},
    {id:24,person:"Juanjo Lozano",title:"Instalación punto de tensión rampa descarga marquesina - pendiente fecha intervención",priority:"media",status:"pendiente",deadline:"",notes:"Pendiente confirmar cuándo vienen a hacerlo",createdAt:"2026-05-20"},
    {id:25,person:"Juanjo Lozano",title:"Layout máquinas, carretillas y trukis M-Serve y M1",priority:"alta",status:"en-curso",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:26,person:"Juanjo Lozano",title:"Cruzar listados máquinas M1 con listado real de Raquel Gras (senior M1)",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:27,person:"Juanjo Lozano",title:"Gestionar que Miguel de mantenimiento mande mapa armarios eléctricos de planta",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:28,person:"Juanjo Lozano",title:"Oferta cargadores marquesina K para máquinas",priority:"media",status:"pendiente",deadline:"",notes:"En paralelo con mapa de máquinas",createdAt:"2026-05-20"},
    {id:29,person:"Juanjo Lozano",title:"Pedir detalle oferta Tintore para traslado activos San Andrés a Moncada",priority:"alta",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:30,person:"Juanjo Lozano",title:"Perseguir proyecto máquinas carrozadas para aire acondicionado carretillas M1 y M0",priority:"media",status:"en-curso",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:31,person:"Juanjo Lozano",title:"⚠️ Llevar carro de rodaduras a línea M0 a las 9:30 para que Laura tome medidas",priority:"alta",status:"pendiente",deadline:"2026-05-21",notes:"MAÑANA jueves 21/05 a las 9:30 - NO OLVIDAR",createdAt:"2026-05-20"},
    {id:32,person:"Juanjo Lozano",title:"Confirmar fecha intervención Systemdoc para marquesina A y marquesina K",priority:"alta",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:33,person:"Juanjo Lozano",title:"Hablar con Jaume Guasch y Albert Mellado para tiempos trasvase eje trasero y delantero marquesina A",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:34,person:"Juanjo Lozano",title:"Pedir oferta puntos de tensión pescantes eje trasero y delantero marquesina A",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:35,person:"Juanjo Lozano",title:"Confirmar layout trabajo marquesina A con César",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:36,person:"Juanjo Lozano",title:"Récord de máquinas llevadas a reparar",priority:"baja",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:37,person:"Juanjo Lozano",title:"Retirar sala de mantenimiento de M-Serve",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:38,person:"Juanjo Lozano",title:"Colgar carteles ISO en marquesinas",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:39,person:"Juanjo Lozano",title:"Pedir oferta luminaria marquesina K",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:40,person:"Juanjo Lozano",title:"Instalar puntos de tensión + pedir largos para pingüinos en marquesina K",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:41,person:"Albert Mellado",title:"Ver sinergias procesos tapas y alfombrillas banco y watertest entre M1 y M0 + integrar STOMS en M1",priority:"alta",status:"en-curso",deadline:"",notes:"En coordinación con Jaume Guasch",createdAt:"2026-05-20"},
    {id:42,person:"Jaume Guasch",title:"Ver sinergias procesos tapas y alfombrillas banco y watertest entre M1 y M0 + integrar STOMS en M1",priority:"alta",status:"en-curso",deadline:"",notes:"En coordinación con Albert Mellado",createdAt:"2026-05-20"},
    {id:43,person:"Jaume Guasch",title:"Pasar tiempos del devaning",priority:"alta",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:44,person:"Jaume Guasch",title:"Pendiente de Tintore: sacar todo el material de Sperpars y llevarlo a Moncada",priority:"media",status:"en-curso",deadline:"",notes:"Tintore es proveedor externo",createdAt:"2026-05-20"},
    {id:45,person:"Nacho (Kaizen)",title:"Realizar contenedor/base de cristales de la línea",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:46,person:"Nacho (Kaizen)",title:"Pedido máquina serigrafiada chapa marcado láser",priority:"alta",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:47,person:"Nacho (Kaizen)",title:"Llevar panel zona descanso M0 hasta marquesina A",priority:"media",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    {id:48,person:"Nacho (Kaizen)",title:"Pintar marquesina K junto con Román Torres",priority:"baja",status:"pendiente",deadline:"",notes:"",createdAt:"2026-05-20"},
    // GANTT TASKS - BOM / Esta y Pasa
    {id:49,person:"Javier Rey",title:"[GANTT] Análisis Esta/Pasa S700 PHEV - confrontación PL vs Esta y Pasa",priority:"alta",status:"en-curso",deadline:"2026-05-26",notes:"Bloque BOM Gantt 1.5 - confrontar PL 2860-LT1E20260301 vs Esta y Pasa S700 PHEV",createdAt:"2026-05-20"},
    {id:50,person:"Javier Rey",title:"[GANTT] Análisis Esta/Pasa S400 HEV Premium vs Excellence (30 PNs nuevos)",priority:"alta",status:"completado",deadline:"",notes:"Bloque BOM Gantt 1.1 - completado",createdAt:"2026-05-20"},
    // GANTT - MASTER DATA (Adriana Murillo)
    {id:51,person:"Adriana Murillo",title:"[GANTT] Actualización todos Masters S400 Premium",priority:"alta",status:"en-curso",deadline:"2026-05-25",notes:"Bloque Master Data 2.1 - CRÍTICA",createdAt:"2026-05-20"},
    {id:52,person:"Adriana Murillo",title:"[GANTT] Actualización todos Masters S700 PHEV",priority:"alta",status:"pendiente",deadline:"2026-05-26",notes:"Bloque Master Data 2.7 - CRÍTICA. Deadline: 26/05",createdAt:"2026-05-20"},
    {id:53,person:"Adriana Murillo",title:"[GANTT] Actualizar Masters en LES S400 Premium",priority:"alta",status:"pendiente",deadline:"2026-05-25",notes:"Bloque Master Data 2.8",createdAt:"2026-05-20"},
    {id:54,person:"Adriana Murillo",title:"[GANTT] Actualizar Masters en LES S700 PHEV",priority:"alta",status:"pendiente",deadline:"2026-05-27",notes:"Bloque Master Data 2.9",createdAt:"2026-05-20"},
    // GANTT - ALMACENES (Javier Rey)
    {id:55,person:"Javier Rey",title:"[GANTT] ALM S400 - Small parts: layout + ubicaciones físicas",priority:"alta",status:"en-curso",deadline:"2026-05-22",notes:"Bloque ALM S400 5.1 - CRÍTICA",createdAt:"2026-05-20"},
    {id:56,person:"Javier Rey",title:"[GANTT] ALM S400 - Big parts: layout + ubicaciones físicas",priority:"alta",status:"en-curso",deadline:"2026-05-22",notes:"Bloque ALM S400 5.3",createdAt:"2026-05-20"},
    {id:57,person:"Javier Rey",title:"[GANTT] ALM S700 - Big parts: layout + ubicaciones físicas",priority:"alta",status:"pendiente",deadline:"2026-05-28",notes:"Bloque ALM S700 6.1 - CRÍTICA",createdAt:"2026-05-20"},
    {id:58,person:"Javier Rey",title:"[GANTT] ALM S700 - Small parts: layout + ubicaciones físicas",priority:"alta",status:"pendiente",deadline:"2026-05-28",notes:"Bloque ALM S700 6.2 - CRÍTICA",createdAt:"2026-05-20"},
    {id:59,person:"Javier Rey",title:"[GANTT] ALM S700 - Proyecto High Bay Racks (GBracks/Mecalux)",priority:"media",status:"pendiente",deadline:"",notes:"Bloque ALM S700 6.5 - Proyecto a largo plazo",createdAt:"2026-05-20"},
    // GANTT - STOM (Román Torres)
    {id:60,person:"Román Torres",title:"[GANTT] STOM S400+S700 - RFQ Serie prov. externo 7 familias",priority:"alta",status:"pendiente",deadline:"2026-05-28",notes:"Bloque STOM 7.3 - CRÍTICA",createdAt:"2026-05-20"},
    {id:61,person:"Román Torres",title:"[GANTT] STOM - PR Validation RFQ Serie prov. externo 7 familias",priority:"alta",status:"pendiente",deadline:"2026-06-12",notes:"Bloque STOM 7.4 - CRÍTICA",createdAt:"2026-05-20"},
    {id:62,person:"Román Torres",title:"[GANTT] STOM - Proto in-house Kaizen 2 familias",priority:"alta",status:"en-curso",deadline:"2026-06-12",notes:"Bloque STOM 7.1 - CRÍTICA. Coordinado con Kaizen",createdAt:"2026-05-20"},
    // GANTT - WEBPICKING (Javier Rey)
    {id:63,person:"Javier Rey",title:"[GANTT] STOM WebPicking - Validación Webpicking STOM",priority:"alta",status:"pendiente",deadline:"2026-05-26",notes:"Bloque STOM 7.7 - Pendiente de IT para link key user y config supervisión",createdAt:"2026-05-20"},
    // GANTT - P2L / KITTING (Javier Rey lidera, Kaizen implanta)
    {id:64,person:"Javier Rey",title:"[GANTT] P2L - Liderar implantación física layout V2LH + reprogramar P2L",priority:"alta",status:"pendiente",deadline:"2026-05-23",notes:"Bloque Kitting 8.5 - CRÍTICA. Kaizen ejecuta la implantación física",createdAt:"2026-05-20"},
    {id:65,person:"Javier Rey",title:"[GANTT] P2L - Liderar implantación física layout V1LH + reprogramar P2L",priority:"alta",status:"pendiente",deadline:"2026-05-23",notes:"Bloque Kitting 8.6 - CRÍTICA. Kaizen ejecuta la implantación física",createdAt:"2026-05-20"},
    {id:66,person:"Javier Rey",title:"[GANTT] Kitting - Layouts kittings integración S400 y S700",priority:"alta",status:"en-curso",deadline:"2026-05-22",notes:"Bloque Kitting 8.3",createdAt:"2026-05-20"},
    {id:67,person:"Nacho (Kaizen)",title:"[GANTT] P2L - Implantación física layout V2LH",priority:"alta",status:"pendiente",deadline:"2026-05-23",notes:"Bloque Kitting 8.5 - CRÍTICA. Javier Rey lidera",createdAt:"2026-05-20"},
    {id:68,person:"Nacho (Kaizen)",title:"[GANTT] P2L - Implantación física layout V1LH",priority:"alta",status:"pendiente",deadline:"2026-05-23",notes:"Bloque Kitting 8.6 - CRÍTICA. Javier Rey lidera",createdAt:"2026-05-20"},
    {id:69,person:"Nacho (Kaizen)",title:"[GANTT] STOM Proto in-house - 2 familias",priority:"alta",status:"en-curso",deadline:"2026-06-12",notes:"Bloque STOM 7.1 - CRÍTICA. Coordinado con Román Torres",createdAt:"2026-05-20"},
    // GANTT - DECANTING (Keymans)
    {id:70,person:"Alberto Bonilla",title:"[GANTT] Preparar listado decanting S400 y etiquetas",priority:"alta",status:"pendiente",deadline:"2026-05-20",notes:"Bloque Decanting 3.1 - CRÍTICA. HOY 20/05",createdAt:"2026-05-20"},
    {id:71,person:"Francisco Nin",title:"[GANTT] Preparar listado decanting S400 y etiquetas",priority:"alta",status:"pendiente",deadline:"2026-05-20",notes:"Bloque Decanting 3.1 - CRÍTICA. HOY 20/05",createdAt:"2026-05-20"},
    {id:72,person:"Alberto Bonilla",title:"[GANTT] Preparar listado decanting S700 y etiquetas",priority:"alta",status:"pendiente",deadline:"2026-05-29",notes:"Bloque Decanting 3.5 - CRÍTICA",createdAt:"2026-05-20"},
    {id:73,person:"Francisco Nin",title:"[GANTT] Preparar listado decanting S700 y etiquetas",priority:"alta",status:"pendiente",deadline:"2026-05-29",notes:"Bloque Decanting 3.5 - CRÍTICA",createdAt:"2026-05-20"},
    // GANTT - STOCS (Carlos Garces coordina)
    {id:74,person:"Carlos Garces",title:"[GANTT] STOCS - Reunión alcance STOCS en Ebro con T-Systems",priority:"alta",status:"pendiente",deadline:"2026-05-21",notes:"Bloque IT/STOCS 9.2 - MAÑANA 21/05",createdAt:"2026-05-20"},
    {id:75,person:"Carlos Garces",title:"[GANTT] STOCS - Validación final layouts con GAE y Producción",priority:"alta",status:"pendiente",deadline:"2026-05-22",notes:"Bloque Layout 10.3 - con GAE y Producción",createdAt:"2026-05-20"},
    {id:76,person:"Carlos Garces",title:"[GANTT] Go/No-Go S400 HEV SOP",priority:"alta",status:"pendiente",deadline:"2026-05-26",notes:"Bloque Coordinación 0.4 - CRÍTICA. Manager Ingeniería",createdAt:"2026-05-20"},
    {id:77,person:"Carlos Garces",title:"[GANTT] Go/No-Go S700 PHEV PVS",priority:"alta",status:"pendiente",deadline:"2026-06-02",notes:"Bloque Coordinación 0.5 - CRÍTICA",createdAt:"2026-05-20"},
    // PLAN PERSONAL MONCADA - Descarga S700
    {id:78,person:"Carlos Garces",title:"[MONCADA] Organizar plan personal dedicado descarga S700 en Moncada (27/05)",priority:"alta",status:"pendiente",deadline:"2026-05-27",notes:"Petición de Xavi. Equipo: 2 keymans (Bonilla+Nin), Javier Rey, Adriana Murillo + alguien de Raquel Gras. Objetivos: medidas cajas, packaging, preparar 15 coches del lote de 60",createdAt:"2026-05-20"},
    {id:79,person:"Alberto Bonilla",title:"[MONCADA] Presencia descarga S700 en Moncada - toma de datos",priority:"alta",status:"pendiente",deadline:"2026-05-27",notes:"Toma de medidas cajas, condiciones packaging. Preparar 15 coches del lote de 60",createdAt:"2026-05-20"},
    {id:80,person:"Francisco Nin",title:"[MONCADA] Presencia descarga S700 en Moncada - toma de datos",priority:"alta",status:"pendiente",deadline:"2026-05-27",notes:"Toma de medidas cajas, condiciones packaging. Preparar 15 coches del lote de 60",createdAt:"2026-05-20"},
    {id:81,person:"Javier Rey",title:"[MONCADA] Presencia descarga S700 en Moncada - toma de datos",priority:"alta",status:"pendiente",deadline:"2026-05-27",notes:"Toma de medidas cajas, condiciones packaging. Preparar 15 coches del lote de 60",createdAt:"2026-05-20"},
    {id:82,person:"Adriana Murillo",title:"[MONCADA] Presencia descarga S700 en Moncada - toma de datos",priority:"alta",status:"pendiente",deadline:"2026-05-27",notes:"Toma de medidas cajas, condiciones packaging. Preparar 15 coches del lote de 60",createdAt:"2026-05-20"},
  ];

  const SUPABASE_URL = "https://hrgbvcuzotmowrbhdmdd.supabase.co";
  const SUPABASE_KEY = "sb_publishable_cJV4BTte-61p30_tJccdCw_tPV-dm69";

  const sbFetch = async (path, opts = {}) => {
    const res = await fetch(SUPABASE_URL + "/rest/v1" + path, {
      ...opts,
      headers: {
        "apikey": SUPABASE_KEY,
        "Authorization": "Bearer " + SUPABASE_KEY,
        "Content-Type": "application/json",
        "Prefer": opts.prefer || "return=representation",
        ...(opts.headers || {})
      }
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(err);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : [];
  };

  // Load from Supabase
  useEffect(() => {
    async function load() {
      try {
        // Load members
        const mRows = await sbFetch("/members?order=id");
        if (mRows.length > 0) {
          setMembers(mRows.map(r => r.name));
        } else {
          // First time - seed with initial data
          await Promise.all(INITIAL_MEMBERS.map(name =>
            sbFetch("/members", { method: "POST", body: JSON.stringify({ name }) })
          ));
          setMembers(INITIAL_MEMBERS);
        }
      } catch(e) {
        console.error("Error loading members:", e);
        setMembers(INITIAL_MEMBERS);
      }

      try {
        // Load tasks
        const tRows = await sbFetch("/tasks?order=id");
        if (tRows.length > 0) {
          const mapped = tRows.map(r => ({
            id: r.id, person: r.person, title: r.title,
            status: r.status, priority: r.priority,
            deadline: r.deadline || "", notes: r.notes || "",
            createdAt: r.created_at_date || "",
            extended: r.extended || false,
            originalDeadline: r.original_deadline || "",
            completedAt: r.completed_at || "",
            history: r.history || []
          }));
          setTasks(mapped);
        } else {
          // First time - seed with initial tasks
          await Promise.all(INITIAL_TASKS.map(t =>
            sbFetch("/tasks", { method: "POST", body: JSON.stringify({
              id: t.id, person: t.person, title: t.title,
              status: t.status, priority: t.priority,
              deadline: t.deadline || "", notes: t.notes || "",
              created_at_date: t.createdAt || "",
              extended: false, original_deadline: "",
              history: t.history || []
            }) })
          ));
          setTasks(INITIAL_TASKS);
        }
      } catch(e) {
        console.error("Error loading tasks:", e);
        setTasks(INITIAL_TASKS);
      }

      try {
        const nRows = await sbFetch("/meeting_notes?order=id");
        const notesObj = {};
        nRows.forEach(r => { notesObj[r.date] = r.content; });
        setMeetingNotes(notesObj);
      } catch(e) {
        console.error("Error loading notes:", e);
      }

      setLoaded(true);
    }
    load();
  }, []);

  async function saveMembers(newMembers) {
    setMembers(newMembers);
    // Sync to Supabase - delete all and reinsert
    try {
      await sbFetch("/members?id=gte.0", { method: "DELETE", prefer: "return=minimal" });
      await Promise.all(newMembers.map(name =>
        sbFetch("/members", { method: "POST", body: JSON.stringify({ name }) })
      ));
    } catch(e) { console.error("Error saving members:", e); }
  }

  async function saveTasks(newTasks) {
    setTasks(newTasks);
    try {
      // Upsert all tasks
      const rows = newTasks.map(t => ({
        id: t.id, person: t.person, title: t.title,
        status: t.status, priority: t.priority,
        deadline: t.deadline || "", notes: t.notes || "",
        created_at_date: t.createdAt || "",
        extended: t.extended || false,
        original_deadline: t.originalDeadline || "",
        completed_at: t.completedAt || "",
        history: t.history || []
      }));
      await sbFetch("/tasks?on_conflict=id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: JSON.stringify(rows)
      });
      // Delete removed tasks
      const ids = newTasks.map(t => t.id);
      const existing = await sbFetch("/tasks?select=id");
      const toDelete = existing.filter(r => !ids.includes(r.id));
      await Promise.all(toDelete.map(r =>
        sbFetch(`/tasks?id=eq.${r.id}`, { method: "DELETE", prefer: "return=minimal" })
      ));
      return true;
    } catch(e) { console.error("Error saving tasks:", e); return false; }
  }

  async function saveMeetingNotes(newNotes) {
    setMeetingNotes(newNotes);
    try {
      await Promise.all(Object.entries(newNotes).map(([date, content]) =>
        sbFetch("/meeting_notes?on_conflict=date", {
          method: "POST",
          prefer: "resolution=merge-duplicates,return=minimal",
          body: JSON.stringify({ date, content })
        })
      ));
    } catch(e) { console.error("Error saving notes:", e); }
  }

  useEffect(() => { loadProposals(); }, []);
  useEffect(() => { if (activeTab === "propuestas") loadProposals(); }, [activeTab]);

  function addMember(name) {
    if (!members.includes(name)) saveMembers([...members, name]);
    setModal(null);
  }

  async function loadProposals() {
    try {
      const rows = await sbFetch("/task_proposals?status=eq.pendiente&order=id.desc&limit=100");
      setProposals(rows || []);
    } catch (e) { console.error("Error cargando propuestas:", e); }
  }

  async function setProposalStatus(id, status) {
    setProposals(prev => prev.filter(p => p.id !== id));
    try {
      await sbFetch(`/task_proposals?id=eq.${id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status }) });
    } catch (e) { console.error("Error actualizando propuesta:", e); }
  }

  // Normaliza un nombre de persona (quita acentos/mayúsculas) para comparar sin que
  // "Christian Chávez" (lo que a veces trae el análisis de correo) y "Christian Chavez"
  // (el nombre real en el equipo) se traten como personas distintas.
  function normalizeName(s) {
    return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  }
  // Dado el nombre que trae una propuesta, lo hace coincidir con el miembro real del equipo
  // (mismo nombre salvo acentos/mayúsculas); si no hay match, deja el texto tal cual.
  function matchMember(person) {
    if (!person) return person;
    const target = normalizeName(person);
    const found = members.find(m => normalizeName(m) === target);
    return found || person;
  }

  // Una propuesta puede traer varias personas juntas ("Albert Mellado, Jaume Guasch",
  // "Javier Rey y Román Torres", "Javier Rey / Román Torres"). Las separamos y
  // emparejamos cada una con el nombre real del equipo. Si ninguna coincide, devuelve
  // un array vacío (nunca se asigna en falso a alguien al azar).
  function splitPeople(person) {
    if (!person) return [];
    return person
      .split(/,| y | \/ |\/|;/)
      .map(s => s.trim())
      .filter(Boolean)
      .map(matchMember);
  }

  // Detección de duplicados compartida entre "Nueva tarea" manual y aceptar propuestas de correo.
  const DUP_STOP_WORDS = new Set(["debe","hacer","para","tarea","que","con","los","las","del","una","por","sus","nos","hay","son","más"]);
  function findDuplicateTask(title, person) {
    const newTitle = (title || "").toLowerCase();
    const newPerson = (person || "").toLowerCase();
    const newWords = newTitle.split(" ").filter(w => w.length > 3 && !DUP_STOP_WORDS.has(w));
    if (newWords.length < 2) return null;
    return tasks.find(existing => {
      const exPerson = existing.person.toLowerCase();
      const personMatch = newPerson && exPerson &&
        newPerson.split(" ").some(p => p.length > 3 && exPerson.includes(p));
      if (!personMatch) return false;
      const exTitle = existing.title.toLowerCase();
      const exWords = exTitle.split(" ").filter(w => w.length > 3 && !DUP_STOP_WORDS.has(w));
      if (exWords.length < 2) return false;
      const fwd = newWords.filter(w => exTitle.includes(w)).length;
      const bwd = exWords.filter(w => newTitle.includes(w)).length;
      return (fwd / newWords.length) >= 0.6 && (bwd / exWords.length) >= 0.6;
    }) || null;
  }

  function acceptProposal(p) {
    // Notas cortas y claras: sin repetir el asunto completo del correo (ya era visible en
    // la propuesta antes de aceptarla), solo lo útil para decidir y seguir la tarea.
    const extra = [p.project ? `[${p.project}]` : "", p.waiting_for ? `Espera: ${p.waiting_for}.` : "", p.notes || ""].filter(Boolean).join(" ");
    const target = p.task_id ? tasks.find(t => t.id === p.task_id) : null;
    if (p.kind === "actualizacion" && target) {
      saveTasks(tasks.map(t => t.id !== target.id ? t : {
        ...t, history: [...(t.history || []), { date: todayKey, comment: (p.title + (p.notes ? " — " + p.notes : "")).trim() }]
      }));
    } else {
      const dup = findDuplicateTask(p.title, p.person);
      if (dup) {
        // Ya existe una tarea prácticamente igual: no duplicamos, avisamos y descartamos la propuesta.
        setDuplicatesFound([{ new: p.title, existing: dup.title }]);
        setProposalStatus(p.id, "descartada");
        return;
      }
      // Si la propuesta trae varias personas, se crea una tarea por cada una (en vez de
      // un único registro con un texto que no coincide con nadie del equipo). Si no se
      // puede emparejar con nadie, queda "Sin asignar" y se abre el formulario de edición
      // para que la asignes tú — nunca se asigna en silencio a Carlos ni a nadie por defecto.
      const people = splitPeople(p.person);
      const newTasks = (people.length ? people : [""]).map((person, i) => ({
        id: Date.now() + i, person,
        title: (p.kind === "incidencia" ? "[INCIDENCIA] " : "") + p.title,
        priority: p.priority || "media", status: "pendiente", deadline: p.deadline || "",
        notes: extra, createdAt: todayKey, history: []
      }));
      saveTasks([...tasks, ...newTasks]).then(ok => {
        if (!ok) { alert("La tarea no se ha podido guardar (fallo de conexión con la base de datos). Vuelve a intentarlo en unos segundos."); return; }
        if (!people.length) { setEditTarget(newTasks[0]); setModal("editTask"); }
      });
    }
    setProposalStatus(p.id, "aceptada");
  }

  function addTask(form) {
    const dup = findDuplicateTask(form.title, form.person);
    if (dup) {
      setDuplicatesFound([{ new: form.title, existing: dup.title }]);
      setPendingDuplicates([{ ...form, id: Date.now(), createdAt: todayKey }]);
      setModal(null);
      return;
    }
    saveTasks([...tasks, { ...form, id: Date.now(), createdAt: todayKey }]);
    setModal(null);
  }

  function updateTask(form) {
    saveTasks(tasks.map(t => {
      if (t.id !== editTarget.id) return t;
      const updated = { ...t, ...form };
      if (form.deadline && t.deadline && form.deadline !== t.deadline) {
        updated.originalDeadline = t.originalDeadline || t.deadline;
        updated.extended = true;
        const today = new Date().toISOString().slice(0, 10);
        const entry = { date: today, comment: `Fecha alargada de ${formatDate(t.deadline)} a ${formatDate(form.deadline)}` };
        updated.history = [...(t.history || []), entry];
      }
      // Fecha exacta de cierre: se guarda la primera vez que pasa a completado,
      // y se borra si se reabre, para que "media de cierre" sea un dato real, no estimado.
      if (form.status === "completado" && t.status !== "completado") {
        updated.completedAt = todayKey;
      } else if (form.status !== "completado" && t.status === "completado") {
        updated.completedAt = "";
      }
      return updated;
    }));
    setModal(null);
    setEditTarget(null);
  }

  function deleteTask(id) {
    saveTasks(tasks.filter(t => t.id !== id));
  }

  function saveNote(text) {
    const updated = { ...meetingNotes, [todayKey]: text };
    saveMeetingNotes(updated);
  }

  const filtered = tasks.filter(t => {
    if (filterStatus !== "__all__") {
      if (t.status === "completado" && filterStatus !== "completado") return false;
      if (filterStatus !== "todos" && t.status !== filterStatus) return false;
    }
    if (filterPerson !== "todos" && t.person !== filterPerson) return false;
    if (filterVehicle !== "todos" && inferVehicleColor(t.title + " " + (t.notes||"")).label !== filterVehicle) return false;
    if (onlyOverdue) {
      const isOverdue = t.deadline && t.status !== "completado" && new Date(t.deadline + "T00:00:00") < new Date(new Date().toDateString());
      if (!isOverdue) return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!t.title.toLowerCase().includes(q) &&
          !t.person.toLowerCase().includes(q) &&
          !(t.notes||"").toLowerCase().includes(q)) return false;
    }
    return true;
  });

  // Tasks with no activity in 7+ days (no history change, no status change).
  // Las bloqueadas (esperando a otra persona) no cuentan como "abandonadas": ya
  // tienen una razón conocida de por qué no avanzan, así que no deben inflar
  // esta alarma — se tratan aparte.
  const staleTasks = tasks.filter(t => {
    if (t.status === "completado" || t.status === "bloqueado") return false;
    const lastActivity = t.history && t.history.length > 0
      ? t.history[t.history.length - 1].date
      : t.createdAt || "2026-01-01";
    const daysSinceActivity = daysUntil(lastActivity);
    return daysSinceActivity !== null && daysSinceActivity <= -7;
  });

  const urgentTasks = tasks.filter(t => {
    const d = daysUntil(t.deadline);
    return d !== null && d <= 3 && t.status !== "completado";
  });

  if (!loaded) return (
    <div style={{ background: COLORS.bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: COLORS.muted, fontFamily: "monospace", letterSpacing: 2 }}>
      Cargando...
    </div>
  );

  return (
    <div style={{ background: COLORS.bg, minHeight: "100vh", fontFamily: "'DM Sans', sans-serif", color: COLORS.text }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; }
        input[type=date]::-webkit-calendar-picker-indicator { filter: invert(0.5); }
        ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
        select option { background: #1a1a1a; }
        .th-container { max-width: 900px; margin: 0 auto; padding: 16px 12px; }
        @media (min-width: 900px) { .th-container { max-width: 1100px; padding: 20px 24px; } }
        @media (min-width: 1280px) { .th-container { max-width: 1280px; padding: 24px 32px; } }
        @media (max-width: 420px) { .th-container { padding: 12px 8px; } }
        .th-metrics { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
        @media (min-width: 640px) { .th-metrics { grid-template-columns: repeat(4, 1fr); } }
        .th-metrics .tremor-Card-root { height: 100%; }
      `}</style>

      {/* Header */}
      <div style={{ borderBottom: `1px solid ${COLORS.border}`, padding: "0 16px", background: COLORS.surface }}>
        {/* Top bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 9, color: COLORS.accent, letterSpacing: 3, textTransform: "uppercase" }}>Team Hub · MHE</div>
              <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.2 }}>Panel del equipo</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <Btn variant="ghost" style={{ fontSize: 11, padding: "5px 10px" }} onClick={exportToExcel}>⬇️ Excel</Btn>
            <Btn variant="ghost" style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => setModal("addMember")}>+ Persona</Btn>
            {members.length > 0 && <Btn style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => setModal("addTask")}>+ Tarea</Btn>}
          </div>
        </div>
        {/* Tabs in header */}
        <div style={{ display: "flex", overflowX: "auto", WebkitOverflowScrolling: "touch", borderTop: `1px solid ${COLORS.border}` }}>
          {["hoy", "tareas", "propuestas", "gantt", "notas", "kpis", "equipo"].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              background: "transparent", border: "none", cursor: "pointer",
              padding: "10px 14px", fontFamily: "inherit", fontSize: 12,
              fontWeight: activeTab === tab ? 700 : 500, whiteSpace: "nowrap", flexShrink: 0,
              color: activeTab === tab ? COLORS.accent : COLORS.muted,
              borderBottom: `2px solid ${activeTab === tab ? COLORS.accent : "transparent"}`,
              transition: "all .15s"
            }}>
              {tab === "hoy" ? "☀️ Hoy" : tab === "propuestas" ? `📥 Propuestas${proposals.length ? " (" + proposals.length + ")" : ""}` : tab === "notas" ? "📋 Notas" : tab === "gantt" ? "📊 Gantt" : tab === "kpis" ? "📈 KPIs" : tab === "tareas" ? "✅ Tareas" : "👥 Equipo"}
            </button>
          ))}
        </div>
      </div>

      <div className="th-container">

        {duplicatesFound.length > 0 && (
          <div style={{ background: COLORS.accent + "12", border: `1px solid ${COLORS.accent}44`, borderRadius: 8, padding: "16px 18px", marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
              <span style={{ fontSize: 16 }}>🔁</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: COLORS.accent, marginBottom: 8, letterSpacing: 1, textTransform: "uppercase" }}>
                  {duplicatesFound.length} tarea{duplicatesFound.length > 1 ? "s" : ""} duplicada{duplicatesFound.length > 1 ? "s" : ""} detectada{duplicatesFound.length > 1 ? "s" : ""}
                </div>
                {duplicatesFound.map((d, i) => (
                  <div key={i} style={{ fontSize: 12, color: COLORS.text, marginBottom: 6, paddingBottom: 6, borderBottom: `1px solid ${COLORS.border}` }}>
                    {d.type === "update" ? (
                      <>
                        <div><span style={{ color: COLORS.muted }}>Comentario ya registrado: </span>{d.new}</div>
                        <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 2 }}>↳ En tarea: <span style={{ color: COLORS.accent }}>{d.existing}</span></div>
                      </>
                    ) : (
                      <>
                        <div><span style={{ color: COLORS.muted }}>Tarea duplicada: </span>{d.new}</div>
                        <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 2 }}>↳ Ya existe como: <span style={{ color: COLORS.accent }}>{d.existing}</span></div>
                      </>
                    )}
                  </div>
                ))}
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  {pendingDuplicates.length > 0 && <Btn onClick={() => {
                    const today = new Date().toISOString().slice(0, 10);
                    const withIds = pendingDuplicates.map((t, i) => ({
                      ...t,
                      id: Date.now() + i,
                      createdAt: today,
                      person: t.person || members[0] || "",
                      status: t.status || "pendiente",
                      priority: t.priority || "media",
                      deadline: t.deadline || "",
                      notes: t.notes || "",
                      history: []
                    }));
                    saveTasks([...tasks, ...withIds]);
                    setDuplicatesFound([]);
                    setPendingDuplicates([]);
                  }} style={{ fontSize: 11 }}>✅ Añadir tarea igualmente</Btn>}
                  <Btn variant="ghost" onClick={() => { setDuplicatesFound([]); setPendingDuplicates([]); }} style={{ fontSize: 11 }}>✕ Cerrar</Btn>
                </div>
              </div>
            </div>
          </div>
        )}


        {/* Tab: Hoy */}
        {activeTab === "hoy" && (() => {
          const incidencias = proposals.filter(p => p.kind === "incidencia");
          const esperandoRespuesta = proposals.filter(p => p.kind !== "incidencia" && p.priority === "alta");
          const seguimiento = proposals.filter(p => p.kind !== "incidencia" && p.priority !== "alta");
          const vencidas = tasks.filter(t => t.status !== "completado" && daysUntil(t.deadline) !== null && daysUntil(t.deadline) < 0);
          const totalPropuestas = proposals.length;
          const fechaHoy = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

          const Section = ({ title, color, items, emptyText }) => (
            <Card className="bg-surface-raised border border-surface-border mb-4">
              <Flex justifyContent="start" className="gap-2 mb-3">
                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                <Text className="text-gray-300 uppercase tracking-wider text-xs font-bold">{title}</Text>
                <Text className="text-gray-500 text-xs">({items.length})</Text>
              </Flex>
              {items.length === 0 && <Text className="text-gray-600 text-sm">{emptyText}</Text>}
              {items.map((p, i) => {
                const vc = inferVehicleColor((p.title || "") + " " + (p.project || "") + " " + (p.subject || ""));
                const isTask = !!p.taskRef;
                return (
                  <div key={p.id || i} className="border-l-2 pl-3 py-2 mb-2" style={{ borderColor: vc.hex }}>
                    <Flex justifyContent="between" alignItems="start">
                      <div className="flex-1 pr-2" style={isTask ? { cursor: "pointer" } : undefined}
                        onClick={isTask ? () => { setEditTarget(p.taskRef); setModal("editTask"); } : undefined}>
                        <Text className="text-gray-100 text-sm font-medium">{p.title}</Text>
                        <Text className="text-gray-500 text-xs mt-0.5">{p.person}{p.project ? ` · ${p.project}` : ""}</Text>
                        {p.reason && <Text className="text-gray-500 text-xs mt-1">{p.reason}</Text>}
                      </div>
                      {isTask ? (
                        <div className="flex gap-1 flex-shrink-0">
                          <button onClick={() => { setEditTarget(p.taskRef); setModal("editTask"); }} className="text-xs px-2 py-1 rounded bg-gray-800 text-gray-400 hover:bg-gray-700" title="Editar / completar / eliminar">✏️</button>
                        </div>
                      ) : p.id && (
                        <div className="flex gap-1 flex-shrink-0">
                          <button onClick={() => acceptProposal(p)} className="text-xs px-2 py-1 rounded bg-green-900/40 text-green-400 hover:bg-green-900/60">✓</button>
                          <button onClick={() => setProposalStatus(p.id, "descartada")} className="text-xs px-2 py-1 rounded bg-gray-800 text-gray-500 hover:bg-gray-700">✕</button>
                        </div>
                      )}
                    </Flex>
                  </div>
                );
              })}
            </Card>
          );

          return (
            <div>
              <Text className="text-gray-500 text-xs uppercase tracking-widest mb-1">{fechaHoy}</Text>
              <div className="th-metrics mb-5">
                <Card className="bg-surface-raised border border-surface-border" decoration="top" decorationColor="red">
                  <Text className="text-gray-500 text-xs">Urgente</Text>
                  <Metric className="text-red-400 text-2xl font-mono">{incidencias.length + vencidas.length}</Metric>
                </Card>
                <Card className="bg-surface-raised border border-surface-border" decoration="top" decorationColor="amber">
                  <Text className="text-gray-500 text-xs">Esperando tú</Text>
                  <Metric className="text-amber-400 text-2xl font-mono">{esperandoRespuesta.length}</Metric>
                </Card>
                <Card className="bg-surface-raised border border-surface-border" decoration="top" decorationColor="blue">
                  <Text className="text-gray-500 text-xs">Propuestas</Text>
                  <Metric className="text-blue-400 text-2xl font-mono">{totalPropuestas}</Metric>
                </Card>
                <Card className="bg-surface-raised border border-surface-border" style={{ cursor: "pointer" }} onClick={() => setActiveTab("tareas")} decoration="top" decorationColor="gray">
                  <Text className="text-gray-500 text-xs">Sin actividad 7d+</Text>
                  <Metric className="text-gray-300 text-2xl font-mono">{staleTasks.length}</Metric>
                </Card>
              </div>

              <Section title="Urgente / riesgo" color="#e5484d" items={[...incidencias, ...vencidas.map(t => ({ id: "t"+t.id, title: t.title, person: t.person, reason: "Vencida", taskRef: t }))]} emptyText="Nada urgente hoy." />
              <Section title="Esperando tu respuesta" color="#f5a623" items={esperandoRespuesta} emptyText="Nada pendiente de ti." />
              <Section title="Seguimiento del equipo" color="#5b6472" items={seguimiento} emptyText="Sin novedades de seguimiento." />
            </div>
          );
        })()}

        {/* Tab: Tareas */}
        {activeTab === "tareas" && (
          <div>
        {/* Alert panels - side by side */}
        {(urgentTasks.length > 0 || staleTasks.length > 0) && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, marginBottom: 16 }}>

            {/* Urgent tasks */}
            {urgentTasks.length > 0 && (
              <div style={{ background: COLORS.danger + "12", border: `1px solid ${COLORS.danger}44`, borderRadius: 8, padding: "12px 14px" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: COLORS.danger, marginBottom: 8, letterSpacing: 1, textTransform: "uppercase" }}>
                  ⚠️ {urgentTasks.length} tarea{urgentTasks.length > 1 ? "s" : ""} urgente{urgentTasks.length > 1 ? "s" : ""}
                </div>
                <div style={{ maxHeight: 300, overflowY: "auto" }}>
                  {urgentTasks.map(t => (<>
                    <div key={t.id} onClick={() => { setEditTarget(t); setModal("editTask"); }}
                      style={{ fontSize: 11, color: COLORS.text, marginBottom: 4, display: "flex", alignItems: "flex-start", gap: 6, cursor: "pointer", padding: "3px 4px", borderRadius: 4, transition: "background .15s" }}
                      onMouseEnter={e => e.currentTarget.style.background = COLORS.border + "44"}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                      <span style={{ color: COLORS.muted, flexShrink: 0, fontSize: 10 }}>{t.person.split(" ")[0]} →</span>
                      <span style={{ flex: 1, lineHeight: 1.3, color: "#fff", fontWeight: 500 }}>{t.title}</span>
                      <DeadlineBadge date={t.deadline} extended={t.extended} showDate={true} />
                      <span onClick={e => { e.stopPropagation(); setQuickNoteTaskId(quickNoteTaskId === t.id ? null : t.id); setQuickNoteText(""); }}
                        style={{ color: COLORS.muted, fontSize: 10, flexShrink: 0, cursor: "pointer", padding: "2px 4px" }}>📝</span>
                    </div>
                    {quickNoteTaskId === t.id && (
                      <div style={{ display: "flex", gap: 6, marginTop: 4, marginLeft: 6 }} onClick={e => e.stopPropagation()}>
                        <input autoFocus value={quickNoteText} onChange={e => setQuickNoteText(e.target.value)}
                          placeholder="Añadir nota rápida..."
                          onKeyDown={e => {
                            if (e.key === "Enter" && quickNoteText.trim()) {
                              const today = new Date().toISOString().slice(0, 10);
                              const updated = tasks.map(task => task.id === t.id
                                ? { ...task, notes: task.notes ? task.notes + "\n" + today + ": " + quickNoteText : today + ": " + quickNoteText }
                                : task);
                              saveTasks(updated);
                              setQuickNoteTaskId(null);
                              setQuickNoteText("");
                            }
                            if (e.key === "Escape") { setQuickNoteTaskId(null); setQuickNoteText(""); }
                          }}
                          style={{ flex: 1, background: COLORS.bg, border: `1px solid ${COLORS.accent}`, borderRadius: 4, color: COLORS.text, padding: "4px 8px", fontSize: 11, outline: "none", fontFamily: "inherit" }} />
                        <button onClick={() => {
                          if (quickNoteText.trim()) {
                            const today = new Date().toISOString().slice(0, 10);
                            const updated = tasks.map(task => task.id === t.id
                              ? { ...task, notes: task.notes ? task.notes + "\n" + today + ": " + quickNoteText : today + ": " + quickNoteText }
                              : task);
                            saveTasks(updated);
                          }
                          setQuickNoteTaskId(null); setQuickNoteText("");
                        }} style={{ background: COLORS.accent, border: "none", borderRadius: 4, color: "#000", padding: "4px 10px", fontSize: 11, cursor: "pointer", fontWeight: 700 }}>OK</button>
                      </div>
                    )}
                  </>))}
                </div>
              </div>
            )}

            {/* Stale tasks - show ALL */}
            {staleTasks.length > 0 && (
              <div style={{ background: "#a78bfa12", border: "1px solid #a78bfa44", borderRadius: 8, padding: "12px 14px" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#a78bfa", marginBottom: 8, letterSpacing: 1, textTransform: "uppercase" }}>
                  🕐 {staleTasks.length} sin actividad +7 días
                </div>
                <div style={{ maxHeight: 300, overflowY: "auto" }}>
                  {staleTasks.map(t => (
                    <div key={t.id} onClick={() => { setEditTarget(t); setModal("editTask"); }}
                      style={{ fontSize: 11, color: COLORS.text, marginBottom: 4, cursor: "pointer", display: "flex", gap: 6, alignItems: "flex-start", padding: "3px 4px", borderRadius: 4, transition: "background .15s" }}
                      onMouseEnter={e => e.currentTarget.style.background = COLORS.border + "44"}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                      <span style={{ color: COLORS.muted, flexShrink: 0, fontSize: 10 }}>{t.person.split(" ")[0]} →</span>
                      <span style={{ flex: 1, lineHeight: 1.3, color: "#fff", fontWeight: 500 }}>{t.title}</span>
                      <span style={{ fontSize: 9, color: "#a78bfa", flexShrink: 0 }}>sin actividad</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}
            {members.length === 0 ? (
              <div style={{ textAlign: "center", padding: 60, color: COLORS.muted }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>👥</div>
                <div style={{ fontSize: 14, marginBottom: 18 }}>Añade personas a tu equipo para empezar</div>
                <Btn onClick={() => setModal("addMember")}>+ Añadir persona</Btn>
              </div>
            ) : (
              <>
                {/* Buscador */}
                <div style={{ marginBottom: 12 }}>
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="🔍 Buscar tarea, persona o nota..."
                    style={{ width: "100%", background: COLORS.surface, border: `1px solid ${search ? COLORS.accent : COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "9px 14px", fontSize: 13, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }}
                  />
                </div>
                {/* Filtros */}
                <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
                  <select value={filterPerson} onChange={e => setFilterPerson(e.target.value)}
                    style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "7px 12px", fontSize: 12, outline: "none", fontFamily: "inherit" }}>
                    <option value="todos">Todos</option>
                    {members.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                    style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "7px 12px", fontSize: 12, outline: "none", fontFamily: "inherit" }}>
                    <option value="todos">Activas ({tasks.filter(t => t.status !== "completado").length})</option>
                    {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label} ({tasks.filter(t => t.status === k).length})</option>)}
                    <option value="__all__">Todas, incl. completadas ({tasks.length})</option>
                  </select>
                  <select value={filterVehicle} onChange={e => setFilterVehicle(e.target.value)}
                    style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "7px 12px", fontSize: 12, outline: "none", fontFamily: "inherit" }}>
                    <option value="todos">Todos los proyectos</option>
                    {Object.values(VEHICLE_COLORS).map(v => <option key={v.label} value={v.label}>{v.label}</option>)}
                  </select>
                  {onlyOverdue && (
                    <button onClick={() => setOnlyOverdue(false)}
                      style={{ background: COLORS.danger + "22", border: `1px solid ${COLORS.danger}66`, borderRadius: 5, color: COLORS.danger, padding: "7px 12px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
                      ✕ Solo vencidas
                    </button>
                  )}
                  {(filterPerson !== "todos" || filterStatus !== "todos" || filterVehicle !== "todos" || onlyOverdue || search.trim()) && (
                    <button onClick={() => { setFilterPerson("todos"); setFilterStatus("todos"); setFilterVehicle("todos"); setOnlyOverdue(false); setSearch(""); }}
                      style={{ background: "transparent", border: "none", cursor: "pointer", color: COLORS.muted, fontSize: 12, fontFamily: "inherit", textDecoration: "underline" }}>
                      Limpiar filtros
                    </button>
                  )}
                </div>

                {filtered.length === 0 ? (
                  <div style={{ textAlign: "center", padding: 40, color: COLORS.muted, fontSize: 13 }}>
                    No hay tareas. Pulsa "+ Tarea" para añadir.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {filtered.sort((a, b) => {
                      // Sort by deadline first (soonest first, no deadline last)
                      const da = a.deadline ? new Date(a.deadline + "T00:00:00").getTime() : 99999999999999;
                      const db = b.deadline ? new Date(b.deadline + "T00:00:00").getTime() : 99999999999999;
                      if (da !== db) return da - db;
                      // Then by priority
                      const pa = { alta: 0, media: 1, baja: 2 }[a.priority];
                      const pb = { alta: 0, media: 1, baja: 2 }[b.priority];
                      return pa - pb;
                    }).map(task => (
                      <div key={task.id} style={{
                        background: COLORS.surface, border: `1px solid ${COLORS.border}`,
                        borderRadius: 8, padding: "14px 18px",
                        borderLeft: `3px solid ${STATUS_CONFIG[task.status]?.color || COLORS.border}`,
                        opacity: task.status === "completado" ? 0.55 : 1
                      }}>
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 15, fontWeight: 600, color: "#fff", marginBottom: 6, textDecoration: task.status === "completado" ? "line-through" : "none" }}>
                              {task.title}
                            </div>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                              {(() => { const vc = inferVehicleColor(task.title + " " + (task.notes||"")); return vc.label !== "General / Otros" ? <span title={vc.label} style={{ width: 8, height: 8, borderRadius: 999, background: vc.hex, flexShrink: 0 }} /> : null; })()}
                              <span style={{ fontSize: 12, color: COLORS.accent, fontWeight: 600 }}>{task.person}</span>
                              <span style={{ color: COLORS.border }}>·</span>
                              <Tag label={STATUS_CONFIG[task.status]?.label} color={STATUS_CONFIG[task.status]?.color} />
                              <Tag label={PRIORITY_CONFIG[task.priority]?.label} color={PRIORITY_CONFIG[task.priority]?.color} />
                               {task.deadline && (
                                 <>
                                   <span style={{ color: COLORS.border }}>·</span>
                                   <span style={{ fontSize: 11, color: COLORS.muted }}>{formatDate(task.deadline)}</span>
                                   {task.extended && task.originalDeadline && (
                                     <span style={{ fontSize: 10, color: COLORS.muted }}>({formatDate(task.originalDeadline)})</span>
                                   )}
                                   <DeadlineBadge date={task.deadline} extended={task.extended} />
                                 </>
                               )}
                            </div>
                            {task.notes && (() => {
                              const NOTE_LIMIT = 160;
                              const isLong = task.notes.length > NOTE_LIMIT;
                              const isOpen = !!expandedHistory["notes-" + task.id];
                              return (
                                <div style={{ marginTop: 7, fontSize: 12, color: COLORS.muted, lineHeight: 1.5 }}>
                                  {isLong && !isOpen ? task.notes.slice(0, NOTE_LIMIT).trim() + "…" : task.notes}
                                  {isLong && (
                                    <button onClick={() => setExpandedHistory(prev => ({ ...prev, ["notes-" + task.id]: !isOpen }))}
                                      style={{ background: "transparent", border: "none", cursor: "pointer", color: COLORS.info, fontSize: 11, padding: 0, marginLeft: 6 }}>
                                      {isOpen ? "ver menos" : "ver más"}
                                    </button>
                                  )}
                                </div>
                              );
                            })()}
                            {task.createdAt && <div style={{ marginTop: 5, fontSize: 10, color: COLORS.border, letterSpacing: 0.5 }}>Creada el {new Date(task.createdAt + "T00:00:00").toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })}</div>}
                            {task.history && task.history.length > 0 && (() => {
                              const isExpanded = !!expandedHistory[task.id];
                              const HIDDEN_LIMIT = 3;
                              const hiddenCount = task.history.length - HIDDEN_LIMIT;
                              const visible = isExpanded || hiddenCount <= 0 ? task.history : task.history.slice(-HIDDEN_LIMIT);
                              return (
                                <div style={{ marginTop: 8, borderTop: `1px solid ${COLORS.border}`, paddingTop: 8 }}>
                                  <div style={{ fontSize: 10, color: COLORS.info, letterSpacing: 1, textTransform: "uppercase", marginBottom: 5 }}>Historial</div>
                                  {hiddenCount > 0 && !isExpanded && (
                                    <button onClick={() => setExpandedHistory(prev => ({ ...prev, [task.id]: true }))}
                                      style={{ background: "transparent", border: "none", cursor: "pointer", color: COLORS.info, fontSize: 11, padding: 0, marginBottom: 5 }}>
                                      ▲ Ver {hiddenCount} actualizacion{hiddenCount > 1 ? "es" : ""} anterior{hiddenCount > 1 ? "es" : ""}
                                    </button>
                                  )}
                                  {visible.map((h) => {
                                    const i = task.history.indexOf(h);
                                    return (
                                      <div key={i} style={{ fontSize: 11, color: COLORS.muted, marginBottom: 4, display: "flex", gap: 8, alignItems: "flex-start" }}>
                                        <span style={{ color: COLORS.accent, flexShrink: 0 }}>{h.date}</span>
                                        <span style={{ flex: 1 }}>{h.comment}</span>
                                        <button onClick={() => {
                                          const updated = tasks.map(t => t.id === task.id
                                            ? { ...t, history: t.history.filter((_, hi) => hi !== i) }
                                            : t);
                                          saveTasks(updated);
                                        }} style={{ background: "transparent", border: "none", cursor: "pointer", color: COLORS.danger + "88", fontSize: 11, padding: "0 4px", flexShrink: 0 }}>✕</button>
                                      </div>
                                    );
                                  })}
                                  {isExpanded && hiddenCount > 0 && (
                                    <button onClick={() => setExpandedHistory(prev => ({ ...prev, [task.id]: false }))}
                                      style={{ background: "transparent", border: "none", cursor: "pointer", color: COLORS.muted, fontSize: 11, padding: 0 }}>
                                      ▼ Ocultar anteriores
                                    </button>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                            <button onClick={() => { setEditTarget(task); setModal("editTask"); }} style={{ background: "transparent", border: "none", cursor: "pointer", color: COLORS.muted, fontSize: 13, padding: "2px 6px" }}>✏️</button>
                            <button onClick={() => deleteTask(task.id)} style={{ background: "transparent", border: "none", cursor: "pointer", color: COLORS.danger + "88", fontSize: 13, padding: "2px 6px" }}>✕</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Tab: Meeting */}
        {activeTab === "notas" && (
          <div>
            <div style={{ fontSize: 11, color: COLORS.muted, letterSpacing: 2, textTransform: "uppercase", marginBottom: 20 }}>
              Notas del día — {new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}
            </div>

            {/* Quick note form */}
            {(() => {
              const activeTasks = tasks.filter(t => t.status !== "completado");

              const saveDayNote = async () => {
                if (!noteText.trim()) return;
                const today = new Date().toISOString().slice(0, 10);
                const prefix = noteType === "reunion" ? `[Reunión ${today}]` : `[${today}]`;
                const points = meetingPoints.trim() ? meetingPoints.split("\n").filter(Boolean).map(p => "• " + p).join("\n") : "";
                const fullNote = points ? `${prefix} ${noteText}\n${points}` : `${prefix} ${noteText}`;
                if (noteTask) {
                  const taskId = isNaN(noteTask) ? noteTask : parseInt(noteTask);
                  const updated = tasks.map(t => String(t.id) === String(taskId)
                    ? { ...t, notes: t.notes ? t.notes + "\n" + fullNote : fullNote }
                    : t);
                  await saveTasks(updated);
                }
                const updatedNotes = { ...meetingNotes, [today]: meetingNotes[today] ? meetingNotes[today] + "\n\n" + fullNote : fullNote };
                await saveMeetingNotes(updatedNotes);
                setTimeout(() => setNoteSaved(false), 2000);
              }

              return (
                <div style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: 20, marginBottom: 20 }}>
                  <div style={{ display: "flex", gap: 4, marginBottom: 16, background: COLORS.bg, borderRadius: 6, padding: 3, border: `1px solid ${COLORS.border}`, width: "fit-content" }}>
                    {["nota", "reunion"].map(type => (
                      <button key={type} onClick={() => setNoteType(type)} style={{
                        background: noteType === type ? COLORS.accent : "transparent",
                        color: noteType === type ? "#000" : COLORS.muted,
                        border: "none", borderRadius: 4, padding: "5px 14px",
                        fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
                        textTransform: "uppercase", letterSpacing: 1
                      }}>{type === "nota" ? "📝 Nota" : "👥 Reunión"}</button>
                    ))}
                  </div>

                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 11, color: COLORS.muted, marginBottom: 5, letterSpacing: 1, textTransform: "uppercase" }}>
                      {noteType === "reunion" ? "Tema de la reunión" : "Nota"}
                    </div>
                    <input value={noteText} onChange={e => setNoteText(e.target.value)}
                      placeholder={noteType === "reunion" ? "Ej: Reunión seguimiento S700 con Javier..." : "Ej: Pendiente confirmar fecha con Tintore..."}
                      style={{ width: "100%", background: COLORS.bg, border: `1px solid ${COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "8px 12px", fontSize: 13, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }} />
                  </div>

                  {noteType === "reunion" && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 11, color: COLORS.muted, marginBottom: 5, letterSpacing: 1, textTransform: "uppercase" }}>Puntos clave (uno por línea)</div>
                      <textarea value={meetingPoints} onChange={e => setMeetingPoints(e.target.value)} rows={3}
                        placeholder={"- Decisión tomada\n- Acción pendiente\n- Siguiente paso"}
                        style={{ width: "100%", background: COLORS.bg, border: `1px solid ${COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "8px 12px", fontSize: 13, outline: "none", boxSizing: "border-box", fontFamily: "inherit", resize: "vertical" }} />
                    </div>
                  )}

                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 11, color: COLORS.muted, marginBottom: 5, letterSpacing: 1, textTransform: "uppercase" }}>Vincular a tarea (opcional)</div>
                    <select value={noteTask} onChange={e => setNoteTask(e.target.value)}
                      style={{ width: "100%", background: COLORS.bg, border: `1px solid ${COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "8px 12px", fontSize: 13, outline: "none", fontFamily: "inherit" }}>
                      <option value="">— Sin vincular (nota general del día) —</option>
                      {members.map(m => (
                        <optgroup key={m} label={m}>
                          {activeTasks.filter(t => t.person === m).map(t => (
                            <option key={t.id} value={t.id}>{t.title.length > 60 ? t.title.slice(0,60)+"…" : t.title}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <Btn onClick={saveDayNote} disabled={!noteText.trim()}>
                      {noteSaved ? "✅ Guardado" : noteType === "reunion" ? "Guardar reunión" : "Guardar nota"}
                    </Btn>
                    {noteTask && <span style={{ fontSize: 11, color: COLORS.muted }}>Se añadirá a las notas de la tarea seleccionada</span>}
                  </div>
                </div>
              );
            })()}

            {/* Daily log */}
            {(() => {
              const todayNotes = meetingNotes[todayKey];
              const pastDays = Object.keys(meetingNotes).filter(k => k !== todayKey).sort((a,b) => b.localeCompare(a)).slice(0, 10);
              return (
                <div>
                  {todayNotes && (
                    <div style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: 16, marginBottom: 12 }}>
                      <div style={{ fontSize: 10, color: COLORS.accent, letterSpacing: 2, textTransform: "uppercase", marginBottom: 8, fontFamily: "'DM Mono', monospace" }}>Hoy</div>
                      <div style={{ fontSize: 12, color: COLORS.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{todayNotes}</div>
                    </div>
                  )}
                  {pastDays.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, color: COLORS.muted, letterSpacing: 2, textTransform: "uppercase", marginBottom: 10 }}>Días anteriores</div>
                      {pastDays.map(k => (
                        <div key={k} style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: "12px 16px", marginBottom: 8, opacity: 0.75 }}>
                          <div style={{ fontSize: 10, color: COLORS.accent, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6, fontFamily: "'DM Mono', monospace" }}>
                            {new Date(k + "T00:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}
                          </div>
                          <div style={{ fontSize: 12, color: COLORS.muted, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{meetingNotes[k]}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {!todayNotes && pastDays.length === 0 && (
                    <div style={{ textAlign: "center", padding: 40, color: COLORS.muted, fontSize: 13 }}>
                      Sin notas aún. Añade la primera nota del día arriba.
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* Tab: Gantt */}
        {activeTab === "gantt" && (
          <div>
            {/* Controls */}
            <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 4, background: COLORS.surface, borderRadius: 6, padding: 3, border: `1px solid ${COLORS.border}` }}>
                {["timeline", "week"].map(mode => (
                  <button key={mode} onClick={() => setGanttViewMode(mode)} style={{
                    background: ganttViewMode === mode ? COLORS.accent : "transparent",
                    color: ganttViewMode === mode ? "#000" : COLORS.muted,
                    border: "none", borderRadius: 4, padding: "5px 14px",
                    fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
                    textTransform: "uppercase", letterSpacing: 1
                  }}>{mode === "timeline" ? "Timeline" : "Por semana"}</button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <input type="date" value={ganttFilterStart} onChange={e => setGanttFilterStart(e.target.value)}
                  style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "6px 10px", fontSize: 12, outline: "none", fontFamily: "inherit" }} />
                <span style={{ color: COLORS.muted, fontSize: 11 }}>→</span>
                <input type="date" value={ganttFilterEnd} onChange={e => setGanttFilterEnd(e.target.value)}
                  style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 5, color: COLORS.text, padding: "6px 10px", fontSize: 12, outline: "none", fontFamily: "inherit" }} />
                {(ganttFilterStart || ganttFilterEnd) && (
                  <button onClick={() => { setGanttFilterStart(""); setGanttFilterEnd(""); }}
                    style={{ background: "transparent", border: "none", cursor: "pointer", color: COLORS.muted, fontSize: 12, fontFamily: "inherit" }}>✕ Limpiar</button>
                )}
              </div>
              <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", fontSize: 10, color: COLORS.muted }}>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS.danger, display: "inline-block" }} />Vencida</span>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS.accent, display: "inline-block" }} />Próxima (≤7d)</span>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "#f97316", display: "inline-block" }} />Alargada</span>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS.success, display: "inline-block" }} />A tiempo / completada</span>
              </div>
              <div style={{ marginLeft: "auto" }}>
                <Btn variant="ghost" style={{ fontSize: 11 }} onClick={exportGantt}>⬇️ Exportar</Btn>
              </div>
            </div>

            {(() => {
              const today = new Date();
              today.setHours(0,0,0,0);
              const todayStr = today.toISOString().slice(0, 10);

              // Una tarea completada hace meses no debería seguir ensuciando el Gantt para
              // siempre: solo se muestran las completadas en los últimos 14 días (por fecha
              // de cierre real, o por deadline si es una tarea antigua sin esa fecha).
              const fourteenDaysAgo = new Date(today); fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
              const fourteenDaysAgoStr = fourteenDaysAgo.toISOString().slice(0, 10);
              let withDeadline = tasks
                .filter(t => {
                  if (!t.deadline) return false;
                  if (t.status === "completado") return (t.completedAt || t.deadline) >= fourteenDaysAgoStr;
                  return true;
                })
                .sort((a, b) => a.deadline.localeCompare(b.deadline));

              if (ganttFilterStart) withDeadline = withDeadline.filter(t => t.deadline >= ganttFilterStart);
              if (ganttFilterEnd) withDeadline = withDeadline.filter(t => t.deadline <= ganttFilterEnd);

              if (withDeadline.length === 0) return (
                <div style={{ textAlign: "center", padding: 40, color: COLORS.muted, fontSize: 13 }}>
                  No hay tareas con deadline en el rango seleccionado.
                </div>
              );

              if (ganttViewMode === "week") {
                const getWeekKey = (dateStr) => {
                  const d = new Date(dateStr + "T00:00:00");
                  const day = d.getDay() || 7;
                  d.setDate(d.getDate() + 4 - day);
                  const yearStart = new Date(d.getFullYear(), 0, 1);
                  const week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
                  return `${d.getFullYear()}-W${String(week).padStart(2, "0")}`;
                };
                const getWeekLabel = (dateStr) => {
                  const d = new Date(dateStr + "T00:00:00");
                  const day = d.getDay() || 7;
                  const monday = new Date(d);
                  monday.setDate(d.getDate() - day + 1);
                  const sunday = new Date(monday);
                  sunday.setDate(monday.getDate() + 6);
                  return `${monday.toLocaleDateString("es-ES", { day: "2-digit", month: "short" })} – ${sunday.toLocaleDateString("es-ES", { day: "2-digit", month: "short" })}`;
                };
                const byWeek = {};
                withDeadline.forEach(t => {
                  const wk = getWeekKey(t.deadline);
                  if (!byWeek[wk]) byWeek[wk] = [];
                  byWeek[wk].push(t);
                });
                return (
                  <div>
                    {Object.entries(byWeek).sort(([a], [b]) => a.localeCompare(b)).map(([wk, wTasks]) => {
                      const isCurrentWeek = getWeekKey(todayStr) === wk;
                      return (
                        <div key={wk} style={{ marginBottom: 24 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: isCurrentWeek ? COLORS.accent : COLORS.muted, letterSpacing: 2, textTransform: "uppercase", fontWeight: isCurrentWeek ? 700 : 400 }}>
                              {isCurrentWeek ? "📍 " : ""}{wk} · {getWeekLabel(wTasks[0].deadline)}
                            </div>
                            <div style={{ fontSize: 10, color: COLORS.muted }}>({wTasks.length} tarea{wTasks.length > 1 ? "s" : ""})</div>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingLeft: 16, borderLeft: `2px solid ${isCurrentWeek ? COLORS.accent : COLORS.border}` }}>
                            {wTasks.map(t => {
                              const days = daysUntil(t.deadline);
                              const barColor = t.status === "completado" ? COLORS.success : t.extended ? "#f97316" : days !== null && days < 0 ? COLORS.danger : days !== null && days <= 5 ? COLORS.accent : COLORS.success;
                              return (
                                <div key={t.id} onClick={() => { setEditTarget(t); setModal("editTask"); }}
                                  style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: "10px 14px", cursor: "pointer", borderLeft: `3px solid ${barColor}`, opacity: t.status === "completado" ? 0.6 : 1 }}>
                                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                                    <div>
                                      <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 3, textDecoration: t.status === "completado" ? "line-through" : "none" }}>{t.title}</div>
                                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                        <span style={{ fontSize: 11, color: COLORS.accent, fontWeight: 600 }}>{t.person}</span>
                                        <Tag label={STATUS_CONFIG[t.status]?.label} color={STATUS_CONFIG[t.status]?.color} />
                                      </div>
                                    </div>
                                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                                      <div style={{ fontSize: 12, color: barColor, fontWeight: 700 }}>{formatDate(t.deadline)}</div>
                                      <DeadlineBadge date={t.deadline} extended={t.extended} />
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              }

              // Timeline view
              const minDate = new Date(withDeadline[0].deadline + "T00:00:00");
              const maxDate = new Date(withDeadline[withDeadline.length-1].deadline + "T00:00:00");
              const startDate = new Date(Math.min(today.getTime(), minDate.getTime()));
              startDate.setDate(1);
              const endDate = new Date(maxDate);
              endDate.setMonth(endDate.getMonth() + 1);
              endDate.setDate(0);
              const totalDays = Math.ceil((endDate - startDate) / 86400000) + 1;
              const months = [];
              let cur = new Date(startDate);
              while (cur <= endDate) {
                const monthStart = new Date(cur.getFullYear(), cur.getMonth(), 1);
                const monthEnd = new Date(cur.getFullYear(), cur.getMonth() + 1, 0);
                const clampStart = new Date(Math.max(monthStart, startDate));
                const clampEnd = new Date(Math.min(monthEnd, endDate));
                const days = Math.ceil((clampEnd - clampStart) / 86400000) + 1;
                months.push({ label: monthStart.toLocaleDateString("es-ES", { month: "short", year: "2-digit" }), days, isCurrentMonth: monthStart.getMonth() === today.getMonth() && monthStart.getFullYear() === today.getFullYear() });
                cur.setMonth(cur.getMonth() + 1);
              }
              const todayOffset = Math.ceil((today - startDate) / 86400000);
              const todayPct = (todayOffset / totalDays) * 100;
              function getPct(dateStr) {
                const d = new Date(dateStr + "T00:00:00");
                return Math.min(100, Math.max(0, (Math.ceil((d - startDate) / 86400000) / totalDays) * 100));
              }
              const byPerson = {};
              withDeadline.forEach(t => { if (!byPerson[t.person]) byPerson[t.person] = []; byPerson[t.person].push(t); });

              return (
                <div style={{ overflowX: "auto" }}>
                  <div style={{ minWidth: 600 }}>
                    <div style={{ display: "flex", marginBottom: 2, marginLeft: 160 }}>
                      {months.map((m, i) => (
                        <div key={i} style={{ flex: m.days, textAlign: "center", fontSize: 10, color: m.isCurrentMonth ? COLORS.accent : COLORS.muted, fontFamily: "'DM Mono', monospace", letterSpacing: 1, textTransform: "uppercase", fontWeight: m.isCurrentMonth ? 700 : 400, borderLeft: i > 0 ? `1px solid ${COLORS.border}` : "none", paddingBottom: 6 }}>{m.label}</div>
                      ))}
                    </div>
                    {Object.entries(byPerson).map(([person, pTasks]) => (
                      <div key={person} style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: 11, color: COLORS.accent, fontWeight: 700, marginBottom: 6 }}>{person}</div>
                        {pTasks.map(task => {
                          const pct = getPct(task.deadline);
                          const days = daysUntil(task.deadline);
                          const barColor = task.status === "completado" ? COLORS.success : task.extended ? "#f97316" : days !== null && days < 0 ? COLORS.danger : days !== null && days <= 7 ? COLORS.accent : COLORS.success;
                          const taskStart = task.createdAt || todayStr;
                          const startPct = getPct(taskStart);
                          const barWidth = Math.max(1, pct - startPct);
                          return (
                            <div key={task.id} style={{ display: "flex", alignItems: "center", marginBottom: 6, gap: 8 }}>
                              <div onClick={() => { setEditTarget(task); setModal("editTask"); }}
                                style={{ width: 152, flexShrink: 0, fontSize: 11, color: COLORS.text, textAlign: "right", paddingRight: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "pointer" }}
                                title={task.title}>{task.title.length > 22 ? task.title.slice(0,22) + "…" : task.title}</div>
                              <div style={{ flex: 1, position: "relative", height: 24, background: COLORS.surface, borderRadius: 4, border: `1px solid ${COLORS.border}` }}>
                                <div style={{ position: "absolute", left: `${todayPct}%`, top: 0, bottom: 0, width: 2, background: COLORS.accent, zIndex: 2, opacity: 0.8 }} />
                                <div onClick={() => { setEditTarget(task); setModal("editTask"); }} style={{ position: "absolute", left: `${startPct}%`, width: `${barWidth}%`, top: 4, bottom: 4, background: barColor + "55", border: `1px solid ${barColor}`, borderRadius: 3, cursor: "pointer", opacity: task.status === "completado" ? 0.6 : 1 }} />
                              </div>
                              <div style={{ width: 48, flexShrink: 0, fontSize: 10, color: barColor, fontWeight: 700 }}>{formatDate(task.deadline)}</div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                    <div style={{ display: "flex", gap: 16, marginTop: 16, paddingTop: 12, borderTop: `1px solid ${COLORS.border}`, flexWrap: "wrap" }}>
                      {[["Hoy", COLORS.accent, "2px solid"], ["+7 días", COLORS.success, "1px solid"], ["≤7 días", COLORS.accent, "1px solid"], ["Vencida", COLORS.danger, "1px solid"], ["Alargada", "#f97316", "1px solid"], ["Completada", COLORS.success, "1px solid"]].map(([label, color, border]) => (
                        <div key={label} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: COLORS.muted }}>
                          <div style={{ width: label === "Hoy" ? 2 : 12, height: label === "Hoy" ? 12 : 12, borderRadius: label === "Hoy" ? 0 : 2, background: color + (label === "Hoy" ? "" : "55"), border: `${border} ${color}` }} />
                          {label}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Tab: KPIs */}
        {activeTab === "kpis" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div style={{ fontSize: 11, color: COLORS.muted, letterSpacing: 2, textTransform: "uppercase" }}>Rendimiento del equipo</div>
              <Btn variant="ghost" style={{ fontSize: 11 }} onClick={exportKPIReport}>⬇️ Exportar reporte</Btn>
            </div>
            {(() => {
              const today = new Date();
              today.setHours(0,0,0,0);

              const memberStats = members.map(m => {
                const mtasks = tasks.filter(t => t.person === m);
                const active = mtasks.filter(t => t.status !== "completado");
                const completed = mtasks.filter(t => t.status === "completado");
                const blocked = mtasks.filter(t => t.status === "bloqueado");
                const overdue = active.filter(t => t.deadline && new Date(t.deadline + "T00:00:00") < today);
                const total = mtasks.length;
                const completionRate = total > 0 ? Math.round((completed.length / total) * 100) : 0;

                // Media de cierre: solo con fecha real de "completado" (completedAt),
                // no con el historial (que mezcla otros eventos como fechas alargadas).
                // completedAt solo existe para tareas completadas desde que se añadió este campo,
                // así que es una media parcial hasta que haya más datos — se muestra el tamaño
                // de la muestra para que no parezca más precisa de lo que es.
                const completedWithExactDate = completed.filter(t => t.createdAt && t.completedAt);
                const avgDays = completedWithExactDate.length > 0
                  ? Math.round(completedWithExactDate.reduce((acc, t) => {
                      const created = new Date(t.createdAt + "T00:00:00");
                      const done = new Date(t.completedAt + "T00:00:00");
                      return acc + Math.max(0, (done - created) / 86400000);
                    }, 0) / completedWithExactDate.length)
                  : null;
                const avgDaysSample = completedWithExactDate.length;

                // Workload score (active tasks weighted by priority)
                const workload = active.reduce((acc, t) => {
                  const w = { alta: 3, media: 2, baja: 1 }[t.priority] || 1;
                  return acc + w;
                }, 0);

                const stale = staleTasks.filter(t => t.person === m).length;

                return { m, active: active.length, completed: completed.length, blocked: blocked.length, overdue: overdue.length, stale, total, completionRate, avgDays, avgDaysSample, workload };
              }).filter(s => s.total > 0).sort((a, b) => b.workload - a.workload);

              const maxWorkload = Math.max(...memberStats.map(s => s.workload), 1);

              return (
                <div>
                  {/* Summary cards — clicables: cada una lleva a Tareas ya filtrada */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10, marginBottom: 24 }}>
                    {[
                      { label: "Total tareas", value: tasks.length, color: COLORS.text, onClick: () => { setFilterPerson("todos"); setFilterVehicle("todos"); setSearch(""); setOnlyOverdue(false); setFilterStatus("__all__"); setActiveTab("tareas"); } },
                      { label: "Activas", value: tasks.filter(t => t.status !== "completado").length, color: COLORS.info, onClick: () => { setFilterPerson("todos"); setFilterVehicle("todos"); setSearch(""); setOnlyOverdue(false); setFilterStatus("todos"); setActiveTab("tareas"); } },
                      { label: "Completadas", value: tasks.filter(t => t.status === "completado").length, color: COLORS.success, onClick: () => { setFilterPerson("todos"); setFilterVehicle("todos"); setSearch(""); setOnlyOverdue(false); setFilterStatus("completado"); setActiveTab("tareas"); } },
                      { label: "Bloqueadas", value: tasks.filter(t => t.status === "bloqueado").length, color: COLORS.danger, onClick: () => { setFilterPerson("todos"); setFilterVehicle("todos"); setSearch(""); setOnlyOverdue(false); setFilterStatus("bloqueado"); setActiveTab("tareas"); } },
                      { label: "Vencidas", value: tasks.filter(t => t.deadline && t.status !== "completado" && new Date(t.deadline + "T00:00:00") < today).length, color: COLORS.danger, onClick: () => { setFilterPerson("todos"); setFilterVehicle("todos"); setSearch(""); setFilterStatus("todos"); setOnlyOverdue(true); setActiveTab("tareas"); } },
                    ].map((card, i) => (
                      <div key={i} onClick={card.onClick} style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: "14px 16px", textAlign: "center", cursor: "pointer", transition: "border-color .15s" }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = card.color}
                        onMouseLeave={e => e.currentTarget.style.borderColor = COLORS.border}>
                        <div style={{ fontSize: 28, fontWeight: 700, color: card.color, marginBottom: 4 }}>{card.value}</div>
                        <div style={{ fontSize: 11, color: COLORS.muted, letterSpacing: 0.5 }}>{card.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Gráfica de estado actual (todo en la misma escala: ahora mismo, no histórico) */}
                  <Card className="bg-surface-raised border border-surface-border mb-6">
                    <Text className="text-gray-400 text-xs uppercase tracking-wider mb-3">Estado actual por persona (activas / bloqueadas / vencidas)</Text>
                    <Text className="text-gray-600 text-xs mb-2">No incluye completadas: son un acumulado histórico y no son comparables con una foto de ahora mismo.</Text>
                    <BarChart
                      className="mt-2"
                      style={{ height: Math.max(220, memberStats.length * 36) }}
                      layout="vertical"
                      data={memberStats.map(s => ({ name: s.m.split(" ")[0], Activas: s.active, Bloqueadas: s.blocked, Vencidas: s.overdue }))}
                      index="name"
                      categories={["Activas", "Bloqueadas", "Vencidas"]}
                      colors={["blue", "amber", "red"]}
                      yAxisWidth={95}
                      showAnimation={true}
                    />
                  </Card>

                  {/* Per person KPIs — clic en la tarjeta filtra Tareas por esa persona */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {memberStats.map(s => (
                      <div key={s.m}
                        onClick={() => { setFilterPerson(s.m); setFilterStatus("todos"); setFilterVehicle("todos"); setSearch(""); setOnlyOverdue(false); setActiveTab("tareas"); }}
                        style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: "16px 20px", cursor: "pointer", transition: "border-color .15s" }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = COLORS.accent}
                        onMouseLeave={e => e.currentTarget.style.borderColor = COLORS.border}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>{s.m}</div>
                            <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 2 }}>{s.total} tareas totales</div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 22, fontWeight: 700, color: s.completionRate >= 70 ? COLORS.success : s.completionRate >= 40 ? COLORS.accent : COLORS.muted }}>
                              {s.completionRate}%
                            </div>
                            <div style={{ fontSize: 10, color: COLORS.muted }}>completado</div>
                          </div>
                        </div>

                        {/* Progress bar */}
                        <div style={{ height: 6, background: COLORS.border, borderRadius: 3, overflow: "hidden", marginBottom: 12 }}>
                          <div style={{ height: "100%", width: `${s.completionRate}%`, background: s.completionRate >= 70 ? COLORS.success : s.completionRate >= 40 ? COLORS.accent : COLORS.muted, borderRadius: 3, transition: "width .3s" }} />
                        </div>

                        {/* Stats row */}
                        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 12 }}>
                          <div style={{ fontSize: 12 }}><span style={{ color: COLORS.info, fontWeight: 600 }}>{s.active}</span> <span style={{ color: COLORS.muted }}>activas</span></div>
                          <div style={{ fontSize: 12 }}><span style={{ color: COLORS.success, fontWeight: 600 }}>{s.completed}</span> <span style={{ color: COLORS.muted }}>completadas</span></div>
                          {s.blocked > 0 && <div style={{ fontSize: 12 }}><span style={{ color: COLORS.danger, fontWeight: 600 }}>{s.blocked}</span> <span style={{ color: COLORS.muted }}>bloqueadas</span></div>}
                          {s.overdue > 0 && <div style={{ fontSize: 12 }}><span style={{ color: COLORS.danger, fontWeight: 600 }}>⚠️ {s.overdue}</span> <span style={{ color: COLORS.muted }}>vencidas</span></div>}
                          {s.stale > 0 && <div style={{ fontSize: 12 }}><span style={{ color: "#a78bfa", fontWeight: 600 }}>🕐 {s.stale}</span> <span style={{ color: COLORS.muted }}>sin actividad</span></div>}
                          {s.avgDays !== null && <div style={{ fontSize: 12 }} title={`Calculado sobre ${s.avgDaysSample} de ${s.completed} tareas completadas (las únicas con fecha de cierre registrada)`}><span style={{ color: COLORS.accent, fontWeight: 600 }}>{s.avgDays}d</span> <span style={{ color: COLORS.muted }}>media cierre ({s.avgDaysSample}/{s.completed})</span></div>}
                        </div>

                        {/* Workload bar */}
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ fontSize: 10, color: COLORS.muted, width: 60, flexShrink: 0 }}>Carga</div>
                          <div style={{ flex: 1, height: 4, background: COLORS.border, borderRadius: 2, overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${(s.workload / maxWorkload) * 100}%`, background: s.workload / maxWorkload > 0.7 ? COLORS.danger : s.workload / maxWorkload > 0.4 ? COLORS.accent : COLORS.success, borderRadius: 2 }} />
                          </div>
                          <div style={{ fontSize: 10, color: COLORS.muted, width: 30, textAlign: "right" }}>{s.workload}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Tab: Propuestas */}
        {activeTab === "propuestas" && (
          <div>
            <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 12 }}>
              Tareas e incidencias detectadas en tu correo. Acepta para crearlas (o anotarlas en la tarea existente) o descarta.
            </div>
            {proposals.length === 0 && (
              <div style={{ padding: 30, textAlign: "center", color: COLORS.muted, border: `1px dashed ${COLORS.border}`, borderRadius: 8 }}>
                No hay propuestas pendientes.
              </div>
            )}
            {proposals.map(p => {
              const target = p.task_id ? tasks.find(t => t.id === p.task_id) : null;
              const kindColor = p.kind === "incidencia" ? COLORS.danger : p.kind === "actualizacion" ? COLORS.info : COLORS.accent;
              return (
                <div key={p.id} style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderLeft: `3px solid ${kindColor}`, borderRadius: 8, padding: 12, marginBottom: 10 }}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 6, fontSize: 10, letterSpacing: 1, textTransform: "uppercase" }}>
                    <span style={{ color: kindColor, fontWeight: 700 }}>{p.kind === "actualizacion" ? "Actualización" : p.kind}</span>
                    {p.project && <span style={{ color: COLORS.muted }}>· {p.project}</span>}
                    {p.person && <span style={{ color: COLORS.muted }}>· {p.person}</span>}
                    {p.deadline && <span style={{ color: COLORS.muted }}>· {formatDate(p.deadline)}</span>}
                  </div>
                  <div style={{ fontSize: 15, color: "#fff", fontWeight: 600, marginBottom: 4 }}>{p.title}</div>
                  {target && <div style={{ fontSize: 11, color: COLORS.info, marginBottom: 4 }}>→ se anotará en: {target.title}</div>}
                  {p.reason && <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 4 }}>{p.reason}</div>}
                  {p.waiting_for && <div style={{ fontSize: 11, color: "#f5a623", marginBottom: 4 }}>⏳ Espera: {p.waiting_for}</div>}
                  <div style={{ fontSize: 11, color: COLORS.muted, marginBottom: 10, opacity: 0.75 }}>✉ {p.subject} · {(p.sender || "").split("@")[0]}</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Btn style={{ fontSize: 11, padding: "6px 12px" }} onClick={() => acceptProposal(p)}>Aceptar</Btn>
                    <Btn variant="ghost" style={{ fontSize: 11, padding: "6px 12px" }} onClick={() => setProposalStatus(p.id, "descartada")}>Descartar</Btn>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab: Equipo */}
        {activeTab === "equipo" && (
          <div>
            {members.length === 0 ? (
              <div style={{ textAlign: "center", padding: 60, color: COLORS.muted }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>👤</div>
                <div style={{ fontSize: 14, marginBottom: 18 }}>Aún no hay nadie en el equipo</div>
                <Btn onClick={() => setModal("addMember")}>+ Añadir persona</Btn>
              </div>
            ) : (
              <div>
                {/* Org Chart */}
                {(() => {
                  const ORG = [
                    {
                      group: "Dirección",
                      color: COLORS.accent,
                      members: [
                        { name: "Carlos Garces", role: "Jefe MHE", area: "Material Handling Engineering", scope: "Coordinación interdepartamental · Gestión de proyectos · Door-to-Door" }
                      ]
                    },
                    {
                      group: "Línea M0 — 6 JPH",
                      color: COLORS.info,
                      members: [
                        { name: "Juanjo Lozano", role: "Ingeniero MHE", area: "M0 completa", scope: "Procesos · Facilities · Layouts · Medios" }
                      ]
                    },
                    {
                      group: "Línea M1 — 20 JPH",
                      color: "#a78bfa",
                      members: [
                        { name: "Javier Rey", role: "Ingeniero MHE", area: "Trim & Chassis M1", scope: "Procesos · Layouts · WebPicking · P2L · Kitting · S700" },
                        { name: "Christian Chavez", role: "Ingeniero MHE", area: "Trim & Chassis M1", scope: "Procesos · Layouts · Soporte S400/S700" },
                        { name: "Román Torres", role: "Ingeniero MHE", area: "Soldadura & Pintura M1", scope: "STOM · RD1215 · Medios · Retornables · S400 Premium" }
                      ]
                    },
                    {
                      group: "Métodos & Tiempos",
                      color: COLORS.success,
                      members: [
                        { name: "Albert Mellado", role: "MTM", area: "Ambas líneas", scope: "Rutas de suministro · Tiempos operativas · Equilibrados · Sinergias" },
                        { name: "Jaume Guasch", role: "MTM", area: "Ambas líneas", scope: "Rutas de suministro · Tiempos operativas · Equilibrados · Devaning" }
                      ]
                    },
                    {
                      group: "Keymans — Soporte Ambas Líneas",
                      color: "#f97316",
                      members: [
                        { name: "Alberto Bonilla", role: "Keyman", area: "M0 + M1", scope: "Nuevos modelos · Decanting · Etiquetas · Cambios de diseño · Descargas" },
                        { name: "Francisco Nin", role: "Keyman", area: "M0 + M1", scope: "Nuevos modelos · Decanting · Etiquetas · Cambios de diseño · Descargas" }
                      ]
                    },
                    {
                      group: "Sistemas & Data",
                      color: "#ec4899",
                      members: [
                        { name: "Adriana Murillo", role: "Data Engineer", area: "Compartida", scope: "SGA · Master Data · Implantación sistemas · LES · Data maestros" }
                      ]
                    },
                    {
                      group: "Kaizen",
                      color: COLORS.accentDim,
                      members: [
                        { name: "Nacho (Kaizen)", role: "Líder Kaizen", area: "Ambas líneas", scope: "Mejora continua · Implantación física layouts · Medios · Serigrafiado" }
                      ]
                    },
                    {
                      group: "CYP — Ingeniería Externa",
                      color: "#06b6d4",
                      members: [
                        { name: "CYP", role: "Ingeniería externa (Amaru Ruiz, responsable)", area: "Soporte a Body y Trim", scope: "Apoyo a Javier Rey y Román Torres · Asignable como equipo interno" }
                      ]
                    }
                  ];

                  return (
                    <div>
                      {ORG.map((group, gi) => (
                        <div key={gi} style={{ marginBottom: 24 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                            <div style={{ width: 3, height: 20, background: group.color, borderRadius: 2 }} />
                            <div style={{ fontSize: 11, fontFamily: "'DM Mono', monospace", color: group.color, letterSpacing: 2, textTransform: "uppercase", fontWeight: 700 }}>{group.group}</div>
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 10 }}>
                            {group.members.map(m => {
                              const mtasks = tasks.filter(t => t.person === m.name);
                              const open = mtasks.filter(t => t.status !== "completado").length;
                              const blocked = mtasks.filter(t => t.status === "bloqueado").length;
                              const completed = mtasks.filter(t => t.status === "completado").length;
                              const isExpanded = expandedMember === m.name;
                              const isMember = members.includes(m.name);
                              return (
                                <div key={m.name} style={{
                                  background: COLORS.surface,
                                  border: `1px solid ${isExpanded ? group.color : COLORS.border}`,
                                  borderRadius: 8, padding: 16,
                                  borderLeft: `3px solid ${group.color}`,
                                  opacity: isMember ? 1 : 0.5
                                }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                    <div>
                                      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{m.name}</div>
                                      <div style={{ fontSize: 11, color: group.color, fontWeight: 600, marginBottom: 2 }}>{m.role}</div>
                                      <div style={{ fontSize: 11, color: COLORS.muted }}>{m.area}</div>
                                    </div>
                                    <button onClick={() => setExpandedMember(isExpanded ? null : m.name)}
                                      style={{ background: "transparent", border: "none", cursor: "pointer", color: COLORS.muted, fontSize: 14, padding: 0 }}>
                                      {isExpanded ? "▲" : "▼"}
                                    </button>
                                  </div>

                                  {isExpanded && (
                                    <div style={{ marginTop: 12, borderTop: `1px solid ${COLORS.border}`, paddingTop: 12 }}>
                                      <div style={{ fontSize: 11, color: COLORS.muted, lineHeight: 1.7, marginBottom: 10 }}>{m.scope}</div>
                                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                                        <span style={{ fontSize: 11, color: COLORS.text }}><strong>{open}</strong> activas</span>
                                        {blocked > 0 && <span style={{ fontSize: 11, color: COLORS.danger }}>⚠️ {blocked} bloqueada{blocked > 1 ? "s" : ""}</span>}
                                        {completed > 0 && <span style={{ fontSize: 11, color: COLORS.success }}>✅ {completed} completada{completed > 1 ? "s" : ""}</span>}
                                      </div>
                                      {mtasks.filter(t => t.status !== "completado").slice(0, 5).map(t => (
                                        <div key={t.id} style={{ fontSize: 11, color: COLORS.muted, padding: "3px 0", borderTop: `1px solid ${COLORS.border}33`, display: "flex", gap: 6 }}>
                                          <span style={{ color: STATUS_CONFIG[t.status]?.color, flexShrink: 0 }}>●</span>
                                          <span>{t.title.length > 50 ? t.title.slice(0,50) + "…" : t.title}</span>
                                        </div>
                                      ))}
                                      {open > 5 && <div style={{ fontSize: 10, color: COLORS.muted, marginTop: 4 }}>+{open-5} más...</div>}
                                      {completed > 0 && (
                                        <div style={{ marginTop: 8 }}>
                                          <div style={{ fontSize: 10, color: COLORS.success, letterSpacing: 1, textTransform: "uppercase", marginBottom: 4 }}>Completadas</div>
                                          {mtasks.filter(t => t.status === "completado").map(t => (
                                            <div key={t.id} style={{ fontSize: 11, color: COLORS.muted, padding: "2px 0", textDecoration: "line-through" }}>{t.title.length > 50 ? t.title.slice(0,50) + "…" : t.title}</div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                      <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${COLORS.border}` }}>
                        <Btn variant="ghost" style={{ fontSize: 11 }} onClick={() => setModal("addMember")}>+ Añadir persona</Btn>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {modal === "addMember" && (
        <Modal onClose={() => setModal(null)}>
          <MemberForm onSave={addMember} onCancel={() => setModal(null)} />
        </Modal>
      )}
      {modal === "addTask" && (
        <Modal onClose={() => setModal(null)}>
          <TaskForm members={members} onSave={addTask} onCancel={() => setModal(null)} />
        </Modal>
      )}
      {modal === "editTask" && editTarget && (
        <Modal onClose={() => { setModal(null); setEditTarget(null); }}>
          <TaskForm members={members} initial={editTarget} onSave={updateTask} onCancel={() => { setModal(null); setEditTarget(null); }} onDelete={() => { deleteTask(editTarget.id); setModal(null); setEditTarget(null); }} />
        </Modal>
      )}
    </div>
  );
}
