import { arrayFrame, PTR } from "../../demos/problems/helpers";
import type { Frame } from "../../types";
import type { ProblemSolution } from "../helpers";
import { langs } from "../helpers";

export const slidingWindowMaximumSolution: ProblemSolution = {
  approach:
    "Monotonic decreasing deque of indices. Pop back while nums[back] ≤ nums[i]; pop front when out of window. Front is the max. O(n) time, O(k) space.",
  templates: langs(
    `def maxSlidingWindow(nums, k):
    from collections import deque
    q, out = deque(), []
    for i, x in enumerate(nums):
        while q and q[0] <= i - k: q.popleft()
        while q and nums[q[-1]] <= x: q.pop()
        q.append(i)
        if i >= k - 1: out.append(nums[q[0]])
    return out`,
    `vector<int> maxSlidingWindow(vector<int>& nums, int k) {
    deque<int> q; vector<int> out;
    for (int i = 0; i < (int)nums.size(); i++) {
        while (!q.empty() && q.front() <= i - k) q.pop_front();
        while (!q.empty() && nums[q.back()] <= nums[i]) q.pop_back();
        q.push_back(i);
        if (i >= k - 1) out.push_back(nums[q.front()]);
    }
    return out;
}`,
    `int[] maxSlidingWindow(int[] nums, int k) {
    Deque<Integer> q = new ArrayDeque<>();
    List<Integer> out = new ArrayList<>();
    for (int i = 0; i < nums.length; i++) {
        while (!q.isEmpty() && q.peekFirst() <= i - k) q.pollFirst();
        while (!q.isEmpty() && nums[q.peekLast()] <= nums[i]) q.pollLast();
        q.offerLast(i);
        if (i >= k - 1) out.add(nums[q.peekFirst()]);
    }
    return out.stream().mapToInt(x -> x).toArray();
}`,
    `function maxSlidingWindow(nums, k) {
  const q = [], out = [];
  for (let i = 0; i < nums.length; i++) {
    while (q.length && q[0] <= i - k) q.shift();
    while (q.length && nums[q.at(-1)] <= nums[i]) q.pop();
    q.push(i);
    if (i >= k - 1) out.push(nums[q[0]]);
  }
  return out;
}`,
  ),
  frames: (() => {
    const a = [1, 3, -1, -3, 5];
    const k = 3;
    const frames: Frame[] = [
      arrayFrame("nums, k=3", "Deque of decreasing candidates. Front index = window max.", a),
      arrayFrame("i=0..2", "First window [1,3,-1]. Max 3. Deque values [3,-1].", a, {
        0: "window",
        1: "match",
        2: "window",
      }, { window: [0, 2], note: "max=3" }),
      arrayFrame("i=3", "Window [3,-1,-3]. Still max 3.", a, {
        1: "match",
        2: "window",
        3: "window",
      }, { window: [1, 3], note: "max=3" }),
      arrayFrame("i=4", "5 clears the deque. New max 5.", a, {
        2: "window",
        3: "window",
        4: "match",
      }, { window: [2, 4], note: "max=5" }),
    ];
    return frames;
  })(),
};

