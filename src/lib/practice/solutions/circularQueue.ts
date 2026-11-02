import { arrayFrame, PTR } from "../../demos/problems/helpers";
import type { Frame } from "../../types";
import type { ProblemSolution } from "../helpers";
import { langs } from "../helpers";

export const designCircularQueueSolution: ProblemSolution = {
  approach:
    "Fixed array + front index + size (or rear). EnQueue/DeQueue update indices with mod capacity. Full when size==k, empty when size==0. O(1) ops, O(k) space.",
  templates: langs(
    `class MyCircularQueue:
    def __init__(self, k):
        self.a, self.k, self.f, self.n = [0]*k, k, 0, 0
    def enQueue(self, v):
        if self.isFull(): return False
        self.a[(self.f + self.n) % self.k] = v; self.n += 1; return True
    def deQueue(self):
        if self.isEmpty(): return False
        self.f = (self.f + 1) % self.k; self.n -= 1; return True
    def Front(self):
        return -1 if self.isEmpty() else self.a[self.f]
    def Rear(self):
        return -1 if self.isEmpty() else self.a[(self.f + self.n - 1) % self.k]
    def isEmpty(self): return self.n == 0
    def isFull(self): return self.n == self.k`,
    `class MyCircularQueue {
    vector<int> a; int k, f = 0, n = 0;
public:
    MyCircularQueue(int k): a(k), k(k) {}
    bool enQueue(int v) {
        if (isFull()) return false;
        a[(f + n) % k] = v; n++; return true;
    }
    bool deQueue() {
        if (isEmpty()) return false;
        f = (f + 1) % k; n--; return true;
    }
    int Front() { return isEmpty() ? -1 : a[f]; }
    int Rear() { return isEmpty() ? -1 : a[(f + n - 1) % k]; }
    bool isEmpty() { return n == 0; }
    bool isFull() { return n == k; }
};`,
    `class MyCircularQueue {
    int[] a; int k, f = 0, n = 0;
    public MyCircularQueue(int k) { a = new int[k]; this.k = k; }
    public boolean enQueue(int v) {
        if (isFull()) return false;
        a[(f + n) % k] = v; n++; return true;
    }
    public boolean deQueue() {
        if (isEmpty()) return false;
        f = (f + 1) % k; n--; return true;
    }
    public int Front() { return isEmpty() ? -1 : a[f]; }
    public int Rear() { return isEmpty() ? -1 : a[(f + n - 1) % k]; }
    public boolean isEmpty() { return n == 0; }
    public boolean isFull() { return n == k; }
}`,
    `class MyCircularQueue {
  constructor(k) { this.a = Array(k); this.k = k; this.f = 0; this.n = 0; }
  enQueue(v) {
    if (this.isFull()) return false;
    this.a[(this.f + this.n) % this.k] = v; this.n++; return true;
  }
  deQueue() {
    if (this.isEmpty()) return false;
    this.f = (this.f + 1) % this.k; this.n--; return true;
  }
  Front() { return this.isEmpty() ? -1 : this.a[this.f]; }
  Rear() { return this.isEmpty() ? -1 : this.a[(this.f + this.n - 1) % this.k]; }
  isEmpty() { return this.n === 0; }
  isFull() { return this.n === this.k; }
}`,
  ),
  frames: (() => {
    const k = 3;
    let a: (number | string)[] = ["·", "·", "·"];
    let f = 0;
    let n = 0;
    const frames: Frame[] = [
      arrayFrame("MyCircularQueue(3)", "Ring buffer. Indices wrap with mod 3.", a, {}, { note: "empty" }),
    ];
    const show = (title: string, caption: string, active = -1) => {
      frames.push(
        arrayFrame(
          title,
          caption,
          a,
          Object.fromEntries(
            a.map((v, i) => [
              i,
              i === active ? "active" : v !== "·" ? "window" : "idle",
            ]),
          ),
          {
            pointers:
              n === 0
                ? [{ name: "f", index: f, color: PTR.M }]
                : [
                    { name: "front", index: f, color: PTR.L },
                    { name: "rear", index: (f + n - 1) % k, color: PTR.R },
                  ],
            note: `size ${n}/${k}`,
          },
        ),
      );
    };
    a[0] = 1; n = 1; show("enQueue(1)", "Write at (f+n)%k before bumping size.", 0);
    a[1] = 2; n = 2; show("enQueue(2)", "Rear advances.", 1);
    a[2] = 3; n = 3; show("enQueue(3)", "Full — next enQueue fails.", 2);
    a[0] = "·"; f = 1; n = 2; show("deQueue()", "Free front; f = (f+1)%3.", 0);
    a[0] = 4; n = 3; show("enQueue(4)", "Wrap to index 0. Ring reused.", 0);
    return frames;
  })(),
};

