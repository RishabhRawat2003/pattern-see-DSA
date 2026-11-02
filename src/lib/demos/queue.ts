import type { Frame } from "../types";

export function queueBasicsFrames(): Frame[] {
  const ops = ["enq 4", "enq 7", "enq 1", "deq", "enq 9", "deq"];
  let q: number[] = [];
  const frames: Frame[] = [
    {
      kind: "array",
      title: "Empty queue",
      caption: "Enqueue at the rear. Dequeue from the front. First in, first out.",
      cells: [],
      note: "front → rear",
    },
  ];

  for (const op of ops) {
    if (op.startsWith("enq")) {
      const x = Number(op.split(" ")[1]);
      q = [...q, x];
      frames.push({
        kind: "array",
        title: `Enqueue ${x}`,
        caption: `${x} joins the rear. Everyone already waiting stays ahead.`,
        cells: q.map((value, i) => ({
          value,
          tone: i === q.length - 1 ? "active" : "window",
        })),
        pointers:
          q.length > 0
            ? [
                { name: "front", index: 0, color: "#34d399" },
                { name: "rear", index: q.length - 1, color: "#f472b6" },
              ]
            : [],
        note: `queue = [${q.join(", ")}]`,
      });
    } else {
      const left = q[0];
      q = q.slice(1);
      frames.push({
        kind: "array",
        title: `Dequeue ${left}`,
        caption: "Serve the front. The next person becomes the new front.",
        cells: [left, ...q].map((value, i) => ({
          value,
          tone: i === 0 ? "match" : "window",
        })),
        note: `served ${left} · queue = [${q.join(", ")}]`,
      });
      frames.push({
        kind: "array",
        title: "After dequeue",
        caption: q.length ? `Front is now ${q[0]}.` : "Queue empty.",
        cells: q.map((value, i) => ({
          value,
          tone: i === 0 ? "active" : "window",
        })),
        pointers:
          q.length > 0
            ? [
                { name: "front", index: 0, color: "#34d399" },
                ...(q.length > 1
                  ? [{ name: "rear", index: q.length - 1, color: "#f472b6" }]
                  : []),
              ]
            : [],
        note: `queue = [${q.join(", ")}]`,
      });
    }
  }

  frames.push({
    kind: "array",
    title: "FIFO done",
    caption: "Arrival order was 4, 7, 1, 9. Service order started 4, 7 — same order.",
    cells: q.map((value) => ({ value, tone: "match" })),
    note: `left = [${q.join(", ")}]`,
  });
  return frames;
}

export function circularQueueFrames(): Frame[] {
  const cap = 4;
  const buf: (number | string)[] = Array(cap).fill("·");
  let front = 0;
  let rear = 0;
  let size = 0;

  const occupied = (i: number) => {
    if (size === 0) return false;
    if (size === cap) return true;
    if (front < rear) return i >= front && i < rear;
    return i >= front || i < rear;
  };

  const snap = (title: string, caption: string, active = -1): Frame => ({
    kind: "array",
    title,
    caption,
    cells: buf.map((value, i) => ({
      value,
      tone: i === active ? "active" : occupied(i) ? "window" : "idle",
    })),
    pointers:
      size === 0
        ? [{ name: "f=r", index: front, color: "#fbbf24" }]
        : [
            { name: "front", index: front, color: "#34d399" },
            { name: "rear", index: (rear - 1 + cap) % cap, color: "#f472b6" },
          ],
    note: `size ${size}/${cap}`,
  });

  const frames: Frame[] = [
    snap("Ring of capacity 4", "Indices wrap with mod. Empty slots get reused after dequeue."),
  ];

  const enq = (x: number) => {
    buf[rear] = x;
    const at = rear;
    rear = (rear + 1) % cap;
    size += 1;
    frames.push(snap(`Enqueue ${x}`, `Write at rear, then rear = (rear+1) % ${cap}.`, at));
  };

  const deq = () => {
    const x = buf[front] as number;
    buf[front] = "·";
    const at = front;
    front = (front + 1) % cap;
    size -= 1;
    frames.push(snap(`Dequeue ${x}`, `Read front, clear slot, front = (front+1) % ${cap}.`, at));
  };

  enq(10);
  enq(20);
  enq(30);
  deq();
  deq();
  enq(40);
  enq(50);
  frames.push(
    snap(
      "Wrapped",
      "After freeing the front, new values reused indices 0 and 1. That is the circle.",
    ),
  );
  return frames;
}

