import type { Frame } from "../../types";
import type { ProblemSolution } from "../helpers";
import { langs } from "../helpers";

export const implementQueueUsingStacksSolution: ProblemSolution = {
  approach:
    "Two stacks: push onto in. On peek/pop, if out is empty pour in→out (reverses order). Front is out.top. Amortized O(1) per op, O(n) space.",
  templates: langs(
    `class MyQueue:
    def __init__(self):
        self.inn, self.out = [], []
    def push(self, x):
        self.inn.append(x)
    def pop(self):
        self.peek(); return self.out.pop()
    def peek(self):
        if not self.out:
            while self.inn: self.out.append(self.inn.pop())
        return self.out[-1]
    def empty(self):
        return not self.inn and not self.out`,
    `class MyQueue {
    stack<int> in, out;
    void pour() { while (!in.empty()) { out.push(in.top()); in.pop(); } }
public:
    void push(int x) { in.push(x); }
    int pop() { int v = peek(); out.pop(); return v; }
    int peek() { if (out.empty()) pour(); return out.top(); }
    bool empty() { return in.empty() && out.empty(); }
};`,
    `class MyQueue {
    Deque<Integer> in = new ArrayDeque<>(), out = new ArrayDeque<>();
    void pour() { while (!in.isEmpty()) out.push(in.pop()); }
    public void push(int x) { in.push(x); }
    public int pop() { int v = peek(); out.pop(); return v; }
    public int peek() { if (out.isEmpty()) pour(); return out.peek(); }
    public boolean empty() { return in.isEmpty() && out.isEmpty(); }
}`,
    `class MyQueue {
  constructor() { this.in = []; this.out = []; }
  push(x) { this.in.push(x); }
  pop() { this.peek(); return this.out.pop(); }
  peek() {
    if (!this.out.length) while (this.in.length) this.out.push(this.in.pop());
    return this.out.at(-1);
  }
  empty() { return !this.in.length && !this.out.length; }
}`,
  ),
  frames: (() => {
    const frames: Frame[] = [
      {
        kind: "stack",
        title: "MyQueue empty",
        caption: "in receives pushes. out serves the front after a pour.",
        cells: [],
        stackItems: [],
        note: "in=[] out=[]",
      },
      {
        kind: "stack",
        title: "push(1), push(2)",
        caption: "Both land on in. Oldest is buried at the bottom.",
        cells: [{ value: 1, tone: "done" }, { value: 2, tone: "active" }],
        stackItems: [
          { value: "1" },
          { value: "2", tone: "active" },
        ],
        note: "in=[1,2] out=[]",
      },
      {
        kind: "stack",
        title: "peek → pour",
        caption: "out empty → pour. 1 rises to the top of out.",
        cells: [{ value: 1, tone: "match" }, { value: 2, tone: "window" }],
        stackItems: [
          { value: "2" },
          { value: "1", tone: "match" },
        ],
        note: "in=[] out=[2,1] (top=1)",
      },
      {
        kind: "stack",
        title: "pop() → 1",
        caption: "FIFO: first pushed is first removed.",
        cells: [{ value: 1, tone: "match" }, { value: 2, tone: "done" }],
        stackItems: [{ value: "2", tone: "active" }],
        note: "in=[] out=[2]",
      },
    ];
    return frames;
  })(),
};

