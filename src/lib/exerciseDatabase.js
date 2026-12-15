export const exerciseDatabase = [
    {
        name: "Pushups",
        muscles: [
            { name: "Chest", level: "primary" },
            { name: "Triceps", level: "secondary" },
            { name: "Shoulders", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Place hands shoulder-width apart on the floor",
            "Keep body in a straight line from head to heels",
            "Lower chest to the floor by bending elbows",
            "Push back up to starting position",
            "Keep core tight throughout the movement",
        ],
        category: "chest",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0.5,
    },
    {
        name: "Squats",
        muscles: [
            { name: "Quadriceps", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Hamstrings", level: "secondary" },
        ],
        instructions: [
            "Stand with feet shoulder-width apart",
            "Keep chest up and back straight",
            "Lower hips back and down as if sitting",
            "Go until thighs are parallel to ground",
            "Drive through heels to stand back up",
        ],
        category: "legs",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0.6,
    },
    {
        name: "Plank",
        muscles: [
            { name: "Core", level: "primary" },
            { name: "Shoulders", level: "secondary" },
            { name: "Glutes", level: "secondary" },
        ],
        instructions: [
            "Get into forearm position on the floor",
            "Keep body in a straight line",
            "Engage core and squeeze glutes",
            "Hold position without letting hips sag",
            "Breathe steadily throughout hold",
        ],
        category: "core",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0.3,
    },
    {
        name: "Deadlift",
        muscles: [
            { name: "Lower Back", level: "primary" },
            { name: "Hamstrings", level: "secondary" },
            { name: "Glutes", level: "secondary" },
            { name: "Quadriceps", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Stand with feet hip-width apart, bar over mid-foot",
            "Hinge at hips and grip the bar",
            "Keep back flat, chest up",
            "Drive through heels to lift the bar",
            "Lock out hips at the top",
        ],
        category: "back",
        equipment: "barbell",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 0.8,
    },
    {
        name: "Pull-ups",
        muscles: [
            { name: "Lats", level: "primary" },
            { name: "Biceps", level: "secondary" },
            { name: "Forearms", level: "tertiary" },
        ],
        instructions: [
            "Grip bar with hands slightly wider than shoulders",
            "Hang with arms fully extended",
            "Pull body up until chin clears the bar",
            "Lower back down with control",
            "Avoid swinging or kipping",
        ],
        category: "back",
        equipment: "bodyweight",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 1.0,
    },
    {
        name: "Bench Press",
        muscles: [
            { name: "Chest", level: "primary" },
            { name: "Triceps", level: "secondary" },
            { name: "Shoulders", level: "secondary" },
        ],
        instructions: [
            "Lie flat on bench, feet on floor",
            "Grip bar slightly wider than shoulders",
            "Unrack and lower bar to mid-chest",
            "Press bar up until arms are extended",
            "Keep shoulder blades retracted",
        ],
        category: "chest",
        equipment: "barbell",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 0.7,
    },
    {
        name: "Lunges",
        muscles: [
            { name: "Quadriceps", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Calves", level: "tertiary" },
        ],
        instructions: [
            "Stand tall with feet together",
            "Step forward with one leg",
            "Lower back knee toward the ground",
            "Front thigh should be parallel to floor",
            "Push off front foot to return",
        ],
        category: "legs",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0.5,
    },
    {
        name: "Shoulder Press",
        muscles: [
            { name: "Shoulders", level: "primary" },
            { name: "Triceps", level: "secondary" },
            { name: "Upper Chest", level: "tertiary" },
        ],
        instructions: [
            "Hold dumbbells at shoulder height",
            "Press weights overhead until arms lock out",
            "Lower back to shoulder height with control",
            "Keep core tight, don't arch back",
            "Exhale on the press, inhale on the lower",
        ],
        category: "shoulders",
        equipment: "dumbbells",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0.5,
    },
    {
        name: "Bicep Curls",
        muscles: [
            { name: "Biceps", level: "primary" },
            { name: "Forearms", level: "secondary" },
            { name: "Brachialis", level: "tertiary" },
        ],
        instructions: [
            "Hold dumbbells at sides, palms forward",
            "Curl weights up by bending elbows",
            "Squeeze biceps at the top",
            "Lower slowly back to starting position",
            "Keep elbows pinned to your sides",
        ],
        category: "arms",
        equipment: "dumbbells",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0.3,
    },
    {
        name: "Burpees",
        muscles: [
            { name: "Full Body", level: "primary" },
            { name: "Chest", level: "secondary" },
            { name: "Legs", level: "tertiary" },
        ],
        instructions: [
            "Stand with feet shoulder-width apart",
            "Drop into a squat, hands on floor",
            "Jump feet back into plank position",
            "Do a pushup, then jump feet forward",
            "Explode up into a jump with arms overhead",
        ],
        category: "full_body",
        equipment: "bodyweight",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 1.5,
    },
    {
        name: "Mountain Climbers",
        muscles: [
            { name: "Core", level: "primary" },
            { name: "Shoulders", level: "secondary" },
            { name: "Hip Flexors", level: "tertiary" },
        ],
        instructions: [
            "Start in a high plank position",
            "Drive one knee toward chest",
            "Quickly switch legs in a running motion",
            "Keep hips level, don't bounce",
            "Maintain a steady, controlled pace",
        ],
        category: "cardio",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0.4,
    },
    {
        name: "Dips",
        muscles: [
            { name: "Triceps", level: "primary" },
            { name: "Chest", level: "secondary" },
            { name: "Shoulders", level: "tertiary" },
        ],
        instructions: [
            "Grip parallel bars and lift yourself up",
            "Lower body by bending elbows to 90°",
            "Keep elbows close to body for triceps focus",
            "Push back up to starting position",
            "Lean slightly forward for more chest engagement",
        ],
        category: "arms",
        equipment: "bodyweight",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 0.6,
    },
    {
        name: "Glute Bridges",
        muscles: [
            { name: "Glutes", level: "primary" },
            { name: "Hamstrings", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Lie on your back with knees bent and feet flat",
            "Brace your middle and gently squeeze your glutes",
            "Lift hips until your shoulders, hips, and knees align",
            "Lower with control and repeat without forcing your back",
        ],
        category: "legs",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "bridge",
    },
    {
        name: "Single-leg Glute Bridge",
        muscles: [
            { name: "Glutes", level: "primary" },
            { name: "Hamstrings", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Lie on your back with one foot planted",
            "Keep hips level and brace your middle",
            "Lift through the planted foot and glute",
            "Lower slowly; switch sides only if comfortable",
        ],
        category: "legs",
        equipment: "bodyweight",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 0,
        animation: "bridge",
    },
    {
        name: "Incline Push-ups",
        muscles: [
            { name: "Chest", level: "primary" },
            { name: "Triceps", level: "secondary" },
            { name: "Shoulders", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Place hands on a stable elevated surface",
            "Step back and keep your body in a straight line",
            "Lower your chest toward the surface with control",
            "Press away while keeping your middle braced",
        ],
        category: "chest",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "push",
    },
    {
        name: "Pike Push-ups",
        muscles: [
            { name: "Shoulders", level: "primary" },
            { name: "Triceps", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Start in a comfortable pike position",
            "Bend elbows and lower the top of your head gently",
            "Keep hips lifted and elbows angled comfortably",
            "Press back up without forcing the range",
        ],
        category: "shoulders",
        equipment: "bodyweight",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 0,
        animation: "push",
    },
    {
        name: "Chair Dips",
        muscles: [
            { name: "Triceps", level: "primary" },
            { name: "Chest", level: "secondary" },
            { name: "Shoulders", level: "tertiary" },
        ],
        instructions: [
            "Use a stable chair against a wall",
            "Place hands on the seat and keep shoulders comfortable",
            "Bend elbows a small, controlled amount",
            "Press through your hands to return",
        ],
        category: "arms",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "push",
    },
    {
        name: "Bird Dog",
        muscles: [
            { name: "Core", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Shoulders", level: "tertiary" },
        ],
        instructions: [
            "Begin on hands and knees with a neutral back",
            "Brace gently and reach opposite arm and leg",
            "Keep hips level and avoid twisting",
            "Return slowly and alternate sides",
        ],
        category: "core",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "static",
    },
    {
        name: "Dead Bug",
        muscles: [
            { name: "Core", level: "primary" },
            { name: "Hip Flexors", level: "secondary" },
        ],
        instructions: [
            "Lie on your back with knees above hips",
            "Keep your back comfortable and brace gently",
            "Lower opposite arm and leg only as far as controlled",
            "Return and alternate sides",
        ],
        category: "core",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "static",
    },
    {
        name: "Superman Hold",
        muscles: [
            { name: "Lower Back", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Shoulders", level: "tertiary" },
        ],
        instructions: [
            "Lie face down with arms relaxed forward",
            "Gently brace and lift limbs a small comfortable amount",
            "Keep neck neutral and avoid over-arching",
            "Lower slowly and rest",
        ],
        category: "back",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "static",
    },
    {
        name: "Reverse Lunges",
        muscles: [
            { name: "Quadriceps", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Hamstrings", level: "tertiary" },
        ],
        instructions: [
            "Stand tall near support if needed",
            "Step one foot back to a comfortable stance",
            "Lower with control while keeping the front foot planted",
            "Push through the front foot and alternate",
        ],
        category: "legs",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "lunge",
    },
    {
        name: "Calf Raises",
        muscles: [
            { name: "Calves", level: "primary" },
            { name: "Ankles", level: "secondary" },
        ],
        instructions: [
            "Stand with feet hip-width apart near support",
            "Rise onto the balls of your feet",
            "Pause briefly without locking your knees",
            "Lower your heels slowly",
        ],
        category: "legs",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "raise",
    },
    {
        name: "March in Place",
        muscles: [
            { name: "Legs", level: "primary" },
            { name: "Core", level: "secondary" },
        ],
        instructions: [
            "Stand tall with space around you",
            "March gently, lifting feet to a comfortable height",
            "Swing arms naturally and keep breathing",
            "Slow down if balance or comfort changes",
        ],
        category: "cardio",
        equipment: "none",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "march",
    },
    {
        name: "Step-ups",
        muscles: [
            { name: "Quadriceps", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Calves", level: "tertiary" },
        ],
        instructions: [
            "Choose a low, stable step",
            "Place one whole foot on the step",
            "Stand up through that leg with control",
            "Step down slowly and alternate sides",
        ],
        category: "legs",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "step",
    },
    {
        name: "Wall Sit",
        muscles: [
            { name: "Quadriceps", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Lean your back against a clear wall",
            "Walk feet forward and lower only to a comfortable depth",
            "Keep knees aligned with feet and breathe steadily",
            "Stand up carefully when ready",
        ],
        category: "legs",
        equipment: "bodyweight",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "static",
    },
    {
        name: "Side Plank",
        muscles: [
            { name: "Core", level: "primary" },
            { name: "Shoulders", level: "secondary" },
            { name: "Glutes", level: "tertiary" },
        ],
        instructions: [
            "Lie on your side and support yourself on a forearm",
            "Stack or stagger feet for balance",
            "Lift hips to a comfortable straight line",
            "Breathe steadily, then switch sides",
        ],
        category: "core",
        equipment: "bodyweight",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 0,
        animation: "plank",
    },
    {
        name: "Dumbbell Shoulder Press",
        muscles: [
            { name: "Shoulders", level: "primary" },
            { name: "Triceps", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Sit or stand with light dumbbells at shoulder height",
            "Brace gently and keep wrists comfortable",
            "Press overhead without leaning back",
            "Lower slowly to the starting position",
        ],
        category: "shoulders",
        equipment: "dumbbells",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "press",
    },
    {
        name: "Lat Pulldown",
        muscles: [
            { name: "Lats", level: "primary" },
            { name: "Biceps", level: "secondary" },
            { name: "Forearms", level: "tertiary" },
        ],
        instructions: [
            "Adjust the seat and take a comfortable wide grip",
            "Sit tall and draw shoulders gently down",
            "Pull the bar toward upper chest without swinging",
            "Return overhead slowly",
        ],
        category: "back",
        equipment: "machine",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "pull",
    },
    {
        name: "Cable Row",
        muscles: [
            { name: "Lats", level: "primary" },
            { name: "Biceps", level: "secondary" },
            { name: "Forearms", level: "tertiary" },
        ],
        instructions: [
            "Sit tall at the cable with knees softly bent",
            "Reach forward without rounding forcefully",
            "Pull handle toward your torso and squeeze gently",
            "Extend arms slowly while staying controlled",
        ],
        category: "back",
        equipment: "cables",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "row",
    },
    {
        name: "Dumbbell Row",
        muscles: [
            { name: "Lats", level: "primary" },
            { name: "Biceps", level: "secondary" },
            { name: "Forearms", level: "tertiary" },
        ],
        instructions: [
            "Support one hand on a stable bench",
            "Hinge slightly with a neutral, comfortable back",
            "Row the dumbbell toward your hip",
            "Lower slowly and switch sides",
        ],
        category: "back",
        equipment: "dumbbells",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "row",
    },
    {
        name: "Chest-supported Row",
        muscles: [
            { name: "Lats", level: "primary" },
            { name: "Biceps", level: "secondary" },
            { name: "Shoulders", level: "tertiary" },
        ],
        instructions: [
            "Set an incline bench and rest your chest on it",
            "Let arms hang with a comfortable grip",
            "Pull elbows back without shrugging",
            "Lower the weights with control",
        ],
        category: "back",
        equipment: "dumbbells",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 0,
        animation: "row",
    },
    {
        name: "Goblet Squat",
        muscles: [
            { name: "Quadriceps", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Hold a light dumbbell close to your chest",
            "Set feet comfortably and brace gently",
            "Sit hips down between your feet as able",
            "Stand by pushing the floor away",
        ],
        category: "legs",
        equipment: "dumbbells",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "squat",
    },
    {
        name: "Romanian Deadlift",
        muscles: [
            { name: "Hamstrings", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Lower Back", level: "tertiary" },
        ],
        instructions: [
            "Stand tall holding a light bar or dumbbells",
            "Soften knees and hinge hips backward",
            "Lower weights close to legs while keeping a comfortable back",
            "Stand tall by bringing hips forward",
        ],
        category: "legs",
        equipment: "barbell",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 0,
        animation: "hinge",
    },
    {
        name: "Dumbbell Romanian Deadlift",
        muscles: [
            { name: "Hamstrings", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Lower Back", level: "tertiary" },
        ],
        instructions: [
            "Hold light dumbbells in front of thighs",
            "Soften knees and push hips back",
            "Lower weights along legs only as far as comfortable",
            "Stand by driving hips forward",
        ],
        category: "legs",
        equipment: "dumbbells",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "hinge",
    },
    {
        name: "Leg Press",
        muscles: [
            { name: "Quadriceps", level: "primary" },
            { name: "Glutes", level: "secondary" },
            { name: "Hamstrings", level: "tertiary" },
        ],
        instructions: [
            "Set the machine and choose a light starting load",
            "Place feet about hip-width apart on the platform",
            "Lower until comfortable without rounding your hips",
            "Press away without forcefully locking knees",
        ],
        category: "legs",
        equipment: "machine",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "press",
    },
    {
        name: "Leg Curl",
        muscles: [
            { name: "Hamstrings", level: "primary" },
            { name: "Calves", level: "tertiary" },
        ],
        instructions: [
            "Adjust the pad to sit just above your heels",
            "Set a light load and brace comfortably",
            "Bend knees to bring heels toward you",
            "Return slowly without letting the stack slam",
        ],
        category: "legs",
        equipment: "machine",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "curl",
    },
    {
        name: "Cable Fly",
        muscles: [
            { name: "Chest", level: "primary" },
            { name: "Shoulders", level: "secondary" },
        ],
        instructions: [
            "Set pulleys around chest height and use a light load",
            "Stand in a balanced stance with soft elbows",
            "Bring hands together in a comfortable arc",
            "Open arms slowly without overstretching",
        ],
        category: "chest",
        equipment: "cables",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "press",
    },
    {
        name: "Triceps Pushdown",
        muscles: [
            { name: "Triceps", level: "primary" },
            { name: "Forearms", level: "secondary" },
        ],
        instructions: [
            "Stand at the cable with elbows near your sides",
            "Start with a light load and relaxed shoulders",
            "Press the handle down by extending elbows",
            "Return slowly without letting elbows drift",
        ],
        category: "arms",
        equipment: "cables",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "press",
    },
    {
        name: "Face Pull",
        muscles: [
            { name: "Shoulders", level: "primary" },
            { name: "Upper Back", level: "secondary" },
            { name: "Forearms", level: "tertiary" },
        ],
        instructions: [
            "Set a cable around face height with a light load",
            "Stand tall and hold the rope comfortably",
            "Pull toward your face with elbows out gently",
            "Return with control and avoid shrugging",
        ],
        category: "shoulders",
        equipment: "cables",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "row",
    },
    {
        name: "Dumbbell Curl",
        muscles: [
            { name: "Biceps", level: "primary" },
            { name: "Forearms", level: "secondary" },
        ],
        instructions: [
            "Stand or sit holding light dumbbells at your sides",
            "Keep elbows close and shoulders relaxed",
            "Curl weights without swinging",
            "Lower slowly to the starting position",
        ],
        category: "arms",
        equipment: "dumbbells",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "curl",
    },
    {
        name: "Dumbbell Bench Press",
        muscles: [
            { name: "Chest", level: "primary" },
            { name: "Triceps", level: "secondary" },
            { name: "Shoulders", level: "tertiary" },
        ],
        instructions: [
            "Lie on a stable bench with light dumbbells",
            "Keep feet supported and wrists comfortable",
            "Lower weights beside your chest with control",
            "Press upward without bouncing or locking hard",
        ],
        category: "chest",
        equipment: "dumbbells",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "press",
    },
    {
        name: "Lateral Raise",
        muscles: [
            { name: "Shoulders", level: "primary" },
            { name: "Forearms", level: "tertiary" },
        ],
        instructions: [
            "Stand holding very light dumbbells by your sides",
            "Keep a small bend in elbows",
            "Raise arms to a comfortable height",
            "Lower slowly without swinging",
        ],
        category: "shoulders",
        equipment: "dumbbells",
        difficulty: "beginner",
        sets: 3,
        caloriesPerRep: 0,
        animation: "raise",
    },
    {
        name: "Hip Thrust",
        muscles: [
            { name: "Glutes", level: "primary" },
            { name: "Hamstrings", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Rest upper back against a stable bench",
            "Start with bodyweight or a light load",
            "Lift hips by squeezing glutes while keeping ribs relaxed",
            "Lower hips with control",
        ],
        category: "legs",
        equipment: "barbell",
        difficulty: "intermediate",
        sets: 4,
        caloriesPerRep: 0,
        animation: "bridge",
    },
    {
        name: "Kettlebell Swing",
        muscles: [
            { name: "Glutes", level: "primary" },
            { name: "Hamstrings", level: "secondary" },
            { name: "Core", level: "tertiary" },
        ],
        instructions: [
            "Learn the hip hinge before trying a swing",
            "Start with a light bell and clear space",
            "Hike the bell back and drive hips forward",
            "Let it return under control; stop if technique slips",
        ],
        category: "full_body",
        equipment: "dumbbells",
        difficulty: "advanced",
        sets: 5,
        caloriesPerRep: 0,
        animation: "hinge",
    },
];
const addedExercises = [
    { name: "Glute Bridges", muscles: [{ name: "Glutes", level: "primary" }, { name: "Hamstrings", level: "secondary" }, { name: "Core", level: "tertiary" }], instructions: ["Lie on your back with knees bent and feet flat", "Brace your middle and gently squeeze your glutes", "Lift hips until your shoulders, hips, and knees align", "Lower with control and repeat without forcing your back"], category: "legs", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "bridge" },
    { name: "Single-leg Glute Bridge", muscles: [{ name: "Glutes", level: "primary" }, { name: "Hamstrings", level: "secondary" }, { name: "Core", level: "tertiary" }], instructions: ["Lie on your back with one foot planted", "Keep hips level and brace your middle", "Lift through the planted foot and glute", "Lower slowly; switch sides only if comfortable"], category: "legs", equipment: "bodyweight", difficulty: "intermediate", caloriesPerRep: 0, animation: "bridge" },
    { name: "Incline Push-ups", muscles: [{ name: "Chest", level: "primary" }, { name: "Triceps", level: "secondary" }, { name: "Shoulders", level: "secondary" }, { name: "Core", level: "tertiary" }], instructions: ["Place hands on a stable elevated surface", "Step back and keep your body in a straight line", "Lower your chest toward the surface with control", "Press away while keeping your middle braced"], category: "chest", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "push" },
    { name: "Pike Push-ups", muscles: [{ name: "Shoulders", level: "primary" }, { name: "Triceps", level: "secondary" }, { name: "Core", level: "tertiary" }], instructions: ["Start in a comfortable pike position", "Bend elbows and lower the top of your head gently", "Keep hips lifted and elbows angled comfortably", "Press back up without forcing the range"], category: "shoulders", equipment: "bodyweight", difficulty: "intermediate", caloriesPerRep: 0, animation: "push" },
    { name: "Chair Dips", muscles: [{ name: "Triceps", level: "primary" }, { name: "Chest", level: "secondary" }, { name: "Shoulders", level: "tertiary" }], instructions: ["Use a stable chair against a wall", "Place hands on the seat and keep shoulders comfortable", "Bend elbows a small, controlled amount", "Press through your hands to return"], category: "arms", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "push" },
    { name: "Bird Dog", muscles: [{ name: "Core", level: "primary" }, { name: "Glutes", level: "secondary" }, { name: "Shoulders", level: "tertiary" }], instructions: ["Begin on hands and knees with a neutral back", "Brace gently and reach opposite arm and leg", "Keep hips level and avoid twisting", "Return slowly and alternate sides"], category: "core", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "static" },
    { name: "Dead Bug", muscles: [{ name: "Core", level: "primary" }, { name: "Hip Flexors", level: "secondary" }], instructions: ["Lie on your back with knees above hips", "Keep your back comfortable and brace gently", "Lower opposite arm and leg only as far as controlled", "Return and alternate sides"], category: "core", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "static" },
    { name: "Superman Hold", muscles: [{ name: "Lower Back", level: "primary" }, { name: "Glutes", level: "secondary" }, { name: "Shoulders", level: "tertiary" }], instructions: ["Lie face down with arms relaxed forward", "Gently brace and lift limbs a small comfortable amount", "Keep neck neutral and avoid over-arching", "Lower slowly and rest"], category: "back", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "static" },
    { name: "Reverse Lunges", muscles: [{ name: "Quadriceps", level: "primary" }, { name: "Glutes", level: "secondary" }, { name: "Hamstrings", level: "tertiary" }], instructions: ["Stand tall near support if needed", "Step one foot back to a comfortable stance", "Lower with control while keeping the front foot planted", "Push through the front foot and alternate"], category: "legs", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "lunge" },
    { name: "Calf Raises", muscles: [{ name: "Calves", level: "primary" }, { name: "Ankles", level: "secondary" }], instructions: ["Stand with feet hip-width apart near support", "Rise onto the balls of your feet", "Pause briefly without locking your knees", "Lower your heels slowly"], category: "legs", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "raise" },
    { name: "March in Place", muscles: [{ name: "Legs", level: "primary" }, { name: "Core", level: "secondary" }], instructions: ["Stand tall with space around you", "March gently, lifting feet to a comfortable height", "Swing arms naturally and keep breathing", "Slow down if balance or comfort changes"], category: "cardio", equipment: "none", difficulty: "beginner", caloriesPerRep: 0, animation: "march" },
    { name: "Step-ups", muscles: [{ name: "Quadriceps", level: "primary" }, { name: "Glutes", level: "secondary" }, { name: "Calves", level: "tertiary" }], instructions: ["Choose a low, stable step", "Place one whole foot on the step", "Stand up through that leg with control", "Step down slowly and alternate sides"], category: "legs", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "step" },
    { name: "Wall Sit", muscles: [{ name: "Quadriceps", level: "primary" }, { name: "Glutes", level: "secondary" }, { name: "Core", level: "tertiary" }], instructions: ["Lean your back against a clear wall", "Walk feet forward and lower only to a comfortable depth", "Keep knees aligned with feet and breathe steadily", "Stand up carefully when ready"], category: "legs", equipment: "bodyweight", difficulty: "beginner", caloriesPerRep: 0, animation: "static" },
    { name: "Side Plank", muscles: [{ name: "Core", level: "primary" }, { name: "Shoulders", level: "secondary" }, { name: "Glutes", level: "tertiary" }], instructions: ["Lie on your side and support yourself on a forearm", "Stack or stagger feet for balance", "Lift hips to a comfortable straight line", "Breathe steadily, then switch sides"], category: "core", equipment: "bodyweight", difficulty: "intermediate", caloriesPerRep: 0, animation: "plank" },
    { name: "Dumbbell Shoulder Press", muscles: [{ name: "Shoulders", level: "primary" }, { name: "Triceps", level: "secondary" }, { name: "Core", level: "tertiary" }], instructions: ["Sit or stand with light dumbbells at shoulder height", "Brace gently and keep wrists comfortable", "Press overhead without leaning back", "Lower slowly to the starting position"], category: "shoulders", equipment: "dumbbells", difficulty: "beginner", caloriesPerRep: 0, animation: "press" },
    { name: "Lat Pulldown", muscles: [{ name: "Lats", level: "primary" }, { name: "Biceps", level: "secondary" }, { name: "Forearms", level: "tertiary" }], instructions: ["Adjust the seat and take a comfortable wide grip", "Sit tall and draw shoulders gently down", "Pull the bar toward upper chest without swinging", "Return overhead slowly"], category: "back", equipment: "machine", difficulty: "beginner", caloriesPerRep: 0, animation: "pull" },
    { name: "Cable Row", muscles: [{ name: "Lats", level: "primary" }, { name: "Biceps", level: "secondary" }, { name: "Forearms", level: "tertiary" }], instructions: ["Sit tall at the cable with knees softly bent", "Reach forward without rounding forcefully", "Pull handle toward your torso and squeeze gently", "Extend arms slowly while staying controlled"], category: "back", equipment: "cables", difficulty: "beginner", caloriesPerRep: 0, animation: "row" },
    { name: "Dumbbell Row", muscles: [{ name: "Lats", level: "primary" }, { name: "Biceps", level: "secondary" }, { name: "Forearms", level: "tertiary" }], instructions: ["Support one hand on a stable bench", "Hinge slightly with a neutral, comfortable back", "Row the dumbbell toward your hip", "Lower slowly and switch sides"], category: "back", equipment: "dumbbells", difficulty: "beginner", caloriesPerRep: 0, animation: "row" },
    { name: "Chest-supported Row", muscles: [{ name: "Lats", level: "primary" }, { name: "Biceps", level: "secondary" }, { name: "Shoulders", level: "tertiary" }], instructions: ["Set an incline bench and rest your chest on it", "Let arms hang with a comfortable grip", "Pull elbows back without shrugging", "Lower the weights with control"], category: "back", equipment: "dumbbells", difficulty: "intermediate", caloriesPerRep: 0, animation: "row" },
    { name: "Goblet Squat", muscles: [{ name: "Quadriceps", level: "primary" }, { name: "Glutes", level: "secondary" }, { name: "Core", level: "tertiary" }], instructions: ["Hold a light dumbbell close to your chest", "Set feet comfortably and brace gently", "Sit hips down between your feet as able", "Stand by pushing the floor away"], category: "legs", equipment: "dumbbells", difficulty: "beginner", caloriesPerRep: 0, animation: "squat" },
    { name: "Romanian Deadlift", muscles: [{ name: "Hamstrings", level: "primary" }, { name: "Glutes", level: "secondary" }, { name: "Lower Back", level: "tertiary" }], instructions: ["Stand tall holding a light bar or dumbbells", "Soften knees and hinge hips backward", "Lower weights close to legs while keeping a comfortable back", "Stand tall by bringing hips forward"], category: "legs", equipment: "barbell", difficulty: "intermediate", caloriesPerRep: 0, animation: "hinge" },
    { name: "Dumbbell Romanian Deadlift", muscles: [{ name: "Hamstrings", level: "primary" }, { name: "Glutes", level: "secondary" }, { name: "Lower Back", level: "tertiary" }], instructions: ["Hold light dumbbells in front of thighs", "Soften knees and push hips back", "Lower weights along legs only as far as comfortable", "Stand by driving hips forward"], category: "legs", equipment: "dumbbells", difficulty: "beginner", caloriesPerRep: 0, animation: "hinge" },
    { name: "Leg Press", muscles: [{ name: "Quadriceps", level: "primary" }, { name: "Glutes", level: "secondary" }, { name: "Hamstrings", level: "tertiary" }], instructions: ["Set the machine and choose a light starting load", "Place feet about hip-width apart on the platform", "Lower until comfortable without rounding your hips", "Press away without forcefully locking knees"], category: "legs", equipment: "machine", difficulty: "beginner", caloriesPerRep: 0, animation: "press" },
    { name: "Leg Curl", muscles: [{ name: "Hamstrings", level: "primary" }, { name: "Calves", level: "tertiary" }], instructions: ["Adjust the pad to sit just above your heels", "Set a light load and brace comfortably", "Bend knees to bring heels toward you", "Return slowly without letting the stack slam"], category: "legs", equipment: "machine", difficulty: "beginner", caloriesPerRep: 0, animation: "curl" },
    { name: "Cable Fly", muscles: [{ name: "Chest", level: "primary" }, { name: "Shoulders", level: "secondary" }], instructions: ["Set pulleys around chest height and use a light load", "Stand in a balanced stance with soft elbows", "Bring hands together in a comfortable arc", "Open arms slowly without overstretching"], category: "chest", equipment: "cables", difficulty: "beginner", caloriesPerRep: 0, animation: "press" },
    { name: "Triceps Pushdown", muscles: [{ name: "Triceps", level: "primary" }, { name: "Forearms", level: "secondary" }], instructions: ["Stand at the cable with elbows near your sides", "Start with a light load and relaxed shoulders", "Press the handle down by extending elbows", "Return slowly without letting elbows drift"], category: "arms", equipment: "cables", difficulty: "beginner", caloriesPerRep: 0, animation: "press" },
    { name: "Face Pull", muscles: [{ name: "Shoulders", level: "primary" }, { name: "Upper Back", level: "secondary" }, { name: "Forearms", level: "tertiary" }], instructions: ["Set a cable around face height with a light load", "Stand tall and hold the rope comfortably", "Pull toward your face with elbows out gently", "Return with control and avoid shrugging"], category: "shoulders", equipment: "cables", difficulty: "beginner", caloriesPerRep: 0, animation: "row" },
    { name: "Dumbbell Curl", muscles: [{ name: "Biceps", level: "primary" }, { name: "Forearms", level: "secondary" }], instructions: ["Stand or sit holding light dumbbells at your sides", "Keep elbows close and shoulders relaxed", "Curl weights without swinging", "Lower slowly to the starting position"], category: "arms", equipment: "dumbbells", difficulty: "beginner", caloriesPerRep: 0, animation: "curl" },
    { name: "Dumbbell Bench Press", muscles: [{ name: "Chest", level: "primary" }, { name: "Triceps", level: "secondary" }, { name: "Shoulders", level: "tertiary" }], instructions: ["Lie on a stable bench with light dumbbells", "Keep feet supported and wrists comfortable", "Lower weights beside your chest with control", "Press upward without bouncing or locking hard"], category: "chest", equipment: "dumbbells", difficulty: "beginner", caloriesPerRep: 0, animation: "press" },
    { name: "Lateral Raise", muscles: [{ name: "Shoulders", level: "primary" }, { name: "Forearms", level: "tertiary" }], instructions: ["Stand holding very light dumbbells by your sides", "Keep a small bend in elbows", "Raise arms to a comfortable height", "Lower slowly without swinging"], category: "shoulders", equipment: "dumbbells", difficulty: "beginner", caloriesPerRep: 0, animation: "raise" },
    { name: "Hip Thrust", muscles: [{ name: "Glutes", level: "primary" }, { name: "Hamstrings", level: "secondary" }, { name: "Core", level: "tertiary" }], instructions: ["Rest upper back against a stable bench", "Start with bodyweight or a light load", "Lift hips by squeezing glutes while keeping ribs relaxed", "Lower hips with control"], category: "legs", equipment: "barbell", difficulty: "intermediate", caloriesPerRep: 0, animation: "bridge" },
    { name: "Kettlebell Swing", muscles: [{ name: "Glutes", level: "primary" }, { name: "Hamstrings", level: "secondary" }, { name: "Core", level: "tertiary" }], instructions: ["Learn the hip hinge before trying a swing", "Start with a light bell and clear space", "Hike the bell back and drive hips forward", "Let it return under control; stop if technique slips"], category: "full_body", equipment: "dumbbells", difficulty: "advanced", caloriesPerRep: 0, animation: "hinge" },
];
exerciseDatabase.push(...addedExercises);
// The expanded movement list intentionally reuses some names to add richer
// exercise guidance. Keep the newest, fully-described record and show each
// movement once in the library and generated plans.
const uniqueExercises = new Map();
for (const exercise of exerciseDatabase)
    uniqueExercises.set(exercise.name.toLowerCase(), exercise);
exerciseDatabase.splice(0, exerciseDatabase.length, ...uniqueExercises.values());
export function getExerciseInfo(name) {
    return exerciseDatabase.find(e => e.name.toLowerCase() === name.toLowerCase());
}
export function getExercisesByCategory(category) {
    return exerciseDatabase.filter(e => e.category === category);
}
export function getExercisesByDifficulty(difficulty) {
    return exerciseDatabase.filter(e => e.difficulty === difficulty);
}
export function getExercisesForGoal(goal, level, mode, variant = 0) {
    let filtered = exerciseDatabase;
    if (mode === "home") {
        filtered = filtered.filter(e => e.equipment === "bodyweight" || e.equipment === "none");
    }
    else {
        // Keep bodyweight moves available at the gym, but lead with equipment-based options.
        filtered = [...filtered].sort((a, b) => {
            const aUsesEquipment = a.equipment !== "bodyweight" && a.equipment !== "none";
            const bUsesEquipment = b.equipment !== "bodyweight" && b.equipment !== "none";
            return Number(bUsesEquipment) - Number(aUsesEquipment);
        });
    }
    if (level === "Beginner") {
        filtered = filtered.filter(e => e.difficulty === "beginner");
    }
    else if (level === "Intermediate") {
        filtered = filtered.filter(e => e.difficulty !== "advanced");
    }
    // Build a balanced session from different movement areas instead of taking
    // the first five entries in the database (which could repeat one body area).
    // variant cycles through the category order to avoid repeating the same area.
    const normalizedGoal = goal.toLowerCase();
    const categories = /fat|loss|weight/.test(normalizedGoal)
        ? ["legs", "chest", "back", "core", "cardio"]
        : /muscle|strength|gain/.test(normalizedGoal)
            ? ["legs", "chest", "back", "shoulders", "arms"]
            : ["legs", "chest", "back", "core", "shoulders"];
    const selected = categories.flatMap((category, position) => {
        const options = filtered.filter(exercise => exercise.category === category);
        if (!options.length)
            return [];
        // Cycle variant across categories: each position gets a different variant offset
        const safeVariant = Math.abs(Math.floor(variant || 0)) % Math.max(options.length, 1);
        return [options[(safeVariant + position) % options.length]];
    }).slice(0, 5);
    if (selected.length === 0)
        selected.push(...filtered.slice(0, 4));
    const sets = level === "Beginner" ? 2 : 3;
    const reps = level === "Advanced" ? 8 : 10;
    return selected.map(e => ({
        name: e.name,
        sets,
        reps,
        xp: Math.round((sets * reps * (level === "Advanced" ? 2 : level === "Intermediate" ? 1.5 : 1)) / 2),
    }));
}
// Body map positions for SVG-based muscle highlighting
export const musclePositions = {
    "Chest": { x: 35, y: 22, w: 30, h: 10 },
    "Upper Chest": { x: 37, y: 20, w: 26, h: 6 },
    "Shoulders": { x: 25, y: 18, w: 50, h: 6 },
    "Triceps": { x: 18, y: 28, w: 12, h: 12 },
    "Biceps": { x: 70, y: 28, w: 12, h: 12 },
    "Forearms": { x: 15, y: 40, w: 10, h: 10 },
    "Core": { x: 38, y: 35, w: 24, h: 12 },
    "Quadriceps": { x: 32, y: 55, w: 36, h: 14 },
    "Glutes": { x: 35, y: 48, w: 30, h: 8 },
    "Hamstrings": { x: 33, y: 60, w: 34, h: 12 },
    "Calves": { x: 35, y: 75, w: 30, h: 10 },
    "Lats": { x: 28, y: 25, w: 44, h: 14 },
    "Lower Back": { x: 37, y: 38, w: 26, h: 10 },
    "Full Body": { x: 25, y: 15, w: 50, h: 70 },
    "Hip Flexors": { x: 35, y: 48, w: 30, h: 6 },
    "Brachialis": { x: 72, y: 30, w: 10, h: 8 },
    "Legs": { x: 30, y: 52, w: 40, h: 30 },
};
