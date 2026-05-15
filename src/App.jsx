import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Dumbbell, CalendarDays, TrendingUp, CheckCircle2, PlusCircle, Save, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const INITIAL_PROGRAM = [
  {
    name: "Push",
    subtitle: "Squat focus + petto/spalle",
    exercises: [
      { block: "Warm-up", name: "Mobilità + attivazione + ramp squat", sets: "—", reps: "10-12’", plannedLoad: "", notes: "Caviglia, anca, T-spine" },
      { block: "Isometria", name: "Standing Iso Calf Raise", sets: 3, reps: "30-45”", plannedLoad: "", notes: "Carico medio-alto" },
      { block: "Pliometria", name: "Pogo Jumps", sets: 3, reps: "15-20 contatti", plannedLoad: "BW", notes: "Reattività, poco impatto" },
      { block: "Forza Main", name: "Box Squat", sets: 4, reps: "6", plannedLoad: "", notes: "RPE ~7" },
      { block: "Forza Tendinea", name: "Standing Calf Raise pesante", sets: 3, reps: "6", plannedLoad: "", notes: "Lento: 3” eccentrica" },
      { block: "Lower Accessory", name: "Split Squat", sets: 3, reps: "6 / lato", plannedLoad: "", notes: "Controllato" },
      { block: "Glute Stability", name: "Abduzione macchina/cavo/band", sets: 3, reps: "12", plannedLoad: "", notes: "Focus glute med" },
      { block: "Petto", name: "Bench Press o Chest Press", sets: 3, reps: "8", plannedLoad: "", notes: "Forza controllata" },
      { block: "Petto", name: "Incline DB Press", sets: 3, reps: "10", plannedLoad: "", notes: "ROM fluido" },
      { block: "Spalle", name: "Seated DB Shoulder Press", sets: 3, reps: "8", plannedLoad: "", notes: "Non grindare" },
      { block: "Spalle", name: "Alzate Laterali", sets: 3, reps: "12", plannedLoad: "", notes: "Controllo" },
      { block: "Core", name: "Dead Bug", sets: 2, reps: "10 / lato", plannedLoad: "BW", notes: "Lento e preciso" },
      { block: "Core", name: "Reverse Crunch", sets: 2, reps: "10", plannedLoad: "BW", notes: "Retroversione bacino" },
    ],
  },
  {
    name: "Pull",
    subtitle: "Hinge focus + schiena/braccia",
    exercises: [
      { block: "Warm-up", name: "Mobilità + attivazione + ramp deadlift", sets: "—", reps: "10’", plannedLoad: "", notes: "Anca, caviglia, dorsale" },
      { block: "Isometria", name: "Seated Iso Calf Raise", sets: 3, reps: "30-45”", plannedLoad: "", notes: "Focus soleo" },
      { block: "Pliometria", name: "Ankle Hops", sets: 3, reps: "15-20 contatti", plannedLoad: "BW", notes: "Elasticità tendinea" },
      { block: "Forza Main", name: "Deadlift", sets: 4, reps: "5", plannedLoad: "", notes: "Tecnico, no grind" },
      { block: "Hip Dominant", name: "Hip Thrust", sets: 3, reps: "6", plannedLoad: "", notes: "Glutei" },
      { block: "Forza Tendinea", name: "Seated Calf Raise pesante", sets: 3, reps: "6", plannedLoad: "", notes: "Controllato" },
      { block: "Glute Stability", name: "Abduzione macchina/cavo/band", sets: 2, reps: "12", plannedLoad: "", notes: "Stabilità bacino" },
      { block: "Schiena", name: "Lat Machine", sets: 3, reps: "8", plannedLoad: "", notes: "Vertical pull" },
      { block: "Schiena", name: "Rematore", sets: 3, reps: "10", plannedLoad: "", notes: "Scapole controllate" },
      { block: "Bicipiti", name: "Curl bilanciere/manubri", sets: 3, reps: "8", plannedLoad: "", notes: "Nessun cheating" },
      { block: "Tricipiti", name: "Pushdown corda", sets: 3, reps: "12", plannedLoad: "", notes: "Fluido" },
      { block: "Core", name: "Pallof Press", sets: 2, reps: "10 / lato", plannedLoad: "", notes: "Anti-rotazione" },
      { block: "Core", name: "Suitcase Carry", sets: 2, reps: "20-30m / lato", plannedLoad: "", notes: "Stabilità laterale" },
    ],
  },
];