export const implementStackUsingQueuesSolution: ProblemSolution = {
  approach:
    "One queue: on push, enqueue then rotate previous elements behind the new top. Pop/top are O(1) at the front. O(n) push, O(1) pop.",
  templates: langs(
    `class MyStack:
    def __init__(self):
        from collections import deque
        self.q = deque()
    def push(self, x):
        self.q.append(x)
        for _ in range(len(self.q) - 1):
            self.q.append(self.q.popleft())
    def pop(self):
        return self.q.popleft()
    def top(self):
        return self.q[0]
    def empty(self):
        return not self.q`,
    `class MyStack {
    queue<int> q;
public:
    void push(int x) {
        q.push(x);
        for (int i = 0; i < (int)q.size() - 1; i++) { q.push(q.front()); q.pop(); }
    }
    int pop() { int v = q.front(); q.pop(); return v; }
    int top() { return q.front(); }
    bool empty() { return q.empty(); }
};`,
    `class MyStack {
    Deque<Integer> q = new ArrayDeque<>();
    public void push(int x) {
        q.offer(x);
        for (int i = 0; i < q.size() - 1; i++) q.offer(q.poll());
    }
    public int pop() { return q.poll(); }
    public int top() { return q.peek(); }
    public boolean empty() { return q.isEmpty(); }
}`,
    `class MyStack {
  constructor() { this.q = []; }
  push(x) {
    this.q.push(x);
    for (let i = 0; i < this.q.length - 1; i++) this.q.push(this.q.shift());
  }
  pop() { return this.q.shift(); }
  top() { return this.q[0]; }
  empty() { return !this.q.length; }
}`,
  ),
  frames: (() => {
    const frames: Frame[] = [
      {
        kind: "array",
        title: "Stack via one queue",
        caption: "After each push, rotate so the newest sits at the front.",
        cells: [],
        note: "front = top",
      },
      {
        kind: "array",
        title: "push(1)",
        caption: "Only element — already the top.",
        cells: [{ value: 1, tone: "active" }],
        pointers: [{ name: "top", index: 0, color: "#fbbf24" }],
      },
      {
        kind: "array",
        title: "push(2) then rotate",
        caption: "Enqueue 2, move 1 behind it. Front is 2 (LIFO).",
        cells: [
          { value: 2, tone: "match" },
          { value: 1, tone: "window" },
        ],
        pointers: [{ name: "top", index: 0, color: "#fbbf24" }],
        note: "queue front→back: 2, 1",
      },
      {
        kind: "array",
        title: "pop() → 2",
        caption: "Dequeue front. Stack pop matches.",
        cells: [{ value: 1, tone: "active" }],
        note: "left = [1]",
      },
    ];
    return frames;
  })(),
};

