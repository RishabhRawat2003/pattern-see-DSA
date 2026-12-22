import { site } from "@/lib/site";

const SUFFIX = ` · ${site.name}`;
const MAX_TITLE = 60;
const MAX_DESCRIPTION = 158;

/** Sheet titles that only make sense next to their group heading. */
const PATTERN_NAMES: Record<string, string> = {
  "bst-insert-delete": "BST Insert and Delete",
  "bst-validation": "Validate a Binary Search Tree",
  "inorder-logic": "BST Inorder Traversal Logic",
  "kth-smallest": "Kth Smallest in a BST",
  "trie-insert-search": "Trie Insert and Search",
  autocomplete: "Trie Autocomplete",
  "cycle-detection": "Linked List Cycle Detection",
  "graph-cycle": "Graph Cycle Detection",
  "graph-bfs-dfs": "Graph BFS and DFS",
  "dsu-components": "Number of Components with DSU",
  "dsu-cycle": "Cycle Detection with DSU",
  "merge-lists": "Merge Two Sorted Lists",
  "bfs-level-order": "Tree BFS / Level Order Traversal",
  "dfs-traversals": "Tree DFS: Inorder, Preorder, Postorder",
  "height-diameter": "Height and Diameter of a Binary Tree",
  "path-sum": "Binary Tree Path Sum",
  "balanced-tree": "Balanced Binary Tree",
  "1d-dp": "1D Dynamic Programming",
  "2d-dp": "2D Dynamic Programming",
  "grid-dp": "Grid Dynamic Programming",
  lis: "Longest Increasing Subsequence (LIS)",
  "lcs-lps": "LCS and LPS (Subsequence DP)",
  mst: "Minimum Spanning Tree: Prim, Kruskal",
  dijkstra: "Dijkstra’s Algorithm",
  "bellman-ford": "Bellman-Ford Algorithm",
  "floyd-warshall": "Floyd-Warshall Algorithm",
  kruskal: "Kruskal’s Algorithm with DSU",
};

export function patternName(pattern: { slug: string; title: string }) {
  return PATTERN_NAMES[pattern.slug] ?? pattern.title;
}

/** Full <title>: topic keywords win over the brand name when both do not fit. */
export function seoTitle(name: string, endings: string[]) {
  const options = [...endings.map((e) => name + e + SUFFIX), ...endings.map((e) => name + e), name + SUFFIX];
  return options.find((t) => t.length <= MAX_TITLE) ?? name;
}

/** Keeps the lead (shortened at a word if needed), then adds sentences that fit. */
export function seoDescription(lead: string, ...rest: string[]) {
  if (lead.length > MAX_DESCRIPTION) {
    const cut = lead.slice(0, MAX_DESCRIPTION - 1);
    return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.]+$/, "")}…`;
  }
  return rest.reduce((out, s) => (`${out} ${s}`.length <= MAX_DESCRIPTION ? `${out} ${s}` : out), lead);
}