const STORAGE_KEY = "andrea_gym_tracker_v1";

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { program: INITIAL_PROGRAM, logs: [] };
    return JSON.parse(saved);
  } catch {
    return { program: INITIAL_PROGRAM, logs: [] };
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function latestLoadForExercise(logs, exerciseName) {
  const entries = logs
    .flatMap((log) => log.entries.map((entry) => ({ ...entry, date: log.date })))
    .filter((entry) => entry.name === exerciseName && entry.actualLoad !== "")
    .sort((a, b) => b.date.localeCompare(a.date));
  return entries[0]?.actualLoad ?? "";
}

function trendData(logs, exerciseName) {
  return logs
    .flatMap((log) => log.entries.map((entry) => ({ date: log.date, name: entry.name, load: Number(String(entry.actualLoad).replace(",", ".")) })))
    .filter((entry) => entry.name === exerciseName && Number.isFinite(entry.load))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export default function GymProgressTrackerPWA() {
  const [state, setState] = useState(loadState);
  const [activeSessionIndex, setActiveSessionIndex] = useState(0);
  const [screen, setScreen] = useState("workout");
  const activeSession = state.program[activeSessionIndex];

  const [workoutDate, setWorkoutDate] = useState(todayISO());
  const [currentEntries, setCurrentEntries] = useState(() =>
    INITIAL_PROGRAM[0].exercises.map((ex) => ({
      ...ex,
      actualLoad: "",
      plannedLoad: ex.plannedLoad || "",
      progressionAction: "maintain",
      completed: false,
      sessionNote: "",
    }))
  );

  function switchSession(index) {
    setActiveSessionIndex(index);
    const session = state.program[index];
    setCurrentEntries(
      session.exercises.map((ex) => ({
        ...ex,
        actualLoad: latestLoadForExercise(state.logs, ex.name),
        plannedLoad: ex.plannedLoad || latestLoadForExercise(state.logs, ex.name),
        progressionAction: "maintain",
        completed: false,
        sessionNote: "",
      }))
    );
  }

  function updateEntry(index, patch) {
    setCurrentEntries((entries) => entries.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)));
  }

  function saveWorkout() {
    const newLog = {
      id: crypto.randomUUID(),
      date: workoutDate,
      session: activeSession.name,
      entries: currentEntries,
    };
    const nextState = { ...state, logs: [...state.logs, newLog] };
    setState(nextState);
    saveState(nextState);
    setScreen("history");
  }

  function resetDemoData() {
    const nextState = { program: INITIAL_PROGRAM, logs: [] };
    setState(nextState);
    saveState(nextState);
    switchSession(0);
    setScreen("workout");
  }

  const selectableExercises = useMemo(() => {
    const names = [...new Set(state.program.flatMap((s) => s.exercises.map((e) => e.name)))];
    return names.filter((name) => !name.toLowerCase().includes("mobilità"));
  }, [state.program]);

  const [selectedExercise, setSelectedExercise] = useState("Box Squat");
  const chartData = trendData(state.logs, selectedExercise);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 pb-24">
      <div className="mx-auto max-w-md space-y-4">
        <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="pt-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Andrea Gym Lab</p>
              <h1 className="text-3xl font-bold leading-tight">Progress Tracker</h1>
            </div>
            <div className="rounded-2xl bg-cyan-400/10 p-3 text-cyan-300 shadow-lg shadow-cyan-950/40">
              <Dumbbell size={28} />
            </div>
          </div>
          <p className="mt-2 text-sm text-slate-400">Scheda Push/Pull, carichi reali, flag di progressione e storico locale sul tuo iPhone.</p>
        </motion.header>

        <nav className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-900 p-1">
          {[
            ["workout", "Oggi", CalendarDays],
            ["program", "Scheda", Dumbbell],
            ["history", "Trend", TrendingUp],
          ].map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setScreen(key)}
              className={`flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-sm transition ${screen === key ? "bg-cyan-400 text-slate-950" : "text-slate-400"}`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </nav>

        {screen === "workout" && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            <Card className="border-slate-800 bg-slate-900 text-slate-100 rounded-xl overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <div className="flex gap-2">
                  {state.program.map((session, index) => (
                    <Button key={session.name} onClick={() => switchSession(index)} className={`flex-1 rounded-xl ${activeSessionIndex === index ? "bg-cyan-400 text-slate-950 hover:bg-cyan-300" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
                      {session.name}
                    </Button>
                  ))}
                </div>
                <label className="text-sm text-slate-400">
                  Data allenamento
                  <input value={workoutDate} onChange={(e) => setWorkoutDate(e.target.value)} type="date" className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-slate-100" />
                </label>
              </CardContent>
            </Card>

            <div className="space-y-2">
              {currentEntries.map((exercise, index) => (
                <Card key={`${exercise.name}-${index}`} className="border-slate-800 bg-slate-900 text-slate-100 rounded-xl overflow-hidden">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="rounded-full bg-slate-800 px-2 py-1 text-xs text-cyan-300">{exercise.block}</span>
                        <h3 className="mt-2 text-lg font-semibold leading-snug">{exercise.name}</h3>
                        <p className="text-sm text-slate-400">{exercise.sets} serie × {exercise.reps}</p>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <div>
                            <p className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">Target</p>
                            <input
                              inputMode="decimal"
                              placeholder="kg"
                              value={exercise.plannedLoad}
                              onChange={(e) => updateEntry(index, { plannedLoad: e.target.value })}
                              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                            />
                          </div>

                          <div>
                            <p className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">Effettivo</p>
                            <input
                              inputMode="decimal"
                              placeholder="kg"
                              value={exercise.actualLoad}
                              onChange={(e) => updateEntry(index, { actualLoad: e.target.value })}
                              className="w-full rounded-lg border-2 border-cyan-500 bg-slate-950 px-3 py-2 text-lg font-bold text-cyan-200"
                            />
                          </div>
                        </div>
                        {exercise.notes && <p className="mt-1 text-xs text-slate-500">{exercise.notes}</p>}
                      </div>
                      <button onClick={() => updateEntry(index, { completed: !exercise.completed })} className={exercise.completed ? "text-emerald-300" : "text-slate-600"}>
                        <CheckCircle2 size={26} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs text-slate-400">Progressione
                        <select
                          value={exercise.progressionAction}
                          onChange={(e) => updateEntry(index, { progressionAction: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm text-slate-100"
                        >
                          <option value="maintain">Mantieni</option>
                          <option value="increase">Aumenta</option>
                          <option value="decrease">Riduci</option>
                          <option value="technique">Tecnica da rivedere</option>
                        </select>
                      </label>
                      
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-400">
                      <span>Ultimo carico noto</span>
                      <span className="font-semibold text-cyan-300">{latestLoadForExercise(state.logs, exercise.name) || "—"} kg</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Button onClick={saveWorkout} className="sticky bottom-4 z-10 w-full rounded-2xl bg-cyan-400 py-6 text-lg font-bold text-slate-950 hover:bg-cyan-300 shadow-xl shadow-cyan-950/40">
              <Save className="mr-2" /> Salva seduta
            </Button>
          </motion.section>
        )}

        {screen === "program" && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            {state.program.map((session) => (
              <Card key={session.name} className="border-slate-800 bg-slate-900 text-slate-100 rounded-xl overflow-hidden">
                <CardContent className="p-4">
                  <h2 className="text-xl font-bold">{session.name}</h2>
                  <p className="mb-3 text-sm text-slate-400">{session.subtitle}</p>
                  <div className="space-y-2">
                    {session.exercises.map((exercise, index) => (
                      <div key={index} className="rounded-xl bg-slate-950 p-3">
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="text-xs text-cyan-300">{exercise.block}</p>
                            <p className="font-medium">{exercise.name}</p>
                          </div>
                          <p className="shrink-0 text-sm text-slate-400">{exercise.sets} × {exercise.reps}</p>
                        </div>
                        {exercise.notes && <p className="mt-1 text-xs text-slate-500">{exercise.notes}</p>}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </motion.section>
        )}

        {screen === "history" && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            <Card className="border-slate-800 bg-slate-900 text-slate-100 rounded-xl overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <label className="text-sm text-slate-400">Esercizio da analizzare
                  <select value={selectedExercise} onChange={(e) => setSelectedExercise(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-slate-100">
                    {selectableExercises.map((name) => <option key={name}>{name}</option>)}
                  </select>
                </label>
                <div className="h-64 rounded-2xl bg-slate-950 p-3">
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="load" strokeWidth={3} dot />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-center text-sm text-slate-500">Nessun dato ancora. Salva qualche seduta e il grafico prenderà vita.</div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-800 bg-slate-900 text-slate-100 rounded-xl overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">Ultime sedute</h2>
                  <Button onClick={resetDemoData} className="rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"><RotateCcw size={16} /></Button>
                </div>
                <div className="mt-3 space-y-2">
                  {state.logs.length === 0 && <p className="text-sm text-slate-500">Lo storico è ancora vuoto.</p>}
                  {[...state.logs].reverse().slice(0, 8).map((log) => (
                    <div key={log.id} className="rounded-xl bg-slate-950 p-3">
                      <div className="flex justify-between">
                        <p className="font-semibold">{log.session}</p>
                        <p className="text-sm text-slate-400">{log.date}</p>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{log.entries.filter((e) => e.completed).length}/{log.entries.length} esercizi completati · {log.entries.filter((e) => e.progressionAction === "increase").length} flag aumento</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.section>
        )}
      </div>
    </div>
  );
}
