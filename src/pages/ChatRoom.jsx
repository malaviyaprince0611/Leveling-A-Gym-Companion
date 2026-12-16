import { useState, useRef, useEffect } from "react";
import { ArrowLeft, Send, User, Sparkles, Zap, MessageSquare, Trash2, Check } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { coachProviders } from "@/lib/offlineCoachProvider";
import { getAgeBand } from "@/lib/growthTypes";
import { chatDB, getQuestPeriod, growthDB, habitDB, supplementDB } from "@/lib/localDatabase";
import { getPersona } from "@/lib/aiPersonas";
import { usageAnalytics } from "@/lib/usageAnalytics";
import { getTodayActivity } from "@/lib/activityHealth";
import { getWorkoutHistory } from "@/lib/workoutUtils";
import { getCoachRuntimeStatus, isMalformedOnDeviceReply, isOnDeviceCoachEnabled } from "@/lib/onDeviceCoach";
import { bodyStatsHistoryDB } from "@/lib/localDatabase";
import { getLocalDateKey, getNutritionEntries } from "@/lib/foodDatabase";
import { getTrainingDays, getTrainingMode, WEEKDAYS } from "@/lib/trainingSchedule";
import { getCalorieGoalBlockReason, getDailyCalorieGoal, getProteinGoal } from "@/lib/calorieGoals";
import { getScheduledWorkout } from "@/lib/trainingProgram";
import { questTemplates } from "@/lib/growthTemplates";
import { proposeGoalFromRequest } from "@/lib/coachGoalAction";
const ChatRoom = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { personaId } = useParams();
    const persona = getPersona(personaId);
    const PersonaIcon = persona.icon;
    const auth = useAuth();
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState([]);
    const [isTyping, setIsTyping] = useState(false);
    const scrollRef = useRef(null);
    const messagesRef = useRef([]);
    const responseQueueRef = useRef([]);
    const processingRef = useRef(false);
    const responseTimerRef = useRef(null);
    const chatGenerationRef = useRef(0);
    const [onDeviceEnabled] = useState(isOnDeviceCoachEnabled);
    const [coachStatus, setCoachStatus] = useState(getCoachRuntimeStatus);
    const activeWorkoutContext = location.state?.activeWorkout;
    const buildActivityContext = () => {
        const today = getTodayActivity();
        const sessions = getWorkoutHistory().filter(item => Date.now() - new Date(item.date).getTime() < 7 * 86400000);
        const trainingDays = getTrainingDays(auth.profile?.gymFrequency || (auth.profile?.activityLevel === "Beginner" ? 3 : auth.profile?.activityLevel === "Advanced" ? 5 : 4));
        const scheduledWorkout = getScheduledWorkout(trainingDays, new Date().getDay(), getTrainingMode());
        const isScheduledTrainingDay = Boolean(scheduledWorkout);
        const schedule = trainingDays.length
            ? WEEKDAYS.filter(day => trainingDays.includes(day.index)).map(day => day.short).join(", ")
            : "no training days selected";
        const lines = [
            today?.steps != null ? `Steps: ${today.steps}` : "Steps: not synced",
            today?.activeMinutes != null ? `Recorded exercise minutes: ${today.activeMinutes}` : "Exercise minutes: not synced",
            today?.activeCaloriesKcal != null ? `Device-reported active calories: ${today.activeCaloriesKcal} kcal` : "Device active calories: not synced",
            today?.sleepHours != null ? `Sleep last night: ${today.sleepHours} hours` : "Sleep last night: not synced",
            `Logged workouts in last 7 days: ${sessions.length}`,
            `Saved weekly schedule: ${schedule}; today is a ${isScheduledTrainingDay ? "planned training" : "rest"} day`,
            scheduledWorkout ? `Today's planned focus: ${scheduledWorkout.focus}` : "Today's plan: recovery; no makeup session is scheduled",
            `Equipment setting: ${getTrainingMode() === "home" ? "home/bodyweight" : "gym"}`,
            `Habits today: ${habitDB.getAll().filter(habit => !habit.isBad && habit.tab === "Good" && habit.completionHistory?.includes(getLocalDateKey())).length}/${habitDB.getAll().filter(habit => !habit.isBad && habit.tab === "Good").length} positive habits checked off`,
            ...(activeWorkoutContext ? [`In-progress session: ${activeWorkoutContext.name} — ${activeWorkoutContext.exercises.filter(exercise => exercise.completed >= exercise.sets).length}/${activeWorkoutContext.exercises.length} exercises marked complete`] : []),
            today ? `Activity source: ${today.source}` : "No wearable data saved today",
        ];
        return lines.join("\n");
    };
    const buildPersonalCoachContext = () => {
        const workouts = getWorkoutHistory().slice(-4);
        const savedWorkouts = workouts.map(workout => {
            const completed = workout.exercises.filter(exercise => exercise.completed || exercise.sets.length > 0);
            const exerciseNotes = completed.slice(0, 5).map(exercise => {
                const reps = exercise.sets.reduce((sum, set) => sum + (set.reps || 0), 0);
                const knownLoads = exercise.sets.map(set => set.weight).filter(weight => weight > 0);
                return workout.type === "Cardio"
                    ? `${exercise.name} (${exercise.durationMinutes ?? 0} min)`
                    : `${exercise.name} (${exercise.sets.length || exercise.targetSets} sets, ${reps || exercise.targetReps * exercise.targetSets} planned/recorded reps${knownLoads.length ? `, up to ${Math.max(...knownLoads)} kg` : ", external load not recorded"})`;
            }).join(", ");
            return `${workout.workoutName}: ${exerciseNotes || `${completed.length} completed exercises`}, ${workout.duration} min (${new Date(workout.date).toLocaleDateString()})`;
        });
        const inProgress = activeWorkoutContext
            ? `In-progress ${activeWorkoutContext.name}: ${activeWorkoutContext.exercises.map(exercise => `${exercise.name} ${exercise.sets}×${activeWorkoutContext.type === "Cardio" ? `${exercise.durationMinutes ?? exercise.reps} min` : `${exercise.reps} reps`}${exercise.completed >= exercise.sets ? " (done)" : ""}`).join(", ")}`
            : "";
        const recentWorkouts = [inProgress, ...savedWorkouts].filter(Boolean).join("; ") || "No workout sessions logged yet.";
        const since = getLocalDateKey(new Date(Date.now() - 7 * 86400000));
        const foodEntries = getNutritionEntries();
        const recentFoods = foodEntries
            .filter(food => food.checked && (food.date || "") >= since)
            .slice(-6)
            .map(food => `${food.name} (${food.calories} kcal, ${food.protein} g protein; recorded entry)`)
            .join("; ");
        const todayFoods = foodEntries.filter(food => food.checked && food.date === getLocalDateKey());
        const todayCalories = todayFoods.reduce((sum, food) => sum + (food.calories || 0), 0);
        const todayProtein = todayFoods.reduce((sum, food) => sum + (food.protein || 0), 0);
        const todaySupplements = auth.profile && auth.profile.age >= 18 ? supplementDB.getByDate(getLocalDateKey()).filter(item => item.taken) : [];
        const supplementProtein = todaySupplements.filter(item => item.category === "protein").reduce((sum, item) => sum + (item.proteinGrams || 0), 0);
        const creatineLogged = todaySupplements.filter(item => item.category === "creatine").reduce((sum, item) => sum + (item.creatineGrams || 0), 0);
        const calorieGoal = getDailyCalorieGoal(auth.profile);
        const proteinGoal = getProteinGoal(auth.profile);
        const todayFuel = calorieGoal
            ? `Today so far: ${Math.round(todayCalories)}/${calorieGoal.targetCalories} estimated kcal (${calorieGoal.mode} goal); ${Math.round(todayProtein + supplementProtein)}/${proteinGoal || 0} g protein logged from food and protein-label grams.`
            : auth.profile && auth.profile.age < 18
                ? `Today so far: ${todayFoods.length} foods logged; no calorie target is used for users under 18.`
                : `Today so far: ${Math.round(todayCalories)} estimated kcal and ${Math.round(todayProtein + supplementProtein)} g protein logged from food and label grams. ${getCalorieGoalBlockReason(auth.profile) || "No calorie target until valid adult measurements are saved."}`;
        const ageBand = getAgeBand(auth.profile?.age || 18);
        const trainingDays = getTrainingDays(auth.profile?.gymFrequency || (auth.profile?.activityLevel === "Beginner" ? 3 : auth.profile?.activityLevel === "Advanced" ? 5 : 4));
        const stats = bodyStatsHistoryDB.getAll().slice(-4);
        const validHeight = auth.profile?.height && auth.profile.height >= 120 && auth.profile.height <= 230 ? auth.profile.height : null;
        const validWeight = auth.profile?.weight && auth.profile.weight >= 30 && auth.profile.weight <= 350 ? auth.profile.weight : null;
        const currentBmi = ageBand === "adult" && validHeight && validWeight ? (validWeight / ((validHeight / 100) ** 2)).toFixed(1) : null;
        const previousWeight = stats.length >= 2 ? stats[stats.length - 2].weight : null;
        const loggedTrend = previousWeight !== null && validWeight !== null
            ? `Last saved change: ${previousWeight} kg to ${validWeight} kg (${validWeight - previousWeight > 0 ? "+" : ""}${(validWeight - previousWeight).toFixed(1)} kg)`
            : "A weight trend needs at least two dated measurements";
        const bodyStats = ageBand === "adult"
            ? [`Current profile: ${validHeight ? `${validHeight} cm` : "height not saved"}, ${validWeight ? `${validWeight} kg` : "weight not saved"}`, currentBmi ? `BMI ${currentBmi} (screening estimate only, not a training target)` : "BMI unavailable", loggedTrend, `Recent dated entries: ${stats.map(entry => `${entry.date} ${entry.weight} kg${entry.height ? ` / ${entry.height} cm` : ""}`).join("; ") || "none"}`].join(". ")
            : undefined;
        const preferences = [
            `${trainingDays.length} selected training days per week`,
            `training days: ${WEEKDAYS.filter(day => trainingDays.includes(day.index)).map(day => day.name).join(", ") || "none"}`,
            `saved weekly focus: ${WEEKDAYS.map(day => `${day.short} ${getScheduledWorkout(trainingDays, day.index, getTrainingMode())?.focus || "rest"}`).join("; ")}`,
            `equipment: ${getTrainingMode() === "home" ? "home/bodyweight" : "gym"}`,
            auth.profile?.workoutDayType && auth.profile.workoutDayType !== "other" ? `current focus: ${auth.profile.workoutDayType}` : "",
        ].filter(Boolean).join("; ");
        const growthState = growthDB.getState();
        const activeGoals = growthState.goals.filter(goal => !goal.completedAt);
        const recentCompletions = growthState.completions.filter(item => {
            const age = Date.now() - new Date(item.completedAt).getTime();
            return age >= 0 && age <= 7 * 86400000;
        });
        const completionCounts = recentCompletions.reduce((counts, item) => {
            counts[item.domain] = (counts[item.domain] || 0) + 1;
            return counts;
        }, {});
        const activeGoalSummary = activeGoals.length
            ? activeGoals.slice(0, 8).map(goal => `${goal.domain}: ${goal.title} (${goal.cadence})`).join("; ")
            : "none saved";
        const questSummary = Object.entries(completionCounts).length
            ? Object.entries(completionCounts).map(([domain, count]) => `${domain}: ${count} quest${count === 1 ? "" : "s"}`).join("; ")
            : "no quest completions saved in the last 7 days";
        const completedQuestKeys = new Set(growthState.completions.map(item => `${item.templateId}:${item.period}`));
        const questProgress = [...new Set(questTemplates.map(template => template.domain))].map(domain => {
            const available = questTemplates.filter(template => template.domain === domain && template.ageBands.includes(ageBand));
            const isComplete = (template) => completedQuestKeys.has(`${template.id}:${getQuestPeriod(template.cadence)}`);
            const completed = available.filter(isComplete).length;
            const next = available.find(template => !isComplete(template));
            return `${domain} ${completed}/${available.length}${next ? `; next: ${next.title}` : "; all available quests cleared"}`;
        }).join(" | ");
        const growthContext = `Active goals: ${activeGoalSummary}. Quest completions in the last 7 days: ${questSummary}. This-period quest progress across domains: ${questProgress || "not available"}.`;
        return {
            recentWorkouts,
            nutritionSummary: `${todayFuel} ${recentFoods || "No food entries recorded in the last 7 days."} Today's supplement log: ${supplementProtein} g protein from label${creatineLogged ? `; ${creatineLogged} g creatine recorded (tracking only)` : ""}. Calories from device activity are not added to food intake or calorie goals.`,
            bodyStats,
            preferences,
            growthContext,
            activeGoals,
        };
    };
    const updateMessages = (next) => {
        messagesRef.current = next;
        setMessages(next);
    };
    useEffect(() => {
        usageAnalytics.track("chat", "open_room", { persona: persona.id });
        chatDB.markOpened(persona.id);
        const saved = chatDB.getMessages(persona.id);
        if (saved.length > 0) {
            const repaired = saved.map(message => message.role === "assistant" && isMalformedOnDeviceReply(message.content)
                ? { ...message, content: "That earlier AI reply was garbled. Send your question again and I’ll give it another try." }
                : message);
            updateMessages(repaired);
            return;
        }
        const hour = new Date().getHours();
        const timeGreeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 21 ? "Good evening" : "Hey night owl";
        const welcome = {
            id: "welcome-" + persona.id,
            role: "assistant",
            content: `${timeGreeting}${auth.profile ? `, ${auth.profile.name}` : ""}! 👋\n\nI'm **${persona.name}** — ${persona.tagline}.\n\nI'm an offline coach that uses your saved profile and activity where available. Keep sending messages, and try follow-ups like **“more”** or **“why?”**.`,
            timestamp: new Date().toISOString(),
        };
        updateMessages([welcome]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [persona.id]);
    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isTyping]);
    useEffect(() => () => {
        chatGenerationRef.current += 1;
        if (responseTimerRef.current)
            clearTimeout(responseTimerRef.current);
    }, []);
    useEffect(() => {
        if (messages.length > 0)
            chatDB.saveMessages(persona.id, messages);
    }, [messages, persona.id]);
    const clearChat = () => {
        chatDB.clear(persona.id);
        responseQueueRef.current = [];
        processingRef.current = false;
        chatGenerationRef.current += 1;
        if (responseTimerRef.current)
            clearTimeout(responseTimerRef.current);
        responseTimerRef.current = null;
        setIsTyping(false);
        updateMessages([
            {
                id: "welcome-" + Date.now(),
                role: "assistant",
                content: `Conversation cleared. What would you like help with, ${auth.profile?.name || "there"}?`,
                timestamp: new Date().toISOString(),
            },
        ]);
    };
    const sendMessage = (text) => {
        if (!text.trim())
            return;
        const userMsg = {
            id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
            role: "user",
            content: text.trim(),
            timestamp: new Date().toISOString(),
        };
        const context = messagesRef.current.slice(-8);
        updateMessages([...messagesRef.current, userMsg]);
        responseQueueRef.current.push({ text: text.trim(), context });
        setInput("");
        setIsTyping(true);
        usageAnalytics.track("chat", "chat_message", { persona: persona.id, length: text.length });
        const processNextResponse = () => {
            if (processingRef.current)
                return;
            const next = responseQueueRef.current.shift();
            if (!next) {
                setIsTyping(false);
                return;
            }
            processingRef.current = true;
            const generation = chatGenerationRef.current;
            const personalContext = buildPersonalCoachContext();
            const goalAction = proposeGoalFromRequest(next.text, {
                personaId: persona.id,
                ageBand: getAgeBand(auth.profile?.age || 18),
                trainingDayCount: getTrainingDays(auth.profile?.gymFrequency || (auth.profile?.activityLevel === "Beginner" ? 3 : auth.profile?.activityLevel === "Advanced" ? 5 : 4)).length,
                trainingDayNames: WEEKDAYS.filter(day => getTrainingDays(auth.profile?.gymFrequency || (auth.profile?.activityLevel === "Beginner" ? 3 : auth.profile?.activityLevel === "Advanced" ? 5 : 4)).includes(day.index)).map(day => day.name),
                loggedMealDaysThisWeek: new Set(getNutritionEntries().filter(food => food.checked && (food.date || "") >= getLocalDateKey(new Date(Date.now() - 7 * 86400000))).map(food => food.date)).size,
                activeGoals: personalContext.activeGoals,
            });
            const goalActionReply = goalAction
                ? `${goalAction.rationale}\n\nSuggested goal: **${goalAction.proposal.title}**\n\n${goalAction.proposal.description}\n\nSave it to Growth only if this feels realistic for you.`
                : null;
            responseTimerRef.current = setTimeout(() => {
                if (generation !== chatGenerationRef.current)
                    return;
                const request = {
                    message: next.text,
                    conversation: next.context.map(({ role, content }) => ({ role, content })),
                    ageBand: getAgeBand(auth.profile?.age || 18),
                    locale: "en",
                    personaId: persona.id,
                    profileContext: auth.profile,
                    workoutMode: getTrainingMode(),
                    activityContext: buildActivityContext(),
                    ...personalContext,
                };
                const responsePromise = goalActionReply ? Promise.resolve(goalActionReply) : coachProviders.reply(request);
                responsePromise.then(response => {
                    if (generation !== chatGenerationRef.current)
                        return;
                    setCoachStatus(getCoachRuntimeStatus());
                    const assistantMsg = {
                        id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
                        role: "assistant",
                        content: response,
                        timestamp: new Date().toISOString(),
                        ...(goalAction ? { goalProposal: goalAction.proposal } : {}),
                    };
                    updateMessages([...messagesRef.current, assistantMsg]);
                }).catch(() => {
                    if (generation !== chatGenerationRef.current)
                        return;
                    setCoachStatus(getCoachRuntimeStatus());
                    updateMessages([...messagesRef.current, {
                            id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
                            role: "assistant",
                            content: "I couldn't prepare a reply just now. Your saved chat is safe—try sending that message again.",
                            timestamp: new Date().toISOString(),
                        }]);
                }).finally(() => {
                    if (generation !== chatGenerationRef.current)
                        return;
                    processingRef.current = false;
                    responseTimerRef.current = null;
                    processNextResponse();
                });
            }, 450 + Math.random() * 350);
        };
        processNextResponse();
    };
    const handleSubmit = (e) => {
        e.preventDefault();
        sendMessage(input);
    };
    const saveProposedGoal = (messageId) => {
        const message = messagesRef.current.find(item => item.id === messageId);
        if (!message?.goalProposal || message.goalSaved)
            return;
        const proposal = message.goalProposal;
        const existing = growthDB.getState().goals.some(goal => !goal.completedAt && goal.domain === proposal.domain && goal.title === proposal.title);
        if (!existing) {
            growthDB.addGoal({ ...proposal, id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`, createdAt: new Date().toISOString() });
        }
        updateMessages(messagesRef.current.map(item => item.id === messageId ? { ...item, goalSaved: true } : item));
    };
    // Render the small markdown subset as React text nodes so chat content is never parsed as HTML.
    const renderMessage = (text) => text.split(/(\*\*.*?\*\*|_.*?_|\n)/g).map((part, index) => {
        if (part === "\n")
            return <br key={index}/>;
        if (part.startsWith("**") && part.endsWith("**")) {
            return <strong className="font-semibold" key={index}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("_") && part.endsWith("_")) {
            return <em className="opacity-80" key={index}>{part.slice(1, -1)}</em>;
        }
        return part;
    });
    const formatTime = (ts) => {
        try {
            return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        }
        catch {
            return "";
        }
    };
    return (<div className="h-dvh overflow-hidden flex flex-col bg-background">
      {/* Header */}
      <div className="shrink-0 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/")} className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 transition-all" aria-label="Back to home">
            <ArrowLeft size={18} className="text-foreground"/>
          </button>
          <div className="flex items-center gap-2">
            <div className={`w-9 h-9 rounded-full ${persona.accentBg} flex items-center justify-center`}>
              <PersonaIcon size={18} className={persona.accentText}/>
            </div>
            <div>
              <h1 className="text-sm font-semibold flex items-center gap-1 text-foreground">
                {persona.name} <Sparkles size={12} className={persona.accentText}/>
              </h1>
              <p className="text-[10px] text-muted-foreground">{persona.tagline}</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={clearChat} className="p-2 rounded-lg bg-secondary hover:bg-destructive/20 transition-all" title="Clear chat">
              <Trash2 size={14} className="text-muted-foreground"/>
            </button>
            <div className={`flex items-center gap-1 text-[10px] font-medium ${persona.accentBg} ${persona.accentText} px-2 py-1 rounded-full`} title={coachStatus.message || "Your coaching stays on this device."}>
              <Zap size={10}/> {coachStatus.provider === "on-device" ? "Qwen · on this device" : coachStatus.provider === "python-core" ? "Python offline coach" : onDeviceEnabled && (auth.profile?.age || 18) >= 18 ? "Built-in coach · Qwen fallback" : "Built-in offline coach"}
            </div>
          </div>
        </div>
      </div>

      {coachStatus.message && (<button onClick={() => navigate("/settings")} className="shrink-0 border-b border-border bg-secondary/60 px-4 py-2 text-left text-[11px] leading-relaxed text-muted-foreground">
          {coachStatus.message} <span className="font-semibold text-foreground">Review AI settings</span>
        </button>)}

      {/* Messages */}
      <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg) => (<div key={msg.id} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${msg.role === "assistant" ? persona.accentBg : "bg-primary/20"}`}>
              {msg.role === "assistant" ? <PersonaIcon size={14} className={persona.accentText}/> : <User size={14} className="text-primary"/>}
            </div>
            <div className={`min-w-0 max-w-[80%] rounded-2xl px-4 py-3 ${msg.role === "assistant"
                ? "bg-card border border-border rounded-bl-md"
                : `${persona.sendBg} ${persona.sendText} rounded-br-md`}`}>
              <div className={`text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] ${msg.role === "assistant" ? "text-foreground" : ""}`}>{renderMessage(msg.content)}</div>
              {msg.goalProposal && (<button onClick={() => saveProposedGoal(msg.id)} disabled={msg.goalSaved} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:cursor-default disabled:bg-primary/15 disabled:text-primary">
                  {msg.goalSaved ? <><Check size={14}/> Saved to Growth</> : <><Sparkles size={14}/> Save goal to Growth</>}
                </button>)}
              <p className={`text-[9px] mt-1.5 ${msg.role === "assistant" ? "text-muted-foreground" : "opacity-70"}`}>{formatTime(msg.timestamp)}</p>
            </div>
          </div>))}

        {isTyping && (<div className="flex gap-2 animate-in fade-in duration-200">
            <div className={`w-7 h-7 rounded-full ${persona.accentBg} flex items-center justify-center flex-shrink-0`}>
              <PersonaIcon size={14} className={persona.accentText}/>
            </div>
            <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1.5 items-center">
                <span className="text-xs text-muted-foreground mr-1">{persona.name} is thinking</span>
                <span className={`w-1.5 h-1.5 rounded-full ${persona.accentBg.replace("/20", "")} animate-bounce`} style={{ animationDelay: "0ms" }}/>
                <span className={`w-1.5 h-1.5 rounded-full ${persona.accentBg.replace("/20", "")} animate-bounce`} style={{ animationDelay: "150ms" }}/>
                <span className={`w-1.5 h-1.5 rounded-full ${persona.accentBg.replace("/20", "")} animate-bounce`} style={{ animationDelay: "300ms" }}/>
              </div>
            </div>
          </div>)}
        <div ref={scrollRef}/>
      </div>

      {/* Quick suggestions */}
      <div className="shrink-0 px-4 pb-2">
          <p className="text-[10px] text-muted-foreground mb-2 flex items-center gap-1">
            <MessageSquare size={10}/> Explore a topic
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {persona.suggestions.map((s) => (<button key={s} onClick={() => sendMessage(s)} className="text-[11px] px-3 py-1.5 rounded-full bg-secondary hover:bg-secondary/80 text-foreground transition-all border border-border hover:border-primary/30 whitespace-nowrap flex-shrink-0">
                {s}
              </button>))}
          </div>
      </div>

      {/* Input */}
      <div className="z-10 shrink-0 bg-card/95 backdrop-blur-lg border-t border-border px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Message ${persona.name}…`} className="flex-1 bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-primary transition-all"/>
          <button type="submit" disabled={!input.trim()} className={`p-2.5 rounded-xl ${persona.sendBg} ${persona.sendText} transition-all hover:opacity-90 disabled:opacity-40`}>
            <Send size={16}/>
          </button>
        </form>
      </div>
    </div>);
};
export default ChatRoom;
