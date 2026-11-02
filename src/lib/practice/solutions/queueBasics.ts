import { arrayFrame, PTR } from "../../demos/problems/helpers";
import type { Frame } from "../../types";
import type { ProblemSolution } from "../helpers";
import { langs } from "../helpers";

export const numberOfRecentCallsSolution: ProblemSolution = {
  approach:
    "Keep request timestamps in a queue. On ping(t), enqueue t and dequeue anything older than t−3000. Queue size is the answer. O(n) total, O(n) space.",
  templates: langs(
    `class RecentCounter:
    def __init__(self):
        self.q = []
    def ping(self, t):
        self.q.append(t)
        while self.q[0] < t - 3000:
            self.q.pop(0)
        return len(self.q)`,
    `class RecentCounter {
public:
    queue<int> q;
    int ping(int t) {
        q.push(t);
        while (q.front() < t - 3000) q.pop();
        return (int)q.size();
    }
};`,
    `class RecentCounter {
    Deque<Integer> q = new ArrayDeque<>();
    public int ping(int t) {
        q.offer(t);
        while (q.peek() < t - 3000) q.poll();
        return q.size();
    }
}`,
    `class RecentCounter {
  constructor() { this.q = []; }
  ping(t) {
    this.q.push(t);
    while (this.q[0] < t - 3000) this.q.shift();
    return this.q.length;
  }
}`,
  ),
  frames: (() => {
    const pings = [1, 100, 3001, 3002];
    let q: number[] = [];
    const frames: Frame[] = [
      arrayFrame("3000 ms window", "Count pings in [t−3000, t]. Drop anything older from the front.", [], {}, {
        note: "queue of timestamps",
      }),
    ];
    for (const t of pings) {
      q = [...q, t];
      while (q[0] < t - 3000) q = q.slice(1);
      frames.push(
        arrayFrame(
          `ping(${t})`,
          `Window [${t - 3000}, ${t}]. Queue holds ${q.length} request(s).`,
          q,
          Object.fromEntries(q.map((_, i) => [i, i === q.length - 1 ? "active" : "window"])),
          {
            pointers: [
              { name: "front", index: 0, color: PTR.L },
              { name: "rear", index: q.length - 1, color: PTR.R },
            ],
            note: `answer = ${q.length}`,
          },
        ),
      );
    }
    return frames;
  })(),
};

export const timeNeededToBuyTicketsSolution: ProblemSolution = {
  approach:
    "Simulate the queue: each person buys one ticket per turn and rejoins the back if they still need more — or count mathematically. O(n·tickets) sim / O(n) closed form.",
  templates: langs(
    `def timeRequiredToBuy(tickets, k):
    t = 0
    while True:
        for i in range(len(tickets)):
            if tickets[i] == 0: continue
            tickets[i] -= 1; t += 1
            if i == k and tickets[i] == 0: return t`,
    `int timeRequiredToBuy(vector<int>& tickets, int k) {
    int t = 0;
    while (true) {
        for (int i = 0; i < (int)tickets.size(); i++) {
            if (tickets[i] == 0) continue;
            tickets[i]--; t++;
            if (i == k && tickets[i] == 0) return t;
        }
    }
}`,
    `int timeRequiredToBuy(int[] tickets, int k) {
    int t = 0;
    while (true) {
        for (int i = 0; i < tickets.length; i++) {
            if (tickets[i] == 0) continue;
            tickets[i]--; t++;
            if (i == k && tickets[i] == 0) return t;
        }
    }
}`,
    `function timeRequiredToBuy(tickets, k) {
  let t = 0;
  while (true) {
    for (let i = 0; i < tickets.length; i++) {
      if (tickets[i] === 0) continue;
      tickets[i]--; t++;
      if (i === k && tickets[i] === 0) return t;
    }
  }
}`,
  ),
  frames: (() => {
    let tickets = [2, 3, 2];
    const k = 2;
    const frames: Frame[] = [
      arrayFrame("tickets = [2,3,2], k=2", "Person k must finish. Each second the front buys 1 and rejoins if still needy.", tickets, { 2: "active" }, {
        note: "k at index 2",
        pointers: [{ name: "k", index: 2, color: PTR.M }],
      }),
    ];
    let t = 0;
    const steps = [
      [1, 3, 2],
      [1, 2, 2],
      [1, 2, 1],
      [0, 2, 1],
      [0, 1, 1],
      [0, 1, 0],
    ];
    for (const next of steps) {
      t += 1;
      tickets = next;
      frames.push(
        arrayFrame(
          `t = ${t}`,
          tickets[k] === 0
            ? "Person k reaches 0 — done."
            : "Someone bought one ticket; line rotates conceptually.",
          tickets,
          Object.fromEntries(
            tickets.map((v, i) => [
              i,
              i === k && v === 0 ? "match" : i === k ? "active" : v === 0 ? "done" : "window",
            ]),
          ),
          { note: `seconds = ${t}` },
        ),
      );
    }
    return frames;
  })(),
};

export const movingAverageSolution: ProblemSolution = {
  approach:
    "Keep the last size values in a queue with a running sum. On next(val), enqueue, add to sum; if over capacity, dequeue and subtract. Return sum/count. O(1) per call.",
  templates: langs(
    `class MovingAverage:
    def __init__(self, size):
        self.size, self.q, self.s = size, [], 0
    def next(self, val):
        self.q.append(val); self.s += val
        if len(self.q) > self.size:
            self.s -= self.q.pop(0)
        return self.s / len(self.q)`,
    `class MovingAverage {
    int size; queue<int> q; double s = 0;
public:
    MovingAverage(int size): size(size) {}
    double next(int val) {
        q.push(val); s += val;
        if ((int)q.size() > size) { s -= q.front(); q.pop(); }
        return s / q.size();
    }
};`,
    `class MovingAverage {
    int size; Deque<Integer> q = new ArrayDeque<>(); double s = 0;
    MovingAverage(int size) { this.size = size; }
    public double next(int val) {
        q.offer(val); s += val;
        if (q.size() > size) s -= q.poll();
        return s / q.size();
    }
}`,
    `class MovingAverage {
  constructor(size) { this.size = size; this.q = []; this.s = 0; }
  next(val) {
    this.q.push(val); this.s += val;
    if (this.q.length > this.size) this.s -= this.q.shift();
    return this.s / this.q.length;
  }
}`,
  ),
  frames: (() => {
    const size = 3;
    const vals = [1, 10, 3, 5];
    let q: number[] = [];
    let s = 0;
    const frames: Frame[] = [
      arrayFrame("MovingAverage(3)", "Window of last 3 values. Drop the oldest when full.", [], {}, {
        note: "size = 3",
      }),
    ];
    for (const val of vals) {
      q = [...q, val];
      s += val;
      if (q.length > size) {
        s -= q[0];
        q = q.slice(1);
      }
      frames.push(
        arrayFrame(
          `next(${val})`,
          `sum=${s}, count=${q.length} → avg ${(s / q.length).toFixed(2)}`,
          q,
          Object.fromEntries(q.map((_, i) => [i, i === q.length - 1 ? "active" : "window"])),
          { note: `avg = ${(s / q.length).toFixed(2)}` },
        ),
      );
    }
    return frames;
  })(),
};