export function queueUsingStacksFrames(): Frame[] {
  const inSt: number[] = [];
  const outSt: number[] = [];
  const frames: Frame[] = [
    {
      kind: "stack",
      title: "Two stacks = one queue",
      caption: "Push onto in. When you need the front, pour in → out so the oldest rises to the top of out.",
      cells: [],
      stackItems: [],
      note: "in=[]  out=[]",
    },
  ];

  const note = () => `in=[${inSt.join(",")}]  out=[${outSt.join(",")}]`;

  for (const x of [1, 2, 3]) {
    inSt.push(x);
    frames.push({
      kind: "stack",
      title: `Push ${x}`,
      caption: "New arrivals land on the input stack. Cheap O(1).",
      cells: [1, 2, 3].map((v, i) => ({
        value: v,
        tone: v === x ? "active" : v < x ? "done" : "idle",
      })),
      stackItems: inSt.map((value, i) => ({
        value: String(value),
        tone: i === inSt.length - 1 ? "active" : "idle",
      })),
      note: note(),
    });
  }

  while (inSt.length) outSt.push(inSt.pop()!);
  frames.push({
    kind: "stack",
    title: "Pour in → out",
    caption: "First peek/pop triggers the pour. Bottom of in becomes top of out — that is FIFO.",
    cells: [1, 2, 3].map((value) => ({ value, tone: "window" })),
    stackItems: outSt.map((value, i) => ({
      value: String(value),
      tone: i === outSt.length - 1 ? "match" : "idle",
    })),
    note: note(),
  });

  const front = outSt.pop()!;
  frames.push({
    kind: "stack",
    title: `Pop front ${front}`,
    caption: "Top of out is the oldest push. Amortized O(1) — each element pours at most once.",
    cells: [1, 2, 3].map((value) => ({
      value,
      tone: value === front ? "match" : "done",
    })),
    stackItems: outSt.map((value) => ({ value: String(value) })),
    note: note(),
  });

  frames.push({
    kind: "stack",
    title: "Still a queue",
    caption: "Next pop yields 2, then 3 — arrival order preserved.",
    cells: [2, 3].map((value) => ({ value, tone: "match" })),
    stackItems: outSt.map((value) => ({ value: String(value), tone: "active" })),
    note: note(),
  });
  return frames;
}

export function dequePatternsFrames(): Frame[] {
  const a = [1, 3, -1, -3, 5, 3, 6, 7];
  const k = 3;
  const dq: number[] = [];
  const frames: Frame[] = [
    {
      kind: "array",
      title: `Sliding window max · k=${k}`,
      caption: "Deque stores indices in decreasing value order. Front is always the max of the window.",
      cells: a.map((value) => ({ value })),
      note: "deque of indices",
    },
  ];

  for (let i = 0; i < a.length; i++) {
    while (dq.length && dq[0] <= i - k) dq.shift();
    while (dq.length && a[dq[dq.length - 1]] <= a[i]) dq.pop();
    dq.push(i);
    if (i >= k - 1) {
      const lo = i - k + 1;
      frames.push({
        kind: "array",
        title: `Window [${lo}..${i}]`,
        caption: `Max is a[${dq[0]}]=${a[dq[0]]}. Drop stale fronts and smaller backs.`,
        cells: a.map((value, j) => ({
          value,
          tone:
            j === dq[0]
              ? "match"
              : j >= lo && j <= i
                ? "window"
                : j === i
                  ? "active"
                  : "idle",
        })),
        window: [lo, i],
        pointers: [{ name: "i", index: i, color: "#fbbf24" }],
        note: `deque=[${dq.map((d) => a[d]).join(", ")}] · max=${a[dq[0]]}`,
      });
    } else {
      frames.push({
        kind: "array",
        title: `Fill to k · i=${i}`,
        caption: "Still growing the first window. Deque stays decreasing.",
        cells: a.map((value, j) => ({
          value,
          tone: j === i ? "active" : j <= i ? "window" : "idle",
        })),
        note: `deque=[${dq.map((d) => a[d]).join(", ")}]`,
      });
    }
  }

  frames.push({
    kind: "array",
    title: "O(n) window max",
    caption: "Each index enters and leaves the deque at most once — linear time.",
    cells: a.map((value) => ({ value, tone: "match" })),
    note: "answer includes 3,3,5,5,6,7",
  });
  return frames;
}
