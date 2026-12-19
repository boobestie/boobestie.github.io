/* The 11 questions. Answers are stored as numbers: the option's position, or 1–11 for a slider (s).
   The server checks the same ranges (make_wish in supabase/0001_init.sql): keep the two in step.
   c = how "in common" reads in the chat when both ghosts gave the same answer. */
window.QUESTIONS = [
  { q: "Which language do you want to chat in?", o: ["English", "Spanish · Español", "Hindi · हिन्दी", "Portuguese · Português", "French · Français", "Arabic · العربية", "Indonesian · Bahasa", "Something else"],
    c: (o) => `You both chat in ${o.split(" · ")[0]}` },
  { q: "What are you here for?", o: ["A new bestie", "Someone to talk to at odd hours", "A friend in another country", "Just curious"],
    c: (o) => `You're both here for ${o.charAt(0).toLowerCase() + o.slice(1)}` },
  { q: "Your comfort song is mostly…", o: ["Pop", "Hip-hop", "Rock or indie", "K-pop", "Lo-fi", "Bollywood or regional", "Classical or jazz"],
    c: (o) => `Same comfort music: ${o.toLowerCase()}` },
  { q: "Midnight snack?", o: ["Noodles", "Something sweet", "Chips", "Leftovers", "Fruit, honestly", "I'm asleep by then"],
    c: (o) => (o.startsWith("I'm") ? "You're both asleep by midnight" : `Same midnight snack: ${o.toLowerCase()}`) },
  { q: "Your perfect weekend?", s: ["Blanket burrito", "Out all day"], c: () => "The same idea of a perfect weekend" },
  { q: "How do you text?", o: ["Long paragraphs", "Quick one-liners", "Mostly emoji", "Depends on the mood"],
    c: (o) => `You text the same way: ${o.toLowerCase()}` },
  { q: "Your humour, in one pick.", o: ["Memes", "Sarcasm", "Dark", "Wholesome", "Terrible puns"],
    c: (o) => `Same humour: ${o.toLowerCase()}` },
  { q: "What could you talk about for hours?", o: ["Shows and films", "Music", "Games", "Books", "Food", "Space", "Sport", "Fashion"],
    c: (o) => `You could both talk about ${o.toLowerCase()} for hours` },
  { q: "Quiet or loud?", s: ["Quiet", "Loud"], c: () => "The same social battery" },
  { q: "We'll be besties if you…", o: ["reply fast", "send me memes", "listen without fixing things", "are up for silly debates"],
    c: (o) => `You both want a bestie who'll ${o.replace("me ", "you ")}` },
  { q: "When should your bestie arrive?", o: ["11:11 in the morning", "11:11 at night"], clock: true },
];
