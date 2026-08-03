export type NodeId = string;

export interface TokenSet {
  '--c-bg': string;
  '--c-surface': string;
  '--c-text': string;
  '--c-muted': string;
  '--c-primary': string;
  '--c-accent': string;
  '--f-head': string;
  '--f-body': string;
  '--r': string;
  '--wrap': string;
  '--scale': string;
}

export interface ElementNode {
  type: 'element';
  id: NodeId;
  tag: string;
  attrs: Record<string, string>;
  style: [string, string][];
  children: Node[];
}

export interface TextNode {
  type: 'text';
  id: NodeId;
  value: string;
}

export interface RawNode {
  type: 'raw';
  id: NodeId;
  html: string;
}

export interface CommentNode {
  type: 'comment';
  id: NodeId;
  value: string;
}

export type Node = ElementNode | TextNode | RawNode | CommentNode;

export interface RawHeadEntry {
  id: NodeId;
  html: string;
}

export interface AIPatch {
  id: NodeId;
  targetId: NodeId | null;
  prompt: string;
  promptVersion: string;
  css: string;
  js: string;
  createdAt: string;
  active: boolean;
}

export interface Asset {
  id: NodeId;
  name: string;
  mime: string;
  bytes: number;
  source: 'upload' | 'ai';
  data: string;
}

export interface EditorDocument {
  schemaVersion: number;
  meta: { title: string; lang: string };
  tokens: TokenSet;
  headExtras: RawHeadEntry[];
  body: { attrs: Record<string, string>; style: [string, string][] };
  root: Node[];
  aiPatches: AIPatch[];
  assets: Asset[];
}