export const designCircularDequeSolution: ProblemSolution = {
  approach:
    "Same ring idea, but insert/delete at both ends. Track front and size; Front/Rear derive from them. All ops O(1).",
  templates: langs(
    `class MyCircularDeque:
    def __init__(self, k):
        self.a, self.k, self.f, self.n = [0]*k, k, 0, 0
    def insertFront(self, v):
        if self.isFull(): return False
        self.f = (self.f - 1 + self.k) % self.k
        self.a[self.f] = v; self.n += 1; return True
    def insertLast(self, v):
        if self.isFull(): return False
        self.a[(self.f + self.n) % self.k] = v; self.n += 1; return True
    def deleteFront(self):
        if self.isEmpty(): return False
        self.f = (self.f + 1) % self.k; self.n -= 1; return True
    def deleteLast(self):
        if self.isEmpty(): return False
        self.n -= 1; return True
    def getFront(self):
        return -1 if self.isEmpty() else self.a[self.f]
    def getRear(self):
        return -1 if self.isEmpty() else self.a[(self.f + self.n - 1) % self.k]
    def isEmpty(self): return self.n == 0
    def isFull(self): return self.n == self.k`,
    `class MyCircularDeque {
    vector<int> a; int k, f = 0, n = 0;
public:
    MyCircularDeque(int k): a(k), k(k) {}
    bool insertFront(int v) {
        if (isFull()) return false;
        f = (f - 1 + k) % k; a[f] = v; n++; return true;
    }
    bool insertLast(int v) {
        if (isFull()) return false;
        a[(f + n) % k] = v; n++; return true;
    }
    bool deleteFront() {
        if (isEmpty()) return false;
        f = (f + 1) % k; n--; return true;
    }
    bool deleteLast() {
        if (isEmpty()) return false;
        n--; return true;
    }
    int getFront() { return isEmpty() ? -1 : a[f]; }
    int getRear() { return isEmpty() ? -1 : a[(f + n - 1) % k]; }
    bool isEmpty() { return n == 0; }
    bool isFull() { return n == k; }
};`,
    `class MyCircularDeque {
    int[] a; int k, f = 0, n = 0;
    public MyCircularDeque(int k) { a = new int[k]; this.k = k; }
    public boolean insertFront(int v) {
        if (isFull()) return false;
        f = (f - 1 + k) % k; a[f] = v; n++; return true;
    }
    public boolean insertLast(int v) {
        if (isFull()) return false;
        a[(f + n) % k] = v; n++; return true;
    }
    public boolean deleteFront() {
        if (isEmpty()) return false;
        f = (f + 1) % k; n--; return true;
    }
    public boolean deleteLast() {
        if (isEmpty()) return false;
        n--; return true;
    }
    public int getFront() { return isEmpty() ? -1 : a[f]; }
    public int getRear() { return isEmpty() ? -1 : a[(f + n - 1) % k]; }
    public boolean isEmpty() { return n == 0; }
    public boolean isFull() { return n == k; }
}`,
    `class MyCircularDeque {
  constructor(k) { this.a = Array(k); this.k = k; this.f = 0; this.n = 0; }
  insertFront(v) {
    if (this.isFull()) return false;
    this.f = (this.f - 1 + this.k) % this.k;
    this.a[this.f] = v; this.n++; return true;
  }
  insertLast(v) {
    if (this.isFull()) return false;
    this.a[(this.f + this.n) % this.k] = v; this.n++; return true;
  }
  deleteFront() {
    if (this.isEmpty()) return false;
    this.f = (this.f + 1) % this.k; this.n--; return true;
  }
  deleteLast() {
    if (this.isEmpty()) return false;
    this.n--; return true;
  }
  getFront() { return this.isEmpty() ? -1 : this.a[this.f]; }
  getRear() { return this.isEmpty() ? -1 : this.a[(this.f + this.n - 1) % this.k]; }
  isEmpty() { return this.n === 0; }
  isFull() { return this.n === this.k; }
}`,
  ),
  frames: (() => {
    const frames: Frame[] = [
      arrayFrame("Deque ends", "insertFront moves f backward; insertLast writes at rear.", ["·", "·", "·", "·"], {}, {
        note: "capacity 4",
      }),
      arrayFrame("insertLast(1)", "Same as queue enqueue at rear.", [1, "·", "·", "·"], { 0: "active" }, {
        pointers: [
          { name: "front", index: 0, color: PTR.L },
          { name: "rear", index: 0, color: PTR.R },
        ],
      }),
      arrayFrame("insertFront(2)", "f steps left (mod). 2 is the new front.", [1, "·", "·", 2], { 3: "active", 0: "window" }, {
        pointers: [
          { name: "front", index: 3, color: PTR.L },
          { name: "rear", index: 0, color: PTR.R },
        ],
        note: "order front→rear: 2, 1",
      }),
      arrayFrame("insertLast(3)", "Rear grows forward.", [1, 3, "·", 2], { 1: "active", 0: "window", 3: "window" }, {
        note: "front→rear: 2, 1, 3",
      }),
      arrayFrame("deleteFront()", "Drop 2; front moves to 1.", [1, 3, "·", "·"], { 0: "match", 1: "window" }, {
        note: "front→rear: 1, 3",
      }),
    ];
    return frames;
  })(),
};

