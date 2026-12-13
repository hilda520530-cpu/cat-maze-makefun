// The three cat guides who narrate a run: Monday, Golden and Blue.
//
// Monday is the calm long-haired gentleman in a burgundy bow tie, Golden is
// the orange cat in round glasses who talks like a tender three-year-old boy
// mixing in British-flavoured English, and Blue is the grey cat in a purple
// crown with a tsundere-princess streak. Lines rotate by event so the same
// moment never always sounds the same.

export const GUIDES = [
  {
    name: "Monday",
    badge: "🎀",
    start: "Monday：慢慢來，出口就在前面，我陪你走。🎀",
    collect: "Monday：收得好，穩穩地繼續。🎀",
    bump: "Monday：這邊是牆，換個方向就好。🎀",
    hint: "Monday：黃金路線亮起來了，跟著走。🎀",
    win: "Monday：漂亮地走出來了。🎀",
  },
  {
    name: "Golden",
    badge: "👓",
    start: "Golden：Play with me! 一起找出口嘛！👓",
    collect: "Golden：Yay! Again again, play with me! 👓",
    bump: "Golden：Ouchie… wall! 換一邊換一邊！👓",
    hint: "Golden：Look look! 金色的路，follow me! 👓",
    win: "Golden：Merry play time, again again! 👓",
  },
  {
    name: "Blue",
    badge: "👑",
    start: "Blue：哼，跟緊本公主，別迷路了。👑",
    collect: "Blue：哼，算你有點眼光。👑",
    bump: "Blue：笨蛋，那邊是牆啦。👑",
    hint: "Blue：本公主才不是幫你，是怕你太慢。👑",
    win: "Blue：哼，算你厲害……做得不錯。👑",
  },
];

// Pick a guide line for an event, rotating through the trio by a counter the
// caller advances, so consecutive events change speaker.
export function guideLine(event, turn) {
  const guide = GUIDES[Math.abs(turn) % GUIDES.length];
  return guide[event] || guide.start;
}
