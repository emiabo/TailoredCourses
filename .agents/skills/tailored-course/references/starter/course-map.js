// Source of truth for this course. Modules appear on the course map in this order; row is the lane.
window.COURSE = {
  key: "Home Espresso",
  title: "Home Espresso",
  outcome: "After this course I can dial in a new bag of beans in under five shots.",
  motivation: "Diagnose inconsistent shots on a manual machine.",
  depth: "working",
  created: "2026-12-30",
  edges: {
    known: [
      { text: "You can adjust the grind on a burr grinder and weigh a dose.", modules: ["extraction"] }
    ],
    shaky: [],
    new: ["Pressure profiling"]
  },
  parts: ["Fundamentals", "Dialing in"],
  order: ["extraction", "pressure"],
  modules: [
    { id: "extraction", num: "1", part: 0, row: 0, file: "01-extraction.html",
      title: "What extraction means", goal: "Predict how grind, dose and time change a shot's taste.", after: [],
      sections: ["Flow through the coffee bed", "Reading the shot time"],
      exercise: "Time two shots at different grind settings while holding dose and yield steady." },
    { id: "lever-history", num: "S1", part: 0, row: 1, side: true,
      file: "s1-lever-history.html", title: "Where the lever machine came from", goal: "Explain how a lever creates pressure.", after: ["extraction"] },
    { id: "pressure", num: "2", part: 1, row: 0, file: "02-pressure.html",
      title: "Pressure during a shot", goal: "Relate a pressure change to the flow of espresso.", after: ["extraction"] }
  ]
};
