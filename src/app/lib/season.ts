export type Season = "christmas" | "newyear";

/** Christmas runs Dec 1–25, New Year Dec 26 – Jan 7, by the visitor's own clock. */
export function currentSeason(date = new Date()): Season | null {
  const month = date.getMonth(), day = date.getDate();
  if (month === 11) return day <= 25 ? "christmas" : "newyear";
  if (month === 0 && day <= 7) return "newyear";
  return null;
}

export function greeting(season: Season, date = new Date()) {
  if (season === "christmas") return "Merry Christmas!";
  const year = date.getMonth() === 11 ? date.getFullYear() + 1 : date.getFullYear();
  return `Happy New Year ${year}!`;
}