export const findWinnerCircularGameSolution: ProblemSolution = {
  approach:
    "Josephus with a queue: enqueue friends 1..n; for k−1 turns move front to back, then dequeue the k-th. Repeat until one remains. O(n·k) / O(n).",
  templates: langs(
    `def findTheWinner(n, k):
    from collections import deque
    q = deque(range(1, n + 1))
    while len(q) > 1:
        q.rotate(1 - k)
        q.popleft()
    return q[0]`,
    `int findTheWinner(int n, int k) {
    queue<int> q;
    for (int i = 1; i <= n; i++) q.push(i);
    while (q.size() > 1) {
        for (int i = 1; i < k; i++) { q.push(q.front()); q.pop(); }
        q.pop();
    }
    return q.front();
}`,
    `int findTheWinner(int n, int k) {
    Deque<Integer> q = new ArrayDeque<>();
    for (int i = 1; i <= n; i++) q.offer(i);
    while (q.size() > 1) {
        for (int i = 1; i < k; i++) q.offer(q.poll());
        q.poll();
    }
    return q.peek();
}`,
    `function findTheWinner(n, k) {
  const q = [];
  for (let i = 1; i <= n; i++) q.push(i);
  while (q.length > 1) {
    for (let i = 1; i < k; i++) q.push(q.shift());
    q.shift();
  }
  return q[0];
}`,
  ),
  frames: (() => {
    const frames: Frame[] = [
      arrayFrame("n=5, k=2", "Count every 2nd friend out. Queue rotates survivors to the back.", [1, 2, 3, 4, 5], {}, {
        note: "circle as queue",
      }),
      arrayFrame("Count 1, eliminate 2", "Move 1 to back, dequeue 2.", [3, 4, 5, 1], { 0: "window" }, {
        note: "removed 2",
      }),
      arrayFrame("Eliminate 4", "Same: pass 3, drop 4.", [5, 1, 3], {}, { note: "removed 4" }),
      arrayFrame("Eliminate 1", "Pass 5, drop 1.", [3, 5], {}, { note: "removed 1" }),
      arrayFrame("Eliminate 5", "Pass 3, drop 5. Winner is 3.", [3], { 0: "match" }, {
        note: "winner = 3",
      }),
    ];
    return frames;
  })(),
};