export const firstUniqueInStreamSolution: ProblemSolution = {
  approach:
    "Queue of candidates + frequency map. On each char, bump count; enqueue if new. While front has count>1, dequeue. Front is the first non-repeating (or -1). O(n).",
  templates: langs(
    `def firstNonRepeating(stream):
    from collections import deque, Counter
    q, cnt, out = deque(), Counter(), []
    for ch in stream:
        cnt[ch] += 1
        q.append(ch)
        while q and cnt[q[0]] > 1: q.popleft()
        out.append(q[0] if q else '#')
    return ''.join(out)`,
    `string firstNonRepeating(string stream) {
    queue<char> q; unordered_map<char,int> cnt; string out;
    for (char ch : stream) {
        cnt[ch]++; q.push(ch);
        while (!q.empty() && cnt[q.front()] > 1) q.pop();
        out.push_back(q.empty() ? '#' : q.front());
    }
    return out;
}`,
    `String firstNonRepeating(String stream) {
    Deque<Character> q = new ArrayDeque<>();
    Map<Character,Integer> cnt = new HashMap<>();
    StringBuilder out = new StringBuilder();
    for (char ch : stream.toCharArray()) {
        cnt.merge(ch, 1, Integer::sum);
        q.offer(ch);
        while (!q.isEmpty() && cnt.get(q.peek()) > 1) q.poll();
        out.append(q.isEmpty() ? '#' : q.peek());
    }
    return out.toString();
}`,
    `function firstNonRepeating(stream) {
  const q = [], cnt = new Map(), out = [];
  for (const ch of stream) {
    cnt.set(ch, (cnt.get(ch) ?? 0) + 1);
    q.push(ch);
    while (q.length && cnt.get(q[0]) > 1) q.shift();
    out.push(q.length ? q[0] : '#');
  }
  return out.join('');
}`,
  ),
  frames: (() => {
    const stream = ["a", "a", "b", "c"];
    const frames: Frame[] = [
      arrayFrame("stream a a b c", "Queue holds unique-so-far order. Drop front when it repeats.", stream),
      arrayFrame("see 'a'", "Enqueue a. First unique = a.", ["a"], { 0: "match" }, {
        note: "answer so far: a",
      }),
      arrayFrame("see second 'a'", "Count[a]=2. Dequeue a. Queue empty → #.", [], {}, {
        note: "answer: a#",
      }),
      arrayFrame("see 'b'", "Enqueue b. Unique = b.", ["b"], { 0: "match" }, {
        note: "answer: a#b",
      }),
      arrayFrame("see 'c'", "Enqueue c. Front still b.", ["b", "c"], { 0: "match", 1: "window" }, {
        note: "answer: a#bc",
        pointers: [
          { name: "front", index: 0, color: PTR.L },
          { name: "rear", index: 1, color: PTR.R },
        ],
      }),
    ];
    return frames;
  })(),
};

export const firstUniqueCharacterDequeSolution: ProblemSolution = {
  approach:
    "Count frequencies, then scan left→right for the first index with count 1. Queue optional for stream version; for a finished string a second pass is enough. O(n).",
  templates: langs(
    `def firstUniqChar(s):
    from collections import Counter
    cnt = Counter(s)
    for i, ch in enumerate(s):
        if cnt[ch] == 1: return i
    return -1`,
    `int firstUniqChar(string s) {
    int cnt[26] = {};
    for (char c : s) cnt[c - 'a']++;
    for (int i = 0; i < (int)s.size(); i++) if (cnt[s[i]-'a'] == 1) return i;
    return -1;
}`,
    `int firstUniqChar(String s) {
    int[] cnt = new int[26];
    for (char c : s.toCharArray()) cnt[c - 'a']++;
    for (int i = 0; i < s.length(); i++) if (cnt[s.charAt(i) - 'a'] == 1) return i;
    return -1;
}`,
    `function firstUniqChar(s) {
  const cnt = new Map();
  for (const ch of s) cnt.set(ch, (cnt.get(ch) ?? 0) + 1);
  for (let i = 0; i < s.length; i++) if (cnt.get(s[i]) === 1) return i;
  return -1;
}`,
  ),
  frames: (() => {
    const s = ["l", "e", "e", "t", "c", "o", "d", "e"];
    return [
      arrayFrame("s = leetcode", "Count all chars, then find leftmost with frequency 1.", s),
      arrayFrame("counts", "l:1 e:3 t:1 c:1 o:1 d:1 — leftmost unique is l at 0.", s, {
        0: "match",
      }, { note: "answer = 0", pointers: [{ name: "i", index: 0, color: PTR.M }] }),
      arrayFrame("loveleetcode", "Same idea — first unique is 'v' or 'c' depending on string.", ["l", "o", "v", "e"], {
        2: "match",
      }, { note: "example: love… → index of v" }),
    ];
  })(),
};
