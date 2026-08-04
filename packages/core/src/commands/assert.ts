import type { ElementNode, Node, NodeId } from '../document/types';

export function assertElementNode(node: Node | null, nodeId: NodeId): asserts node is ElementNode {
  if (!node) throw new Error(`No existe el nodo ${nodeId}`);
  if (node.type !== 'element') throw new Error(`El nodo ${nodeId} no es un ElementNode`);
}