export const designFrontMiddleBackQueueSolution: ProblemSolution = {
  approach:
    "Two deques (or lists) kept balanced so the middle is cheap. Push/pop at front, middle, back in O(1) amortized by shifting one element between halves when sizes differ by >1.",
  templates: langs(
    `class FrontMiddleBackQueue:
    def __init__(self):
        from collections import deque
        self.l, self.r = deque(), deque()
    def _balance(self):
        if len(self.l) > len(self.r): self.r.appendleft(self.l.pop())
        if len(self.r) > len(self.l) + 1: self.l.append(self.r.popleft())
    def pushFront(self, v):
        self.l.appendleft(v); self._balance()
    def pushMiddle(self, v):
        self.l.append(v); self._balance()
    def pushBack(self, v):
        self.r.append(v); self._balance()
    def popFront(self):
        if not self.l and not self.r: return -1
        v = self.l.popleft() if self.l else self.r.popleft()
        self._balance(); return v
    def popMiddle(self):
        if not self.l and not self.r: return -1
        v = self.r.popleft() if len(self.r) > len(self.l) else self.l.pop()
        self._balance(); return v
    def popBack(self):
        if not self.l and not self.r: return -1
        v = self.r.pop() if self.r else self.l.pop()
        self._balance(); return v`,
    `// Two deques L|R; keep |R| = |L| or |L|+1. Middle is R.front().
class FrontMiddleBackQueue {
    deque<int> L, R;
    void bal() {
        if (L.size() > R.size()) { R.push_front(L.back()); L.pop_back(); }
        if (R.size() > L.size() + 1) { L.push_back(R.front()); R.pop_front(); }
    }
public:
    void pushFront(int v) { L.push_front(v); bal(); }
    void pushMiddle(int v) { L.push_back(v); bal(); }
    void pushBack(int v) { R.push_back(v); bal(); }
    int popFront() {
        if (L.empty() && R.empty()) return -1;
        int v = L.empty() ? R.front() : L.front();
        if (L.empty()) R.pop_front(); else L.pop_front(); bal(); return v;
    }
    int popMiddle() {
        if (L.empty() && R.empty()) return -1;
        int v; if (R.size() > L.size()) { v = R.front(); R.pop_front(); }
        else { v = L.back(); L.pop_back(); } bal(); return v;
    }
    int popBack() {
        if (L.empty() && R.empty()) return -1;
        int v = R.empty() ? L.back() : R.back();
        if (R.empty()) L.pop_back(); else R.pop_back(); bal(); return v;
    }
};`,
    `class FrontMiddleBackQueue {
    Deque<Integer> L = new ArrayDeque<>(), R = new ArrayDeque<>();
    void bal() {
        if (L.size() > R.size()) { R.addFirst(L.removeLast()); }
        if (R.size() > L.size() + 1) { L.addLast(R.removeFirst()); }
    }
    public void pushFront(int v) { L.addFirst(v); bal(); }
    public void pushMiddle(int v) { L.addLast(v); bal(); }
    public void pushBack(int v) { R.addLast(v); bal(); }
    public int popFront() {
        if (L.isEmpty() && R.isEmpty()) return -1;
        int v = L.isEmpty() ? R.removeFirst() : L.removeFirst(); bal(); return v;
    }
    public int popMiddle() {
        if (L.isEmpty() && R.isEmpty()) return -1;
        int v = R.size() > L.size() ? R.removeFirst() : L.removeLast(); bal(); return v;
    }
    public int popBack() {
        if (L.isEmpty() && R.isEmpty()) return -1;
        int v = R.isEmpty() ? L.removeLast() : R.removeLast(); bal(); return v;
    }
}`,
    `class FrontMiddleBackQueue {
  constructor() { this.L = []; this.R = []; }
  bal() {
    if (this.L.length > this.R.length) this.R.unshift(this.L.pop());
    if (this.R.length > this.L.length + 1) this.L.push(this.R.shift());
  }
  pushFront(v) { this.L.unshift(v); this.bal(); }
  pushMiddle(v) { this.L.push(v); this.bal(); }
  pushBack(v) { this.R.push(v); this.bal(); }
  popFront() {
    if (!this.L.length && !this.R.length) return -1;
    const v = this.L.length ? this.L.shift() : this.R.shift();
    this.bal(); return v;
  }
  popMiddle() {
    if (!this.L.length && !this.R.length) return -1;
    const v = this.R.length > this.L.length ? this.R.shift() : this.L.pop();
    this.bal(); return v;
  }
  popBack() {
    if (!this.L.length && !this.R.length) return -1;
    const v = this.R.length ? this.R.pop() : this.L.pop();
    this.bal(); return v;
  }
}`,
  ),
  frames: (() => {
    const frames: Frame[] = [
      {
        kind: "array",
        title: "Two halves L | R",
        caption: "Keep R one longer when odd so middle = R.front.",
        cells: [],
        note: "L=[] R=[]",
      },
      {
        kind: "array",
        title: "pushFront(1), pushBack(2)",
        caption: "Balance after each write.",
        cells: [
          { value: 1, tone: "window" },
          { value: 2, tone: "active" },
        ],
        note: "L=[1] R=[2] · middle=2",
      },
      {
        kind: "array",
        title: "pushMiddle(3)",
        caption: "Insert before current middle; rebalance.",
        cells: [
          { value: 1, tone: "window" },
          { value: 3, tone: "match" },
          { value: 2, tone: "window" },
        ],
        note: "order 1,3,2",
      },
      {
        kind: "array",
        title: "popMiddle() → 3",
        caption: "Middle pops in O(1) with the twin-deque trick.",
        cells: [
          { value: 1, tone: "done" },
          { value: 2, tone: "done" },
        ],
        note: "left 1,2",
      },
    ];
    return frames;
  })(),
};
