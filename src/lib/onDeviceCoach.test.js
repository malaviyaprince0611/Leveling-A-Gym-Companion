import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRelevantTrainingKnowledge } from "@/lib/trainingKnowledge";
const plugin = vi.hoisted(() => {
    const listeners = new Map();
    const removed = vi.fn();
    let sentWithListeners = false;
    let failGeneration = false;
    let generatedText = null;
    const emit = (name, event) => listeners.get(name)?.forEach(listener => listener(event));
    return {
        listeners,
        removed,
        emit,
        get sentWithListeners() { return sentWithListeners; },
        set sentWithListeners(value) { sentWithListeners = value; },
        get failGeneration() { return failGeneration; },
        set failGeneration(value) { failGeneration = value; },
        get generatedText() { return generatedText; },
        set generatedText(value) { generatedText = value; },
    };
});
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => "android" } }));
vi.mock("@capgo/capacitor-llm", () => ({
    CapgoLLM: {
        setModel: vi.fn(async () => undefined),
        createChat: vi.fn(async () => ({ id: "test-chat" })),
        addListener: vi.fn(async (name, callback) => {
            const callbacks = plugin.listeners.get(name) || [];
            callbacks.push(callback);
            plugin.listeners.set(name, callbacks);
            return { remove: async () => { plugin.removed(); plugin.listeners.set(name, (plugin.listeners.get(name) || []).filter(item => item !== callback)); } };
        }),
        sendMessage: vi.fn(async ({ chatId }) => {
            plugin.sentWithListeners = ["textFromAi", "aiFinished", "generationError"].every(name => (plugin.listeners.get(name)?.length || 0) > 0);
            if (plugin.failGeneration) {
                plugin.emit("generationError", { chatId, error: "simulated model failure" });
                return;
            }
            plugin.emit("textFromAi", { chatId: "other-chat", text: "wrong session" });
            const output = plugin.generatedText ?? "Start with a light load. Focus with control.";
            plugin.emit("textFromAi", { chatId, text: output, isChunk: true });
            plugin.emit("aiFinished", { chatId });
        }),
    },
}));
import { buildOnDevicePrompt, getCoachRuntimeStatus, getRelevantExerciseGuidance, isMalformedOnDeviceReply, mergeModelText, onDeviceCoachProvider, replyWithSelectedCoach, shouldUseSavedDataCoach, validateOnDeviceReply } from "@/lib/onDeviceCoach";
const baseRequest = {
    message: "What should I do in my next workout?",
    conversation: [],
    domain: "fitness",
    ageBand: "adult",
    locale: "en",
    personaId: "quick-buddy",
    profileContext: { name: "Alex", age: 25, gender: "Other", height: 175, weight: 72, goal: "Build strength", goalMode: "maintain", activityLevel: "Beginner", dietType: "veg", proteinGoal: 100, carbsGoal: 220, gymFrequency: 3 },
    activityContext: "Steps: 5000; active minutes: 30",
    recentWorkouts: "Upper body: 4 exercises, 42 min",
    nutritionSummary: "Paneer bowl (400 kcal, 25 g protein)",
    bodyStats: "72 kg on 2025-01-01",
    preferences: "3 usual gym days per week",
};
describe("on-device coach", () => {
    beforeEach(() => {
        const values = new Map();
        Object.defineProperty(globalThis, "localStorage", {
            configurable: true,
            value: {
                getItem: (key) => values.get(key) ?? null,
                setItem: (key, value) => values.set(key, String(value)),
                removeItem: (key) => values.delete(key),
                clear: () => values.clear(),
            },
        });
        localStorage.clear();
        plugin.listeners.clear();
        plugin.removed.mockClear();
        plugin.sentWithListeners = false;
        plugin.failGeneration = false;
        plugin.generatedText = null;
        vi.unstubAllGlobals();
    });
    it("selects compact context for the question instead of sending unrelated logs", () => {
        const prompt = buildOnDevicePrompt(baseRequest);
        expect(prompt).toContain("Recent logged workouts: Upper body");
        expect(prompt).toContain("Saved activity summary: Steps: 5000");
        expect(prompt).not.toContain("Recent food log");
        expect(prompt).not.toContain("Saved body measurements");
    });
    it("includes only diet-compatible catalog foods and preserves follow-up context", () => {
        const prompt = buildOnDevicePrompt({
            ...baseRequest,
            message: "more",
            conversation: [{ role: "user", content: "Recommend vegetarian protein" }, { role: "assistant", content: "Try paneer or dal." }],
            domain: undefined,
        });
        expect(prompt).toContain("Recent food log (recorded entries; totals are not inferred)");
        expect(prompt).toContain("Recent conversation for follow-up context");
        expect(prompt).toMatch(/Paneer|paneer|dal/i);
        expect(prompt).not.toMatch(/chicken|fish|egg\b/i);
        expect(prompt).toContain("Topic: food");
        expect(mergeModelText("hello", " world", true)).toBe("hello world");
        expect(mergeModelText("hello", "hello world", false)).toBe("hello world");
    });
    it("grounds food advice in saved goal mode, measurements, and macro targets", () => {
        const prompt = buildOnDevicePrompt({ ...baseRequest, domain: "nutrition", message: "How should I plan my food today?" });
        expect(prompt).toContain("goal mode: maintain");
        expect(prompt).toContain("current saved measurements: 175 cm, 72 kg");
        expect(prompt).toContain("app protein guide: 100 g/day");
        expect(prompt).toContain("saved carbohydrate target: 220 g/day");
    });
    it("retrieves the queried exercise steps and keeps home suggestions equipment-compatible", () => {
        const request = { ...baseRequest, message: "How do I use a lat pulldown?" };
        const guidance = getRelevantExerciseGuidance(request);
        expect(guidance[0]).toMatch(/Lat Pulldown.*pull the bar toward upper chest/i);
        expect(buildOnDevicePrompt(request)).toContain("Relevant gym-mode exercise catalog guidance");
        expect(getRelevantExerciseGuidance(request, "home").join(" ")).not.toMatch(/Lat Pulldown|cable row/i);
    });
    it("retrieves cardio guidance for adults and excludes adult targets for younger users", () => {
        const adultRequest = { ...baseRequest, message: "How much cardio should I do?" };
        expect(getRelevantTrainingKnowledge(adultRequest).join(" ")).toMatch(/150–300 minutes/);
        expect(buildOnDevicePrompt(adultRequest)).toContain("Relevant adult training guidance");
        expect(getRelevantTrainingKnowledge({ ...adultRequest, ageBand: "teen" })).toEqual([]);
    });
    it("registers before sending, collects the right session, and always removes listeners", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        const reply = await onDeviceCoachProvider.reply(baseRequest);
        expect(plugin.sentWithListeners).toBe(true);
        expect(reply).toBe("Start with a light load. Focus with control.");
        expect(plugin.removed).toHaveBeenCalledTimes(3);
        expect([...plugin.listeners.values()].flat()).toHaveLength(0);
    });
    it("routes high-risk messages to the offline provider without invoking the model", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        localStorage.setItem("on_device_coach_enabled", "true");
        const reply = await replyWithSelectedCoach({ ...baseRequest, message: "I have sharp pain while lifting" });
        expect(reply).toMatch(/pain|stop|rest|adult|doctor/i);
        expect(plugin.sentWithListeners).toBe(false);
    });
    it("routes simple greetings to the stable built-in coach", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        localStorage.setItem("on_device_coach_enabled", "true");
        const reply = await replyWithSelectedCoach({ ...baseRequest, message: "hey buddy" });
        expect(reply).toMatch(/snapshot|habits|what do you want to work on/i);
        expect(plugin.sentWithListeners).toBe(false);
    });
    it("prefers the local Python coach in development when its API is available", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        localStorage.setItem("on_device_coach_enabled", "true");
        vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ response: "Python coach answer" }), { status: 200 })));
        const reply = await replyWithSelectedCoach(baseRequest);
        expect(reply).toBe("Python coach answer");
        expect(plugin.sentWithListeners).toBe(false);
        expect(getCoachRuntimeStatus().provider).toBe("python-core");
    });
    it("uses the deterministic beginner guide for starting weights", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        localStorage.setItem("on_device_coach_enabled", "true");
        const reply = await replyWithSelectedCoach({ ...baseRequest, message: "How do I choose a starting weight?" });
        expect(reply).toMatch(/light load|smooth reps|smallest increase/i);
        expect(plugin.sentWithListeners).toBe(false);
    });
    it("rejects repeated filler, numeric loops, and multilingual noise", () => {
        expect(validateOnDeviceReply("Let me know.\nLet me know.\nLet me know.\nLet me know.").valid).toBe(false);
        expect(validateOnDeviceReply("1:150:150:150:150:150:150:150:150:150:150:150").valid).toBe(false);
        expect(validateOnDeviceReply("诶 1:150:150:150:150:150:150:150").valid).toBe(false);
        expect(validateOnDeviceReply("Try two comfortable sets of eight repetitions, then stop before your form changes.").valid).toBe(true);
        expect(isMalformedOnDeviceReply("Let me know.")).toBe(true);
        expect(isMalformedOnDeviceReply("Sure, start with a light warm-up.")).toBe(false);
        expect(isMalformedOnDeviceReply("本书\nA very interestingly, and the problem.\nLet me know.\n".repeat(4))).toBe(true);
    });
    it("falls back instead of showing a repetitive Qwen loop", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        localStorage.setItem("on_device_coach_enabled", "true");
        plugin.generatedText = "Let me know.\nLet me know.\nLet me know.\nLet me know.";
        const reply = await replyWithSelectedCoach({ ...baseRequest, message: "What should I know about creatine?" });
        expect(reply).toMatch(/supplements are optional|creatine/i);
        expect(getCoachRuntimeStatus().message).toMatch(/repetitive or malformed/i);
    });
    it("falls back when Qwen repeats the previous turn's answer", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        localStorage.setItem("on_device_coach_enabled", "true");
        plugin.generatedText = "Start with a light load. Focus with control.";
        const reply = await replyWithSelectedCoach({
            ...baseRequest,
            message: "Can you suggest a different warmup?",
            conversation: [
                { role: "user", content: "What is a safe starting point?" },
                { role: "assistant", content: "Start with a light load. Focus with control." },
            ],
        });
        expect(reply).not.toBe("Start with a light load. Focus with control.");
        expect(getCoachRuntimeStatus().message).toMatch(/repetitive or malformed/i);
    });
    it("uses Qwen for ordinary adult supplement questions, with the prompt's no-dosing rule", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        localStorage.setItem("on_device_coach_enabled", "true");
        await replyWithSelectedCoach({ ...baseRequest, message: "What should I know about creatine?" });
        expect(plugin.sentWithListeners).toBe(true);
    });
    it("uses the app calculation engine for logged totals and schedule facts", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        localStorage.setItem("on_device_coach_enabled", "true");
        const request = { ...baseRequest, domain: "nutrition", message: "How much protein have I logged today?" };
        expect(shouldUseSavedDataCoach(request)).toBe(true);
        const reply = await replyWithSelectedCoach(request);
        expect(reply).toMatch(/protein|logged/i);
        expect(plugin.sentWithListeners).toBe(false);
    });
    it("keeps follow-ups on the same exact-data path", () => {
        expect(shouldUseSavedDataCoach({
            message: "more",
            conversation: [{ role: "user", content: "How much protein have I logged today?" }],
        })).toBe(true);
    });
    it("falls back to the offline coach after a model generation error and removes listeners", async () => {
        localStorage.setItem("on_device_model_path_v1", "/android_asset/model.litertlm");
        localStorage.setItem("on_device_coach_enabled", "true");
        plugin.failGeneration = true;
        const reply = await replyWithSelectedCoach(baseRequest);
        expect(reply).toMatch(/workout|gym|training|rest|recovery|schedule/i);
        expect(plugin.removed).toHaveBeenCalledTimes(3);
        expect(getCoachRuntimeStatus().message).toMatch(/GymTrainerAi could not start/i);
    });
});
